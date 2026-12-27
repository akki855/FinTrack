// All access is scoped to the authenticated owner. No writes or external calls.
const db=require('mongoose');
const Expense=require('../models/Expense'), Income=require('../models/Income');
const {buildForAssistant}=require('./budget');
const {dateForAssistant}=require('./dues');
const DAY=86400000, IST=19800000;
const iso=t=>new Date(t).toISOString().slice(0,10);
const fmt=n=>(n<0?'-':'')+'₹'+(Math.abs(n)/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const intents=['budget','daily','overBudget','upcoming','today','tomorrow','overdue','monthlyDues','protected','trash','expiring','overview'];
const hint='Choose this month or last month for budgets. For current reminders ask about today, tomorrow, overdue payments or this month. For data ask about Protected, Trash or upcoming cleanup.';
function local(q){
  const s=q.toLowerCase();
  if(/\b(delete|remove|pay|set|restore|create|change|mark|protect|add|cancel)\b/.test(s)&&!/\b(how much|what|which|when)\b/.test(s))return null;
  if(/\b(week|yesterday|next month|year|january|february|march|april|may|june|july|august|september|october|november|december|\d+)\b/.test(s))return null;
  let intent;
  if(/budget/.test(s)&&/income|expenses|dues|bills|reminders/.test(s))intent='overview';
  else if(/\b(full|combined|overall) (financial |finance )?(summary|overview)|financial overview/.test(s))intent='overview';
  else if(/trash|recycle bin/.test(s))intent='trash';
  else if(/protected|starred/.test(s))intent='protected';
  else if(/expir|cleanup|deletion|deleted soon|scheduled for deletion/.test(s))intent='expiring';
  else if(/budget|spend (daily|per day)|daily spending|spend each day/.test(s))
    intent=/daily|per day|each day/.test(s)?'daily':/categor/.test(s)?'overBudget':'budget';
  else if(/\b(dues?|bills?|reminders?|overdue|emis?|payments?|need to pay)\b/.test(s))
    intent=/overdue|past due/.test(s)?'overdue':/tomorrow/.test(s)?'tomorrow':/today/.test(s)?'today':/this month|month end/.test(s)?'monthlyDues':'upcoming';
  if(!intent)return null;
  return {intent,period:/last month|previous month/.test(s)?'previous':/all time/.test(s)?'all':'current'};
}
function bills(rows,today,intent){
  const tomorrow=iso(Date.parse(today)+DAY),month=today.slice(0,7);
  const title={today:'Due today',tomorrow:'Due tomorrow',monthlyDues:'Unpaid dates this month',overdue:'Overdue',upcoming:'Next unpaid date per bill from today'}[intent];
  const items=[];
  for(const b of rows){
    // Start at the first unpaid installment. Include older arrears separately.
    for(let i=b.paid||0;!b.count||i<b.count;i++){
      const d=dateForAssistant(b.first,i);
      if(intent==='upcoming'){
        if(d<today)continue;
      }else if(intent==='monthlyDues'){
        if(d.slice(0,7)>month)break;
        if(d.slice(0,7)!==month)continue;
      }else if(intent==='overdue'){
        if(d>=today)break;
      }else{
        const target=intent==='today'?today:tomorrow;
        if(d>target)break;
        if(d!==target)continue;
      }
      items.push({d,name:b.name,value:b.cents});
      if(intent!=='overdue')break;
    }
  }
  items.sort((a,b)=>a.d.localeCompare(b.d));
  const total=items.reduce((n,x)=>n+x.value,0);
  return title+' ('+items.length+') · '+fmt(total)+list(items.map(x=>x.d+' · '+x.name+' · '+fmt(x.value)));
}
function list(lines){
  return lines.length?'\n'+lines.slice(0,6).join('\n')+(lines.length>6?'\n+'+(lines.length-6)+' more':''):'';
}
function budget(plan,intent,days,archived){
  if(!plan.limit)return 'No budget set. Open Budget to set a monthly limit.';
  const left=plan.limit-plan.spent;
  let out='Budget '+fmt(plan.limit)+' · Spent '+fmt(plan.spent)+'\n'+(left<0?'Over budget by ':'Remaining ')+fmt(Math.abs(left));
  if(intent==='daily')return out+'\nDaily budget share '+fmt(Math.floor(Math.max(0,left)/days))+' across '+days+' days including today. Unpaid bills are not deducted.';
  const high=plan.categories.filter(x=>x.limit>0&&x.spent>x.limit);
  const details=archived?'Category details unavailable for archived expenses.':high.length?'Over category limits'+list(high.map(x=>x.name+' · '+fmt(x.spent-x.limit)+' over')):'No set category limit exceeded.';
  return out+'\n'+details;
}
async function management(userId,intent,now){
  const policy=await db.model('RetentionPolicy').findById(userId).lean();
  if(intent==='expiring'&&!policy?.months)return 'Automatic retention is off. Check Trash separately for manual deletions.';
  const linked=await db.model('FinDue').distinct('history.expense',{userId});
  const sets=await Promise.all([Expense,Income].map(async(model,i)=>{
    const filter={userId,archive:null,trashed:null};
    if(intent==='trash')filter.trashed={$ne:null};
    else if(intent==='protected')filter.$or=[{keep:true},...(!i?[{_id:{$in:linked}}]:[])];
    else Object.assign(filter,{keep:{$ne:true},stage:{$in:[5,3,1]},dueDay:{$ne:null},...(!i?{_id:{$nin:linked}}:{})});
    const order=intent==='trash'?{trashed:1}:intent==='expiring'?{dueDay:1}:{date:-1};
    const [count,rows]=await Promise.all([model.countDocuments(filter),model.find(filter).sort(order).limit(6).select('date category source amount trashed dueDay').lean()]);
    return {count,rows:rows.map(r=>({date:intent==='trash'?iso(+r.trashed+30*DAY+IST):intent==='expiring'?iso(r.dueDay*DAY):iso(+r.date+IST),text:(i?'Income':'Expense')+' · '+(i?r.source:r.category)+' · '+fmt(Math.round(r.amount*100))}))};
  }));
  const rows=sets.flatMap(x=>x.rows).sort((a,b)=>(intent==='protected'?-1:1)*a.date.localeCompare(b.date));
  const count=sets[0].count+sets[1].count;
  const label={trash:'Trash · earliest automatic purge dates',protected:'Protected including linked dues · transaction dates',expiring:'Pending warnings · planned Trash dates'}[intent];
  return label+' ('+count+')'+list(rows.slice(0,6).map(x=>x.date+' · '+x.text))+(count>6?'\n+'+(count-6)+' more':'')+'\nOpen Data Management for the full list.';
}
async function respond(userId,intent,period,now=Date.now()){
  const today=iso(now+IST);
  const current=period==='current';
  if(!current&&!(period==='previous'&&['budget','overBudget'].includes(intent)))return {label:'Period unavailable',answer:hint};
  const label='As of '+today+' IST';
  if(['trash','protected','expiring'].includes(intent))return {label,answer:await management(userId,intent,now)};
  const getBills=()=>db.model('FinDue').find({userId}).select('name first count paid cents').lean();
  if(!['budget','daily','overBudget','overview'].includes(intent))return {label,answer:bills(await getBills(),today,intent)};
  const [year,m,d]=today.split('-').map(Number),i=m-1-(current?0:1);
  const start=Date.UTC(year,i,1),end=Date.UTC(year,i+1,1),month=iso(start).slice(0,7);
  const filter={userId,manual:null,date:{$gte:new Date(start-IST),$lt:new Date(end-IST)}};
  const [plans,expenses]=await Promise.all([
    db.model('MonthlyBudget').find({userId,month:{$lte:month}}).sort({month:-1}).limit(1).lean(),
    Expense.find(filter).select('amount category date archive').lean()
  ]);
  const plan=buildForAssistant(month,plans,expenses);
  const report=budget(plan,intent,(end-start)/DAY-d+1,expenses.some(x=>x.archive));
  if(intent!=='overview')return {label:month+' · full budget month',answer:report};
  const [income,dues]=await Promise.all([Income.find(filter).select('amount').lean(),getBills()]);
  const earned=income.reduce((s,r)=>s+Math.round(r.amount*100),0);
  return {label:month+' · full month including future entries',answer:[
    'Income '+fmt(earned)+' · Expenses '+fmt(plan.spent),
    'Net savings '+fmt(earned-plan.spent),report,bills(dues,today,'monthlyDues'),
    bills(dues,today,'upcoming'),'Upcoming dates may overlap this month. Unpaid bills are shown separately.'
  ].join('\n')};
}
module.exports={intents,local,respond,bills,budget,hint};
