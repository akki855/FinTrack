const mongoose = require('mongoose');
const router = require('express').Router();
const {protect} = require('../middleware/authMiddleware');
const Expense = require('../models/Expense');
const schema = new mongoose.Schema({
  userId: {type:mongoose.Schema.Types.ObjectId,required:true},
  month: {type:String,required:true},
  limit: Number,
  categories: [{_id:false,name:String,limit:Number}]
},{timestamps:true});
schema.index({userId:1,month:1},{unique:true});
const Budget = mongoose.models.MonthlyBudget || mongoose.model('MonthlyBudget',schema);
const offset = 19800000;
const key = date => new Date(+new Date(date)+offset).toISOString().slice(0,7);
const nameOf = text => String(text||'').trim().replace(/\s+/g,' ') || 'Other';
const valid = m => typeof m==='string' && /^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(m);

function parsePlan(body){
  function amount(x){
    if(!['string','number'].includes(typeof x)||!/^\d{1,9}(\.\d{1,2})?$/.test(String(x))||Number(x)<=0)
      throw Error('Enter a positive limit with at most 9 whole digits and 2 decimal places.');
    return Math.round(Number(x)*100);
  }
  const limit=amount(body.limit);
  if(!Array.isArray(body.categories)||body.categories.length>50) throw Error('Use at most 50 categories.');
  const used=new Set();
  const categories=body.categories.map(row=>{
    if(typeof row?.name!=='string'||!row.name.trim()||row.name.length>80) throw Error('Enter a category name up to 80 characters.');
    const name=nameOf(row.name);
    if(used.has(name.toLowerCase())) throw Error('Each category can appear only once.');
    used.add(name.toLowerCase());
    return {name,limit:amount(row.limit)};
  });
  if(categories.reduce((n,c)=>n+c.limit,0)>limit) throw Error('Category limits exceed your monthly budget.');
  return {limit,categories};
}

function build(month,plans,expenses){
  const [year,m]=month.split('-').map(Number);
  const months=Array.from({length:6},(_,i)=>new Date(Date.UTC(year,m-1-i,1)).toISOString().slice(0,7));
  const groups=new Map();
  const totals=new Map();
  const plan=plans[0];
  for(const c of plan?.categories||[]) groups.set(c.name.toLowerCase(),{name:c.name,limit:c.limit,spent:0});
  for(const row of expenses){
    const period=key(row.date);
    const value=Math.round(Number(row.amount)*100);
    if(!Number.isSafeInteger(value)) throw Error('Invalid expense');
    totals.set(period,(totals.get(period)||0)+value);
    if(period!==month)continue;
    const name=nameOf(row.category),id=name.toLowerCase();
    const item=groups.get(id)||{name,limit:0,spent:0};
    item.spent+=value;
    groups.set(id,item);
  }
  const history=months.map(period=>({
    month:period,limit:plans.find(p=>p.month<=period)?.limit||0,spent:totals.get(period)||0
  }));
  return {...history[0],from:plan?.month,categories:[...groups.values()].sort((a,b)=>b.spent-a.spent),history};
}

async function load(userId,month){
  const [year,m]=month.split('-').map(Number);
  const date=i=>new Date(Date.UTC(year,i,1)-offset);
  const [plans,expenses]=await Promise.all([
    Budget.find({userId,month:{$lte:month}}).sort({month:-1}).lean(),
    Expense.find({manual:null,userId,date:{$gte:date(m-6),$lt:date(m)}}).select('date amount category').lean()
  ]);
  return build(month,plans,expenses);
}

router.use(protect,(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!valid(req.query.month))return res.status(400).json({message:'Select a month from 1900 to 2099.'});
  next();
});

router.get('/',async(req,res)=>{
  try {res.json(await load(req.user._id,req.query.month));}
  catch {res.status(500).json({message:'Could not load your budget.'});}
});

router.put('/',async(req,res)=>{
  let plan;
  try {plan=parsePlan(req.body||{});}
  catch(err){return res.status(400).json({message:err.message});}
  const userId=req.user._id,month=req.query.month;
  try{
    await Budget.updateOne({userId,month},{$set:plan},{upsert:true,runValidators:true});
    res.json(await load(userId,month));
  }catch {res.status(500).json({message:'Could not confirm the save. Reload to check.'});}
});

// Optional coaching uses only bands, never account identifiers, amounts or category names.
const requests=new Set();
setInterval(()=>requests.clear(),30000).unref();
router.post('/tip',async(req,res)=>{
  const id=String(req.user._id);
  if(requests.has(id))return res.status(429).json({message:'Wait 30 seconds before another suggestion.'});
  if(!process.env.GEMINI_API_KEY)return res.status(503).json({message:'Gemini key missing. The budget still works.'});
  requests.add(id);
  try{
    const d=await load(req.user._id,req.query.month);
    if(!d.limit)return res.status(400).json({message:'Save a budget first.'});
    const status=d.spent>=d.limit?'at or above limit':d.spent>=0.9*d.limit?'near limit':d.spent>=0.7*d.limit?'warning':'below warning';
    const exceeded=d.categories.some(c=>c.limit && c.spent>=c.limit);
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',{
      method:'POST',headers:{Authorization:'Bearer '+process.env.GEMINI_API_KEY,'Content-Type':'application/json'},
      signal:AbortSignal.timeout(12000),
      body:JSON.stringify({model:'gemini-3.1-flash-lite',max_tokens:512,messages:[{role:'user',content:
        'Give one practical everyday budgeting habit in simple English, under 35 words. No investments or assumptions about income. Monthly spending status: '+status+'. Any category at limit: '+exceeded+'.'}]})
    });
    if(!response.ok)throw Error();
    const text=(await response.json()).choices?.[0]?.message?.content;
    if(!text)throw Error();
    res.json({text});
  }catch {res.status(503).json({message:'Gemini unavailable. Your budget is still available.'});}
});
router.buildForAssistant=build;
module.exports=router;
