import { useEffect, useState } from 'react';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import { useUserAuth } from '../../hooks/useUserAuth';
import api from '../../utils/axiosInstance';

const url='/api/v1/auth/budget';
const money=n=>(n/100).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const monthName=m=>new Date(m+'-01T00:00:00Z').toLocaleDateString('en-IN',{month:'short',year:'numeric',timeZone:'UTC'});
const field='theme-bg theme-text min-w-0 rounded-lg border border-slate-400/40 px-3 py-2';
const primary='rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50';
const problem=err=>err.response?.data?.message||'Could not reach FinTrack. Please try again.';

function Meter({name,limit,spent}){
  const percent=limit?Math.floor(spent*100/limit):0;
  const [status,color]=percent>=100?['Limit reached','#ef4444']:percent>=90?['Near limit','#f97316']:percent>=70?['Warning','#eab308']:['On track','#10b981'];
  return <div className="min-w-0 py-3">
    <div className="flex flex-wrap justify-between gap-2">
      <strong className="break-all">{name}</strong>
      <span>{money(spent)} {limit>0 && ' / '+money(limit)}</span>
    </div>
    {limit>0 ? <>
      <div className="my-3 h-2.5 overflow-hidden rounded-full bg-slate-400/20">
        <div className="h-full rounded-full" style={{backgroundColor:color,width:Math.max(0,Math.min(percent,100))+'%'}} />
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span>{status} · {percent}% used</span>
        <span>{money(Math.abs(limit-spent))} {spent>limit?'over budget':'left'}</span>
      </div>
    </> : <p className="theme-muted text-xs mt-1">No limit set</p>}
  </div>;
}

function Editor({data,onSave,onCancel}){
  const [limit,setLimit]=useState(data.limit?String(data.limit/100):'');
  const [rows,setRows]=useState(()=>data.categories.filter(c=>c.limit).map(c=>({name:c.name,limit:String(c.limit/100)})));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const update=(i,key,value)=>setRows(rows.map((r,j)=>i===j?{...r,[key]:value}:r));
  async function save(e){
    e.preventDefault();
    if(busy)return;
    setBusy(true);
    try{
      const result=await api.put(url,{limit,categories:rows},{params:{month:data.month}});
      onSave(result.data);
    }catch(err){setError(problem(err));setBusy(false);}
  }
  return <form onSubmit={save} className="card p-5">
    <fieldset disabled={busy} className="min-w-0 space-y-4">
      <label>Monthly limit (₹)
        <input className={field+' mt-2 block w-full'} type="number" min="0.01" step="0.01" required value={limit}
          placeholder="15000" onChange={e=>setLimit(e.target.value)} />
      </label>
      <p className="theme-muted text-sm">Optional category limits must fit within the monthly limit. Match the names on your expenses.</p>
      <datalist id="budget-categories">{data.categories.map(c=><option key={c.name} value={c.name}/>)}</datalist>
      {rows.map((row,i)=><div className="flex flex-wrap items-center gap-2" key={i}>
        <input className={field+' flex-1 basis-36'} list="budget-categories" aria-label="Category" placeholder="Food" required maxLength={80}
          value={row.name} onChange={e=>update(i,'name',e.target.value)} />
        <input className={field+' w-32'} type="number" aria-label="Category limit in rupees" placeholder="₹ Limit"
          min="0.01" step="0.01" required value={row.limit} onChange={e=>update(i,'limit',e.target.value)} />
        <button type="button" className="card-btn" onClick={()=>setRows(rows.filter((_,j)=>i!==j))}>Remove</button>
      </div>)}
      <button type="button" className="card-btn" disabled={rows.length>=50} onClick={()=>setRows([...rows,{name:'',limit:''}])}>+ Add category</button>
      <p className="text-sm">Applies from {monthName(data.month)} until the next saved plan. Editing a past plan also changes months that inherit it.</p>
      {error && <p role="alert" className="border-l-4 border-red-500 pl-2">{error}</p>}
      <div className="flex gap-3"><button className={primary}>{busy?'Saving…':'Save budget'}</button>
        <button type="button" className="card-btn" onClick={onCancel}>Cancel</button></div>
    </fieldset>
  </form>;
}

function Plan({month,choose}){
  const [data,setData]=useState(null);
  const [editing,setEditing]=useState(false);
  const [error,setError]=useState('');
  const [tip,setTip]=useState('');
  const [asking,setAsking]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let active=true;
    api.get(url,{params:{month}}).then(result=>{if(active)setData(result.data);})
      .catch(err=>{if(active)setError(problem(err));});
    return ()=>{active=false;};
  },[month,retry]);
  async function suggest(){
    setAsking(true);
    try{setTip((await api.post(url+'/tip',{}, {params:{month},timeout:16000})).data.text);}
    catch(err){setTip(problem(err));}
    finally{setAsking(false);}
  }
  if(error)return <div role="alert">{error}<button className="card-btn" onClick={()=>{setError('');setRetry(retry+1);}}>Retry</button></div>;
  if(!data)return <p role="status">Loading budget…</p>;
  if(editing)return <Editor data={data} onCancel={()=>setEditing(false)} onSave={next=>{setData(next);setTip('');setEditing(false);}}/>;
  const review=data.categories.find(c=>c.limit && c.spent>=c.limit);
  return <>
    <section className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{monthName(month)}</h2>
        <button className={primary} disabled={asking} onClick={()=>setEditing(true)}>{data.limit?'Edit budget':'Set budget'}</button>
      </div>
      {data.from && data.from!==month && <p className="theme-muted text-sm">Using limits from {monthName(data.from)}</p>}
      <Meter name="Total expenses" {...data}/>
      {review && <p role="status" className="mt-2 rounded-lg bg-orange-500/10 p-3">{review.name} has reached its limit. You can still record expenses.</p>}
    </section>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="card p-5">
        <h2 className="text-lg font-semibold">By category</h2>
        {!data.categories.length && <p className="theme-muted mt-3">No expenses or category limits this month.</p>}
        {data.categories.map(c=><Meter key={c.name} {...c}/>)}
      </section>
      <section className="card p-5">
        <h2 className="text-lg font-semibold">Six-month history</h2>
        <p className="theme-muted text-sm mt-1">Select a month to see its categories.</p>
        <div className="mt-4 grid grid-cols-3 text-xs theme-muted"><span>Month</span><span>Spent</span><span>Limit</span></div>
        {data.history.map(h=><button key={h.month} type="button" disabled={h.month===month||h.month<'1900-01'}
          className="grid w-full grid-cols-3 break-words border-b border-slate-400/20 py-3 text-left text-sm hover:bg-violet-500/10"
          onClick={()=>choose(h.month)}><span>{monthName(h.month)}</span><span>{money(h.spent)}</span><span>{h.limit?money(h.limit):'—'}</span></button>)}
      </section>
    </div>
    {data.limit>0 && <section className="card p-5">
      <button className="card-btn" disabled={asking} onClick={suggest}>{asking?'Asking…':'Get a Gemini budget tip'}</button>
      <p className="theme-muted mt-2 text-xs">Shares only your spending level and whether any category reached its limit. No amounts or names.</p>
      <p className="mt-2" role="status">{tip}</p>
    </section>}
  </>;
}

export default function Budget(){
  useUserAuth();
  const [month,choose]=useState(()=>new Date(Date.now()+19800000).toISOString().slice(0,7));
  return <DashboardLayout activeMenu="Budget">
    <div className="theme-text my-6 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Monthly budget</h1>
        <input type="month" min="1900-01" max="2099-12" aria-label="Budget month" className={field} value={month} onChange={e=>choose(e.target.value)} />
      </header>
      {month && <Plan key={month} month={month} choose={choose}/>}
    </div>
  </DashboardLayout>;
}
