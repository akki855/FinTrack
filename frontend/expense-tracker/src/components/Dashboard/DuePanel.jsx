import { confirmAction } from '../../components/ConfirmAction';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../utils/axiosInstance';

const url='/api/v1/auth/dues';
const money=cents=>(cents/100).toLocaleString('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const field='theme-bg theme-text block w-full min-w-0 rounded-lg border border-slate-400/40 p-2 mt-1';
const button='rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50';
const kindName={once:'One-time',monthly:'Monthly',emi:'EMI'};
const status=b=>b.finished?'Paid':b.days<0?'Overdue':b.days===0?'Due today':b.days<=3?'Due soon':'Upcoming';
const failure=e=>e.response?.data?.message||'Could not confirm the change. Refresh before retrying.';

function Form({bill,cancel,save,busy}){
  const [kind,setKind]=useState(bill.kind);
  return <form className="card p-5" onSubmit={e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(e.currentTarget));
    save({...data,kind,first:bill.paid?bill.first:data.first});
  }}>
    <h2 className="mb-4 text-lg font-semibold">{bill._id?'Edit reminder':'New reminder'}</h2>
    <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label>Bill name<input className={field} name="name" placeholder="Room rent" defaultValue={bill.name} required maxLength={80}/></label>
      <label>Expense category<input className={field} name="category" placeholder="Rent" defaultValue={bill.category} required maxLength={80}/></label>
      <label>Amount per payment (₹)<input className={field} type="number" min="0.01" max="999999999.99" step="0.01" name="amount" defaultValue={bill.cents?bill.cents/100:''} required/></label>
      <label>First due date<input className={field} type="date" name="first" defaultValue={bill.first} disabled={!!bill.paid} required min="2000-01-01" max="2099-12-31"/></label>
      <label>Repeat<select className={field} value={kind} disabled={!!bill.paid} onChange={e=>setKind(e.target.value)}>
        <option value="once">One-time</option><option value="monthly">Monthly</option><option value="emi">Monthly EMI</option>
      </select></label>
      {kind==='emi'&&<label>Total installments (including recorded payments)<input className={field} type="number" name="count" defaultValue={bill.count||12} min={(bill.paid||0)+1} max={600} required/></label>}
      {bill.paid>0&&<p className="theme-muted sm:col-span-2 text-sm">Changes apply to unpaid installments. The start date and repeat type are locked after the first payment.</p>}
      <div className="flex flex-wrap gap-3 sm:col-span-2"><button className={button}>Save reminder</button><button type="button" className="card-btn" onClick={cancel}>Cancel</button></div>
    </fieldset>
  </form>;
}

export default function DuePanel({compact=false}){
  const [data,setData]=useState(null);
  const [editing,setEditing]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [tick,setTick]=useState(0);
  useEffect(()=>{
    let live=true;
    api.get(url).then(r=>{if(live)setData(r.data);}).catch(()=>{if(live)setError('Cannot load reminders. Check your backend.');});
    return ()=>{live=false;};
  },[tick]);
  function reload(){setError('');setData(null);setTick(t=>t+1);}
  async function act(action,b,body){
    if(busy)return;
    const endpoint=url+'/'+b._id+'/'+b.revision;
    if(action==='delete'&&!(await confirmAction('delete', 'Delete '+b.name+' and its reminder history? Existing expenses will stay.')))return;
    if(action==='pay'&&!(await confirmAction('pay', 'Record '+money(b.cents)+' for '+b.name+' (due '+b.next+') as an expense today? This does not transfer money. Do not record it again if already entered.')))return;
    setBusy(true);setError('');setMessage('');
    try{
      if(action==='pay')await api.post(endpoint+'/pay');
      else if(action==='delete')await api.delete(endpoint);
      else if(b._id)await api.patch(endpoint,body);
      else await api.post(url,body);
      setMessage(action==='pay'?'Payment recorded in Expenses.':action==='delete'?'Reminder removed.':'Reminder saved.');
      setEditing(null);reload();
    }catch(e){setError(failure(e));}
    finally{setBusy(false);}
  }
  if(!data)return <div className="card my-5 p-4">{error||'Loading reminders…'}{error&&<button className="card-btn" onClick={reload}>Retry</button>}</div>;
  const open=data.items.filter(x=>!x.finished);
  const total=key=>open.reduce((s,b)=>s+b[key]*b.cents,0);
  const upcoming=open.filter(x=>x.days>=0);
  const shown=compact?[...open.filter(x=>x.days<0).slice(0,2),...upcoming].slice(0,4):data.items;
  return <div className="theme-text my-6 space-y-4">
    <section className="card p-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Due reminders</h2>
        {compact?<Link className="card-btn" to="/dues">Manage bills →</Link>:
          <button className={button} disabled={busy||!!editing} onClick={()=>{setError('');setMessage('');setEditing({first:data.today,kind:'once'});}}>+ Add reminder</button>}
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {[['Pending',total('pending')],['Unpaid this month',total('thisMonth')],['Overdue',total('overdue')]].map(([name,value])=>
          <div key={name} className="theme-bg rounded-xl p-4"><p className="theme-muted text-xs">{name}</p><strong className="break-words text-lg">{money(value)}</strong></div>)}
      </div>
      <p className="theme-muted mt-3 text-xs">Pending includes unpaid bills through month end, plus the next payment for each later bill. Dates use Indian time.</p>
      {!open.length&&<p className="mt-4 text-sm">No outstanding bills.</p>}
    </section>
    {message&&<p role="status">{message}</p>}
    {error&&<p role="alert">{error} <button className="underline" onClick={()=>{setEditing(null);reload();}}>Refresh</button></p>}
    {editing&&<Form bill={editing} busy={busy} save={body=>act('save',editing,body)} cancel={()=>{setEditing(null);setError('');}}/>}
    {shown.map(b=><article key={b._id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0 flex-1 basis-48">
        <h3 className="break-words font-semibold">{b.name} · {money(b.cents)}</h3>
        <p className="theme-muted text-sm">{b.category} · {kindName[b.kind]} {b.next&&' · '+b.next}</p>
        <span className={'mt-2 inline-block rounded-lg px-2 py-1 text-xs font-semibold '+(b.finished?'bg-green-500/20':b.days<0?'bg-red-500/20':b.days<=3?'bg-orange-500/20':'bg-violet-500/15')}>{status(b)}{b.overdue>1?' × '+b.overdue:''}</span>
        {b.kind==='emi'&&<p className="mt-2 text-sm">{b.paid}/{b.count} paid · {b.count-b.paid} left · {money((b.count-b.paid)*b.cents)} outstanding</p>}
        {!compact&&b.history.length>0&&<details className="mt-2 text-sm"><summary className="cursor-pointer">Payment history</summary>
          {b.history.map(h=><p key={h.expense}>{h.date} · {money(h.cents)} · Due {h.due}</p>)}</details>}
      </div>
      {!compact&&<fieldset className="flex min-w-0 flex-wrap gap-2" disabled={busy||!!editing}>
        {!b.finished&&<><button className={button} onClick={()=>act('pay',b)}>Mark paid</button><button className="card-btn" onClick={()=>{setEditing(b);setMessage('');setError('');window.scrollTo(0,0);}}>Edit</button></>}
        <button className="card-btn" onClick={()=>act('delete',b)}>Delete</button>
      </fieldset>}
    </article>)}
    {!compact&&<p className="theme-muted text-sm">Mark paid records the oldest unpaid installment. Editing or deleting the resulting expense separately does not change the payment history.</p>}
  </div>;
}
