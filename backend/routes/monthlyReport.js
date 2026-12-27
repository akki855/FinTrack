const router = require('express').Router();
const { protect } = require('../middleware/authMiddleware');
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const XLSX = require('xlsx');

function summarize(month, income, expense) {
  const rows = [];
  const groups = new Map();
  let earned = 0, spent = 0;
  for (const [type, list] of [['Income', income], ['Expense', expense]]) {
    for (const item of list) {
      const amount = Math.round(Number(item.amount) * 100);
      if (!Number.isSafeInteger(amount)) throw Error('Invalid amount');
      const name = String((type === 'Income' ? item.source : item.category) || 'Other');
      if (type === 'Income') earned += amount;
      else {
        spent += amount;
        groups.set(name, (groups.get(name) || 0) + amount);
      }
      const date = new Date(+new Date(item.date) + 19800000).toISOString().slice(0,10);
      rows.push([date, type, name, amount / 100]);
    }
  }
  rows.sort((a,b)=>a[0].localeCompare(b[0]));
  const categories = [...groups].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v/100]);
  return {month, rows, categories, earned:earned/100, spent:spent/100, net:(earned-spent)/100};
}

function workbook(data) {
  const book = XLSX.utils.book_new();
  function sheet(title, rows) {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = rows[0].map((_,i)=>({
      wch:rows.reduce((width,row)=>Math.max(width, String(row[i]).length+5),18)
    }));
    XLSX.utils.book_append_sheet(book,ws,title);
  }
  sheet('Summary', [['Month', data.month],['Income (INR)',data.earned],['Expenses (INR)',data.spent],['Net savings (INR)',data.net]]);
  sheet('Expenses by category',[['Category','Amount (INR)'],...data.categories]);
  sheet('Transactions',[['Date (IST)','Type','Category or source','Amount (INR)'],...data.rows]);
  return XLSX.write(book,{type:'buffer',bookType:'xlsx'});
}

router.get('/', protect, async (req,res)=>{
  res.set('Cache-Control','no-store');
  const {month,format} = req.query;
  if(typeof month!=='string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(month))
    return res.status(400).json({message:'Choose a valid month.'});
  const [y,m]=month.split('-').map(Number);
  const start=i=>new Date(Date.UTC(y,i,1)-19800000);
  const filter={manual:null,userId:req.user._id,date:{$gte:start(m-1),$lt:start(m)}};
  try {
    const [income,expense]=await Promise.all([
      Income.find(filter).select('date amount source').lean(),
      Expense.find(filter).select('date amount category').lean()
    ]);
    const data=summarize(month,income,expense);
    if(format==='xlsx'){
      const bytes=workbook(data);
      return res.attachment('FinTrack-'+month+'.xlsx').send(bytes);
    }
    return res.json(data);
  } catch {
    return res.status(500).json({message:'Could not prepare this report.'});
  }
});
module.exports=router;
