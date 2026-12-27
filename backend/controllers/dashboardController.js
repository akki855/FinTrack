const Income = require('../models/Income');
const Expense = require('../models/Expense');

const day = 86400000;
const offset = 19800000;
const sum = rows => rows.reduce((n,row)=>n+Math.round(row.amount*100),0)/100;

exports.getDashboardData = async (req,res) => {
  const userId = req.user._id;
  const end = (Math.floor((Date.now()+offset)/day)+1)*day-offset;
  const recent = (model,days) => model.find({archive:null,trashed:null,userId,date:{
    $gte:new Date(end-days*day),$lt:new Date(end)
  }}).sort({date:-1,_id:-1}).lean();
  const latest = model => model.find({archive:null,trashed:null,userId}).sort({date:-1,_id:-1}).limit(5).lean();
  const total = model => model.aggregate([
    {$match:{userId,manual:null}},{$group:{_id:null,cents:{$sum:{$round:[{$multiply:['$amount',100]},0]}}}}
  ]);
  try {
    const [income,expense,inc,exp,lastInc,lastExp] = await Promise.all([
      total(Income),total(Expense),recent(Income,60),recent(Expense,30),latest(Income),latest(Expense)
    ]);
    const received=income[0]?.cents||0, spent=expense[0]?.cents||0;
    const lastTransactions=[
      ...lastInc.map(row=>({...row,type:'income'})),
      ...lastExp.map(row=>({...row,type:'expense'}))
    ].sort((a,b)=>b.date-a.date||String(b._id).localeCompare(String(a._id))).slice(0,5);
    res.json({
      totalBalance:(received-spent)/100,totalIncome:received/100,totalExpense:spent/100,
      last30DaysExpense:{total:sum(exp),transactions:exp.map(row=>({...row,type:'expense'}))},
      last60DaysIncome:{total:sum(inc),transactions:inc},lastTransactions
    });
  } catch {res.status(500).json({message:'Could not load dashboard.'});}
};
