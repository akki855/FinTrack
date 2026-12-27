const db=require('mongoose');
const crypto=require('node:crypto');
const router=require('express').Router();
const {protect}=require('../middleware/authMiddleware');
const models={income:require('../models/Income'),expense:require('../models/Expense')};
const User=require('../models/User');
const {send,ready}=require('./notifications');
const oid=db.Schema.Types.ObjectId;
const Policy=db.model('RetentionPolicy',new db.Schema({
  _id:oid, months:Number, email:Boolean, generation:String, tick:Date
}));
const DAY=86400000,offset=19800000;
const day=t=>Math.floor((+t+offset)/DAY);
const iso=d=>new Date(d*DAY).toISOString().slice(0,10);
function expiry(row,months){
  const date=new Date(Math.max(+row.createdAt,+row.date)+offset);
  const y=date.getUTCFullYear(),m=date.getUTCMonth()+months;
  return Date.UTC(y,m,Math.min(date.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()))/DAY;
}
// Each milestone must be reached before the next one is considered.
function step(row,months,today){
  if(!months||row.keep||row.manual||row.archive||!row.createdAt||!row.date)return null;
  if(row.trashed)return null;
  if(!row.stage)return expiry(row,months)<=today+5?5:null;
  if(row.dueDay-today>({5:3,3:1,1:0})[row.stage])return null;
  return ({5:3,3:1,1:'trash'})[row.stage];
}
const clear={stage:1,dueDay:1};
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
const dueIds=uid=>db.model('FinDue').distinct('history.expense',{userId:uid});
const idOK=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id);
const verified=async user=>ready()&&!!await db.model('FinAlertSettings').exists({_id:user._id,verified:user.email});
async function warn(user,policy,stage,today,count){
  const uid=user._id;
  const text=count+' transaction(s) scheduled for Trash on '+iso(today+stage)+' IST ('+stage+' days). Open Data Management in the sidebar to back up or keep them. Check the latest dates there.';
  const Note=db.model('FinAlert');
  const id=digest(uid+':retention:'+today+':'+stage);
  const note=await Note.findOneAndUpdate({_id:id},{$setOnInsert:{userId:uid,type:'retention',at:new Date(),read:false,hidden:false,delivery:'off',text}},{upsert:true,new:true});
  if(policy.email && note.delivery!=='sent'){
    if(!await verified(user))throw Error('Email verification required');
    await send(user.email,'Upcoming transaction cleanup',text);
    await Note.updateOne({_id:id},{$set:{delivery:'sent'}});
  }
}
async function purge(model,uid,ids,manual,now){
  const label=model===models.income?'source':'category';
  const session=await db.startSession();
  try{
    await session.withTransaction(async()=>{
      if(!manual){
        const locked=await Policy.updateOne({_id:uid,months:{$gt:0}},{$set:{tick:new Date()}},{session});
        if(!locked.matchedCount)return;
      }
      const filter={userId:uid,_id:{$in:ids},archive:null,trashed:{$ne:null},
        manual:manual?true:null,...(!manual?{keep:{$ne:true}}:{})};
      if(now)filter.trashed={$lte:new Date(+now-30*DAY)};
      const rows=await model.find(filter).session(session).lean();
      if(!rows.length)return;
      const totals=new Map();
      if(!manual)for(const row of rows){
        const m=iso(day(row.date)).slice(0,7);
        const cents=(totals.get(m)||0)+Math.round(row.amount*100);
        if(!Number.isSafeInteger(cents))throw Error('Invalid amount');
        totals.set(m,cents);
      }
      for(const [m,cents] of totals){
        const old=await model.findOne({userId:uid,archive:m}).session(session).lean();
        const sum=Math.round((old?.amount||0)*100)+cents;
        if(!Number.isSafeInteger(sum))throw Error('Amount too large');
        await model.updateOne({userId:uid,archive:m},{$set:{amount:sum/100},
          $setOnInsert:{date:new Date(m+'-01'),[label]:'Archived total '+m}},{upsert:true,session});
      }
      const removed=await model.deleteMany({userId:uid,_id:{$in:rows.map(r=>r._id)}},{session});
      if(removed.deletedCount!==rows.length)throw Error('Concurrent edit');
      const type=model===models.income?'income':'expense';
      await db.model('FinAlert').deleteMany({userId:uid,_id:{$in:rows.map(r=>digest(uid+':'+type+':'+r._id))}},{session});
    });
  }finally{await session.endSession();}
}
async function processUser(policy,now){
  const uid=policy._id,today=day(now);
  const user=await User.findById(uid).select('email');
  if(!user)return;
  const linked=await dueIds(uid);
  const groups=new Map();
  for(const model of Object.values(models)){
    const active={userId:uid,archive:null,keep:{$ne:true},_id:{$nin:model===models.expense?linked:[]}};
    const old=await model.find({...active,trashed:{$lte:new Date(+now-30*DAY)},manual:null}).limit(300).lean();
    if(old.length)await purge(model,uid,old.map(x=>x._id),false,now);
    const cutoff=new Date((today+7-28*policy.months)*DAY);
    for await(const r of model.find({...active,trashed:null,createdAt:{$lt:cutoff},date:{$lt:cutoff}}).lean().cursor()){
      const stage=step(r,policy.months,today);
      if(stage===null)continue;
      if(!groups.has(stage))groups.set(stage,[]);
      groups.get(stage).push({model,r});
    }
  }
  for(const [stage,batch] of groups){
    if(stage!=='trash')await warn(user,policy,stage,today,batch.length);
    for(const model of Object.values(models)){
      const ops=batch.filter(b=>b.model===model).map(({r})=>({updateOne:{
        filter:{_id:r._id,userId:uid,keep:{$ne:true},trashed:null,updatedAt:r.updatedAt,stage:r.stage||null},
        update:stage==='trash'?{$set:{trashed:now},$unset:clear}:{$set:{stage,dueDay:today+stage}}
      }}));
      if(ops.length){
        const session=await db.startSession();
        try{await session.withTransaction(async()=>{
          const lock=await Policy.updateOne({_id:uid,months:policy.months,email:policy.email,generation:policy.generation},{$set:{tick:new Date()}},{session});
          if(!lock.matchedCount)return;
          await model.bulkWrite(ops,{session});
        });}finally{await session.endSession();}
      }
    }
  }
}
let running=false;
async function sweep(){
  if(running||db.connection.readyState!==1)return {skipped:true};
  running=true;
  let errors=0;
  try{
    const now=new Date();
    await db.model('FinAlert').deleteMany({type:'retention',at:{$lt:new Date(+now-45*DAY)}});
    for(const model of Object.values(models)){
      const expired=await model.find({manual:true,trashed:{$lte:new Date(+now-30*DAY)}}).limit(300).lean();
      for(const uid of new Set(expired.map(x=>String(x.userId))))
        await purge(model,uid,expired.filter(x=>String(x.userId)===uid).map(x=>x._id),true,now);
    }
    for await(const policy of Policy.find({months:{$gt:0}}).lean().cursor()){
      try{await processUser(policy,now);}catch(e){errors++;console.warn('Retention paused',e.name);}
    }
    return {errors};
  }finally{running=false;}
}
const run=()=>sweep().catch(e=>console.warn('Cleanup paused',e.name));
setInterval(run,3600000).unref();
db.connection.on('connected',()=>setTimeout(run,5000).unref());
router.post('/run',async(req,res)=>{
  const secret=process.env.RETENTION_JOB_SECRET;
  if(!secret||secret.length<32||req.get('Authorization')!=='Bearer '+secret)return res.sendStatus(403);
  const result=await sweep();
  res.status(result.errors||result.skipped?503:200).json(result);
});
router.use(protect);
router.get('/',async(req,res)=>{
  const uid=req.user._id;
  const policy=await Policy.findById(uid).lean()||{months:0,email:false};
  const linked=new Set((await dueIds(uid)).map(String));
  const rows=[];
  for(const [kind,model] of Object.entries(models)){
    const records=await model.find({userId:uid}).select('-icon').lean();
    for(const r of records)rows.push({kind,id:r._id,name:r.source||r.category,amount:r.amount,date:iso(day(r.date)),
      linked:kind==='expense'&&linked.has(String(r._id)),keep:!!r.keep,archive:r.archive,
      trash:r.trashed?new Date(+r.trashed+30*DAY):null,manual:!!r.manual,due:r.dueDay?iso(r.dueDay):null});
  }
  res.json({months:policy.months,email:policy.email,verified:await verified(req.user),rows:rows.sort((a,b)=>b.date.localeCompare(a.date))});
});
router.put('/',async(req,res)=>{
  const {months,email}=req.body||{},uid=req.user._id;
  if(![0,3,6,12,24].includes(months)||typeof email!=='boolean'||(email&&!await verified(req.user)))return res.status(400).json({message:'Check retention period and email verification.'});
  const session=await db.startSession();
  try{await session.withTransaction(async()=>{
    await Policy.updateOne({_id:uid},{$set:{months,email,generation:crypto.randomUUID(),tick:new Date()}},{upsert:true,session});
    for(const model of Object.values(models))
      await model.updateMany({userId:uid,manual:null,$or:[{stage:{$exists:true}},{trashed:{$ne:null}}]},{$unset:{...clear,trashed:1}},{session});
  });}finally{await session.endSession();}
  res.json({ok:true});
});
router.post('/change',async(req,res)=>{
  const uid=req.user._id,{kind,ids,action}=req.body||{};
  if(!Object.hasOwn(models,kind)||!Array.isArray(ids)||!ids.length||ids.length>200||!ids.every(idOK)||!['keep','release','trash','restore','purge'].includes(action))return res.sendStatus(400);
  const model=models[kind],filter={userId:uid,archive:null,_id:{$in:ids}};
  if(kind==='expense'&&['trash','purge'].includes(action))filter._id.$nin=await dueIds(uid);
  if(action==='purge'){
    if(ids.length!==1||req.body.confirm!=='DELETE')return res.sendStatus(400);
    const row=await model.findOne({...filter,trashed:{$ne:null}}).lean();
    if(!row)return res.sendStatus(409);
    await purge(model,uid,ids,!!row.manual,null);
    if(await model.exists({userId:uid,_id:ids[0]}))return res.sendStatus(409);
  }else{
    filter.trashed=action==='restore'?{$ne:null}:null;
    const update=action==='trash'?{$set:{manual:true,trashed:new Date()},$unset:clear}:
      {$set:{keep:action!=='release'},$unset:{...clear,manual:1,trashed:1}};
    if(action==='release'&&kind==='expense')filter._id.$nin=await dueIds(uid);
    const result=await model.updateMany(filter,update);
    if(!result.matchedCount)return res.status(409).json({message:'Refresh the list. Paid dues are protected.'});
  }
  res.json({ok:true});
});
router.rules={step,expiry,day,processUser};
module.exports=router;
router.get('/excel',async(req,res)=>{
  const x=require('xlsx'),book=x.utils.book_new();
  for(const [kind,model] of Object.entries(models)){
    const rows=[['ID','Date (IST)','Name','INR','State','Created','Trash since']];
    for await(const r of model.find({userId:req.user._id}).lean().cursor())
      rows.push([String(r._id),r.archive||iso(day(r.date)),r.source||r.category,r.amount,
      r.archive?'Monthly total':r.trashed?(r.manual?'Manual Trash':'Auto Trash'):r.keep?'Protected':'Active',r.createdAt?.toISOString(),r.trashed?.toISOString()]);
    const sheet=x.utils.aoa_to_sheet(rows);
    sheet['!cols']=[28,16,40,18,20,28,28].map(wch=>({wch}));
    x.utils.book_append_sheet(book,sheet,kind);
  }
  res.attachment('FinTrack-backup.xlsx').send(x.write(book,{type:'buffer',bookType:'xlsx'}));
});
