const mongoose = require('mongoose');
const router = require('express').Router();
const Expense = require('../models/Expense');
const {protect} = require('../middleware/authMiddleware');
const schema = new mongoose.Schema({
  userId:{type:mongoose.Schema.Types.ObjectId,index:true,required:true},
  name:String, category:String, cents:Number, first:String, kind:String, count:Number,
  paid:{type:Number,default:0}, revision:{type:Number,default:0},
  history:[{_id:false,due:String,date:String,cents:Number,expense:mongoose.Schema.Types.ObjectId}]
},{timestamps:true});
const Bill=mongoose.models.FinDue||mongoose.model('FinDue',schema);
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
function dueDate(first,index){
  const [y,m,d]=first.split('-').map(Number);
  const last=new Date(Date.UTC(y,m+index,0)).getUTCDate();
  return new Date(Date.UTC(y,m-1+index,Math.min(d,last))).toISOString().slice(0,10);
}
function validate(b){
  if(!b||!['once','monthly','emi'].includes(b.kind))return null;
  if(![b.name,b.category].every(x=>typeof x==='string'&&x.trim()&&x.length<=80))return null;
  if(typeof b.first!=='string'||!/^20\d\d-\d\d-\d\d$/.test(b.first)||dueDate(b.first,0)!==b.first)return null;
  if(!['string','number'].includes(typeof b.amount)||!/^\d{1,9}(\.\d{1,2})?$/.test(String(b.amount))||Number(b.amount)<=0)return null;
  const count=b.kind==='once'?1:b.kind==='monthly'?0:Number(b.count);
  if(b.kind==='emi'&&(!Number.isInteger(count)||count<1||count>600))return null;
  return {name:b.name.trim(),category:b.category.trim(),cents:Math.round(Number(b.amount)*100),first:b.first,kind:b.kind,count};
}
function describe(b,now){
  const finished=b.count>0&&b.paid>=b.count;
  const out={...b,finished,next:null,days:null,overdue:0,thisMonth:0,pending:0};
  if(finished)return out;
  out.next=dueDate(b.first,b.paid);
  out.days=(Date.parse(out.next)-Date.parse(now))/86400000;
  // Include all outstanding occurrences through month end, or one next future occurrence.
  for(let i=b.paid; !b.count||i<b.count; i++){
    const day=dueDate(b.first,i);
    if(day.slice(0,7)>now.slice(0,7))break;
    if(day<now)out.overdue++;
    if(day.slice(0,7)===now.slice(0,7))out.thisMonth++;
    out.pending++;
  }
  out.pending=Math.max(1,out.pending);
  return out;
}
function phase(days){
  if(days<0)return 'overdue';
  if(days===0)return 'due today';
  if(days===1)return 'due tomorrow';
  if(days===3)return 'due in 3 days';
  return '';
}
async function alerts(p,user,emit){
  if(!p.app.includes('dues')&&!p.mail.includes('dues'))return;
  const rows=await Bill.find({userId:user._id}).lean();
  const now=today();
  for(const b of rows){
    const d=describe(b,now);
    if(d.finished)continue;
    const label=phase(d.days);
    if(!label)continue;
    await emit(p,user,'dues',String(b._id)+'-'+d.next+'-'+label,
      b.name+' · ₹'+(b.cents/100).toLocaleString('en-IN')+' · '+label+' ('+d.next+').'+
      (d.overdue>1?' '+d.overdue+' overdue payments.':''));
  }
}
router.use(protect,(req,res,next)=>{res.set('Cache-Control','no-store');next();});
const safe=fn=>async(req,res)=>{
  try{await fn(req,res);}
  catch(err){
    if(err.code===20||err.codeName==='IllegalOperation')return res.status(503).json({message:'Recording payment requires MongoDB Atlas or a replica set.'});
    res.status(500).json({message:'Could not confirm this change. Refresh before retrying.'});
  }
};
router.get('/',safe(async(req,res)=>{
  const now=today();
  const rows=await Bill.find({userId:req.user._id}).lean();
  res.json({today:now,items:rows.map(b=>describe(b,now)).sort((a,b)=>(a.next||'z').localeCompare(b.next||'z'))});
}));
const conflict=res=>res.status(409).json({message:'This reminder changed or was removed. Refresh the page.'});
const bad=res=>res.status(400).json({message:'Check the name, category, amount, date and installment count.'});
router.post('/',safe(async(req,res)=>{
  const data=validate(req.body);
  if(!data)return bad(res);
  await Bill.create({...data,userId:req.user._id});
  res.status(201).json({ok:true});
}));
function filter(req){
  const {id,rev}=req.params;
  if(!/^[a-f\d]{24}$/i.test(id)||!/^\d{1,9}$/.test(rev))return null;
  return {_id:id,userId:req.user._id,revision:Number(rev)};
}
router.patch('/:id/:rev',safe(async(req,res)=>{
  const f=filter(req),data=validate(req.body);
  if(!f||!data)return bad(res);
  const old=await Bill.findOne(f).lean();
  if(!old||describe(old,today()).finished)return conflict(res);
  if(old.paid && (old.first!==data.first||old.kind!==data.kind||(data.count&&data.count<=old.paid)))
    return res.status(400).json({message:'Keep the original start and repeat type. Include paid installments in the total.'});
  const out=await Bill.updateOne(f,{$set:data,$inc:{revision:1}});
  if(!out.modifiedCount)return conflict(res);
  res.json({ok:true});
}));
router.delete('/:id/:rev',safe(async(req,res)=>{
  const f=filter(req);
  if(!f)return bad(res);
  if(!(await Bill.deleteOne(f)).deletedCount)return conflict(res);
  res.json({ok:true});
}));
router.post('/:id/:rev/pay',safe(async(req,res)=>{
  const f=filter(req);
  if(!f)return bad(res);
  const now=today();
  const session=await mongoose.startSession();
  let success=false;
  try{
    await session.withTransaction(async()=>{
      success=false;
      const bill=await Bill.findOne(f).session(session).lean();
      if(!bill)return;
      const d=describe(bill,now);
      if(d.finished)return;
      const expense=new Expense({keep:true,userId:req.user._id,category:bill.category,amount:bill.cents/100,date:new Date(now)});
      const result=await Bill.updateOne(f,{$inc:{revision:1,paid:1},$push:{history:{
        due:d.next,date:now,cents:bill.cents,expense:expense._id
      }}},{session});
      if(!result.modifiedCount)return;
      await expense.save({session});
      success=true;
    });
  }finally{await session.endSession();}
  if(!success)return conflict(res);
  res.json({ok:true});
}));
router.alerts=alerts;
router.dateForAssistant=dueDate;
module.exports=router;
