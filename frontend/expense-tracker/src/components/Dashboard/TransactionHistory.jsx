import { useState } from 'react';
import { LuDownload } from 'react-icons/lu';
import moment from 'moment';
import { getCategoryIcon } from '../../utils/helper';
import TransactionActions from './TransactionActions';

const money = value => Number(value).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const defaults = {query:'', group:'', from:'', to:'', sort:'newest'};
const control = 'theme-bg theme-text mt-1 block min-w-0 w-full rounded-lg border border-slate-400/40 p-2 text-sm';
const normalize = value => String(value ?? '').trim().toLowerCase();
function filterRows(items, field, f) {
  const q=normalize(f.query).replace(/[₹,]/g,'').trim();
  const rows=items.filter(row=>{
    const name=normalize(row[field]);
    if(f.group && f.group!==name) return false;
    if(q && !name.replace(/,/g,'').includes(q) && !String(row.amount).includes(q)) return false;
    if(f.from || f.to){
      const day=new Date(row.date);
      if(!Number.isFinite(day.getTime()))return false;
      const key=new Date(+day+19800000).toISOString().slice(0,10);
      if((f.from && key<f.from)||(f.to && key>f.to))return false;
    }
    return true;
  });
  return rows.sort((a,b)=>{
    const newest=new Date(b.date)-new Date(a.date);
    if(f.sort==='high')return b.amount-a.amount || newest;
    if(f.sort==='low')return a.amount-b.amount || newest;
    return f.sort==='oldest'?-newest:newest;
  });
}

export default function TransactionHistory({kind,items,setItems,onDownload,loading}) {
  const [page,setPage] = useState(0);
  const [message,setMessage] = useState('');
  const income = kind==='income';
  const field = income?'source':'category';
  const days = income?60:30;
  const [filters,setFilters]=useState(defaults);
  const invalid=filters.from && filters.to && filters.from>filters.to;
  const groups=new Map();
  for(const item of items){
    const key=normalize(item[field]);
    if(key && !groups.has(key))groups.set(key,String(item[field]).trim());
  }
  if(filters.group && !groups.has(filters.group))groups.set(filters.group,filters.group);
  const sorted=filterRows(items,field,filters);
  const matched=sorted.reduce((n,x)=>n+Math.round(Number(x.amount)*100),0)/100;
  function update(next){
    setPage(0);
    setMessage('');
    setFilters(next);
  }
  function bind(key){
    return {value:filters[key],onChange:e=>update({...filters,[key]:e.target.value})};
  }
  const pages = Math.max(1,Math.ceil(sorted.length/10));
  const current = Math.min(page,pages-1);
  const rows = sorted.slice(current*10,current*10+10);
  const cutoff = moment.utc().utcOffset(330).startOf('day').subtract(days-1,'days');
  const recent = items.filter(x=>moment(x.date).isBetween(cutoff,cutoff.clone().add(days,'days'),null,'[)'));
  const total = recent.reduce((s,x)=>s+Math.round(Number(x.amount)*100),0)/100;

  function changed(id,updated) {
    const same=x=>(x._id||x.id)===id;
    setItems(old=>updated?old.map(x=>same(x)?{...x,...updated}:x):old.filter(x=>!same(x)));
    setMessage(updated?'Changes saved.':'Transaction deleted.');
    setPage(0);
  }

  return <section className="card theme-text min-w-0 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{income?'Income':'Expense'} history ({items.length})</h2>
      <button type="button" onClick={onDownload} className="card-btn"><LuDownload/> Download all</button>
    </header>
    <div className="mt-5 grid grid-cols-1 gap-x-3 sm:grid-cols-2 xl:grid-cols-5">
      <label>Search
        <input type="search" className={control} {...bind('query')} placeholder={income?'Source or amount':'Category or amount'} />
      </label>
      <label>{income?'Source':'Category'}
        <select className={control} {...bind('group')}>
          <option value="">{income?'All sources':'All categories'}</option>
          {[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([value,label])=>
            <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label>From<input type="date" className={control} {...bind('from')}/></label>
      <label>To<input type="date" className={control} {...bind('to')}/></label>
      <label>Sort by
        <select className={control} {...bind('sort')}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="high">Highest amount</option>
          <option value="low">Lowest amount</option>
        </select>
      </label>
    </div>
    <div className="my-3 flex flex-wrap items-center justify-between gap-3 text-sm">
      {invalid ? <p role="alert">Choose an end date on or after the start date.</p> :
        <p aria-live="polite">{sorted.length} of {items.length} records · <strong>{money(matched)}</strong></p>}
      <button type="button" className="card-btn" onClick={()=>update(defaults)}>Clear filters</button>
    </div>
    <p role="status" className="my-2 text-sm">{message}</p>
    {loading ? <p>Loading transactions…</p> : invalid ? null : rows.length===0 ? <p>No transactions found.</p> :
      rows.map(item=><div key={item._id||item.id} className="flex flex-wrap items-center gap-3 border-b border-slate-400/20 py-3">
        <span className="theme-bg hidden size-10 shrink-0 items-center justify-center rounded-full text-xl sm:flex">
          {getCategoryIcon(item[field],kind)}
        </span>
        <div className="min-w-0 flex-1 basis-28">
          <h3 className="break-words text-sm font-semibold">{item[field]}</h3>
          <p className="theme-muted text-xs">{moment.utc(item.date).utcOffset(330).format('DD MMM YYYY')}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <span className={'text-sm font-semibold '+(income?'text-green-600':'text-red-500')}>
            {income?'+':'−'}{money(item.amount)}
          </span>
          <TransactionActions kind={kind} item={item} onChanged={changed}/>
        </div>
      </div>)}
    {pages>1&&<div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <button type="button" disabled={!current} className="card-btn disabled:opacity-40" onClick={()=>setPage(current-1)}>Previous</button>
      <span>{current+1} / {pages}</span>
      <button type="button" disabled={current+1>=pages} className="card-btn disabled:opacity-40" onClick={()=>setPage(current+1)}>Next</button>
    </div>}
    <p className="mt-4 text-sm font-semibold">All records in the last {days} days · {money(total)}</p>
  </section>;
}
