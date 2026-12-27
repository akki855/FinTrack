const router = require('express').Router();
const db = require('mongoose');
const crypto = require('node:crypto');

const User = require('../models/User');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const {protect} = require('../middleware/authMiddleware');
const types=['dues','welcome','income','expense','budget','low','reset','monthly'];
const oid=db.Schema.Types.ObjectId;
const Pref=db.model('FinAlertSettings',new db.Schema({
  _id:oid, duesEnabledOnce:Boolean, since:Date, cursor:Date, version:Number, app:[String], mail:[String],
  minimum:Number, verified:String, challenge:String, expires:Date, tries:Number, sent:Date,
  target:String, lastMonth:String
}));
const Note=db.model('FinAlert',new db.Schema({
  _id:String,userId:{type:oid,index:true},type:String,text:String,read:Boolean,hidden:Boolean,
  at:{type:Date,default:Date.now},delivery:String
}));
const month=t=>new Date(t+19800000).toISOString().slice(0,7);
const money=n=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const sum=rows=>rows.reduce((s,x)=>s+Math.round(Number(x.amount)*100),0);
const ready=()=>Boolean(process.env.BREVO_API_KEY?.trim() && process.env.BREVO_SENDER_EMAIL?.trim());
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
async function send(email,subject,text){
  if(!ready()||!/^[-a-z0-9._+%]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))throw Error('Invalid mail configuration');
  const response=await fetch('https://api.brevo.com/v3/smtp/email',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{accept:'application/json','content-type':'application/json','api-key':process.env.BREVO_API_KEY.trim()},
    body:JSON.stringify({
      sender:{name:'FinTrack',email:process.env.BREVO_SENDER_EMAIL.trim()},
      to:[{email}],subject:'FinTrack | '+subject,textContent:text
    })
  });
  if(!response.ok){
    console.warn('Brevo rejected a notification. HTTP',response.status);
    throw Error('Mail rejected');
  }
  if(!(await response.json()).messageId)throw Error('Delivery not confirmed');
}

async function emit(p,user,type,key,text){
  const visible=p.app.includes(type);
  const email=!!p.verified && p.verified===user.email && p.mail.includes(type);
  if(!visible&&!email)return;
  const id=hash([String(user._id),type,key].join(':'));
  const created=await Note.updateOne({_id:id},{$setOnInsert:{userId:user._id,type,text,at:new Date(),
    read:false,hidden:!visible,delivery:email?'pending':'off'}},{upsert:true});
  if(!created.upsertedCount||!email)return;
  let delivery='sent';
  try{await send(user.email,'Account notification',text+'\n\nManage alerts in FinTrack under Notifications → Settings.');}
  catch{delivery='failed';}
  await Note.updateOne({_id:id},{$set:{delivery}});
}

async function settings(user){
  const now=new Date();
  const prefs=await Pref.findOneAndUpdate({_id:user._id},{$setOnInsert:{duesEnabledOnce:true,
    since:now,cursor:now,version:user.sessionVersion||0,app:types,mail:[],minimum:1000,lastMonth:month(+now)
  }},{upsert:true,new:true});
  if(prefs.duesEnabledOnce)return prefs;
  return Pref.findOneAndUpdate({_id:user._id},{$addToSet:{app:'dues'},$set:{duesEnabledOnce:true}},{new:true});
}

async function scan(p,user){
  await require('./dues').alerts(p,user,emit);
  const now=Date.now(),m=month(now),id=user._id;
  const [y,n]=m.split('-').map(Number);
  const start=i=>new Date(Date.UTC(y,i,1)-19800000);
  const from=new Date(+p.cursor-2000);
  for(const [type,model] of [['income',Income],['expense',Expense]]){
    const added=await model.find({userId:id,archive:null,trashed:null,$or:[{createdAt:{$gte:from}},{createdAt:{$exists:false},_id:{$gte:db.Types.ObjectId.createFromTime(Math.floor(+from/1000))}}]}).select('amount').lean();
    for(const row of added)await emit(p,user,type,String(row._id),(type==='income'?'Income':'Expense')+' added · '+money(sum([row])));
  }
  if((user.sessionVersion||0)>p.version)
    await emit(p,user,'reset',String(user.sessionVersion),'Your FinTrack password changed. If this was unexpected, secure your account immediately.');
  const totals=async(model,filter)=>sum(await model.find({userId:id,manual:null,...filter}).select('amount').lean());
  const plan=await db.model('MonthlyBudget').findOne({userId:id,month:{$lte:m}}).sort({month:-1}).lean();
  if(plan?.limit){
    const spent=await totals(Expense,{date:{$gte:start(n-1),$lt:start(n)}});
    const band=[100,90,70].find(t=>spent*100>=plan.limit*t);
    if(band)await emit(p,user,'budget',m+'-'+band,m+' · Budget reached '+band+'%. Spent '+money(spent)+' of '+money(plan.limit)+'.');
  }
  if(p.minimum>0){
    const [earned,spent]=await Promise.all([totals(Income,{}),totals(Expense,{})]);
    if((earned||spent)&&earned-spent<p.minimum*100)
      await emit(p,user,'low',m,'Balance '+money(earned-spent)+' is below '+money(p.minimum*100)+'.');
  }
  if(p.lastMonth!==m){
    const filter={date:{$gte:start(n-2),$lt:start(n-1)}};
    const [earned,spent]=await Promise.all([totals(Income,filter),totals(Expense,filter)]);
    const prev=month(+start(n-2));
    await emit(p,user,'monthly',prev,prev+' summary · Income '+money(earned)+' · Expenses '+money(spent)+' · Net '+money(earned-spent));
  }
  await Pref.updateOne({_id:id},{$set:{cursor:new Date(now),version:user.sessionVersion||0,lastMonth:m}});
}

const active=new Set();
async function run(p,user){
  const id=String(p._id);
  if(active.has(id))return;
  active.add(id);
  try{await scan(p,user);}finally{active.delete(id);}
}
let running=false;
async function sweep(){
  if(running||db.connection.readyState!==1)return;
  running=true;
  try{
    for await(const p of Pref.find({}).cursor()){
      try{
        const user=await User.findById(p._id).select('email sessionVersion');
        if(user)await run(p,user);
      }catch{console.warn('FinTrack alert scan failed');}
    }
  }catch{console.warn('FinTrack notification storage unavailable');}
  finally{running=false;}
}
setInterval(sweep,60000).unref();

const safe=fn=>async(req,res)=>{
  try{await fn(req,res);}
  catch{res.status(500).json({message:'Notification request failed. Check the backend configuration.'});}
};
router.use(protect);
router.get('/',safe(async(req,res)=>{
  const u=req.user,p=await settings(u);
  if(!p.verified)await emit(p,u,'welcome','joined','Welcome to FinTrack. Verify your email in Settings to receive alerts.');
  const filter={userId:u._id,hidden:false};
  const [items,count]=await Promise.all([Note.find(filter).sort({at:-1}).limit(50).lean(),Note.countDocuments({...filter,read:false})]);
  res.json({items,count,app:p.app,mail:p.mail,minimum:p.minimum,verified:!!p.verified&&p.verified===u.email,ready:ready(),email:u.email});
}));
router.post('/read',safe(async(req,res)=>{
  await Note.updateMany({userId:req.user._id,hidden:false},{$set:{read:true}});
  res.json({ok:true});
}));
router.delete('/:id',safe(async(req,res)=>{
  await Note.updateOne({_id:req.params.id,userId:req.user._id},{$set:{hidden:true,read:true,text:''}});
  res.json({ok:true});
}));
router.put('/',safe(async(req,res)=>{
  const p=await settings(req.user);
  const {app,mail,minimum}=req.body||{};
  if(![app,mail].every(a=>Array.isArray(a)&&a.every(t=>types.includes(t)))||!Number.isFinite(minimum)||minimum<0||minimum>1e9)
    return res.status(400).json({message:'Check your preferences and balance limit.'});
  p.app=app;p.mail=p.verified===req.user.email?mail:[];p.minimum=minimum;
  await p.save();
  res.json({ok:true});
}));
const ipLimit=new Map();
setInterval(()=>ipLimit.clear(),3600000).unref();
router.post('/code',safe(async(req,res)=>{
  const u=req.user,now=Date.now();
  if(!ready())return res.status(503).json({message:'Configure Brevo on the backend first.'});
  if((ipLimit.get(req.ip)||0)>=8)return res.status(429).json({message:'Too many requests. Try later.'});
  ipLimit.set(req.ip,(ipLimit.get(req.ip)||0)+1);
  const code=String(crypto.randomInt(100000,1000000));
  const p=await Pref.findOneAndUpdate({_id:u._id,$or:[{sent:{$lt:new Date(now-60000)}},{sent:null}]},
    {$set:{sent:new Date(now),expires:new Date(now+600000),tries:5,target:u.email,challenge:hash(code+process.env.JWT_SECRET)}});
  if(!p)return res.status(429).json({message:'Wait one minute before requesting another code.'});
  try{await send(u.email,'Verify email','Your verification code is '+code+'. Valid for 10 minutes. Do not share it. Ignore this message if you did not request it.');}
  catch{return res.status(503).json({message:'Email failed. Check your Brevo API key, verified sender and sending quota.'});}
  res.json({ok:true});
}));
router.post('/verify',safe(async(req,res)=>{
  const u=req.user;
  const challenge=hash(String(req.body?.code||'')+process.env.JWT_SECRET);
  const p=await Pref.findOneAndUpdate({_id:u._id,target:u.email,expires:{$gt:new Date()},tries:{$gt:0}},{$inc:{tries:-1}});
  if(!p||p.challenge!==challenge)return res.status(400).json({message:'Incorrect or expired code.'});
  const updated=await Pref.findOneAndUpdate({_id:u._id,target:u.email,challenge},{$set:{verified:u.email,mail:['welcome','budget','reset','monthly']},$unset:{challenge:1,expires:1}},{new:true});
  if(!updated)return res.status(400).json({message:'Request another code.'});
  await emit(updated,u,'welcome','verified','Welcome to FinTrack. Your email is verified. Manage email alerts from the notification bell.');
  res.json({ok:true});
}));
module.exports=router;
router.send=send;router.ready=ready;
