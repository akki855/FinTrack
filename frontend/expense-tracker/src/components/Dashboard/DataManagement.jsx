import { confirmAction } from '../../components/ConfirmAction';
import {useEffect,useState} from 'react';
import api from '../../utils/axiosInstance';
const url='/api/v1/auth/retention';
const btn='rounded-xl border border-violet-400 px-3 py-2 text-sm font-medium disabled:opacity-50';
export default function DataManagement(){
 const [data,set]=useState(null),[months,period]=useState(0),[mail,email]=useState(false);
 const [msg,say]=useState(''),[busy,wait]=useState(false),[view,tab]=useState('Active');
 const [sel,select]=useState([]),[page,go]=useState(0),[q,search]=useState('');
 async function load(){
  const {data:d}=await api.get(url,{timeout:60000});
  set(d);period(d.months);email(d.email);select([]);go(0);
 }
 useEffect(()=>{load().catch(()=>say('Could not load retention settings. Refresh to retry.'));},[]);
 async function perform(fn){
  wait(true);say('');
  try{await fn();await load();say('Updated.');}
  catch(e){say(e.response?.data?.message||'Could not confirm the change. Refresh before retrying.');}
  finally{wait(false);}
 }
 if(!data)return <p role="status">{msg||'Loading settings…'}</p>;
 const list=data.rows.filter(r=>(view==='Trash'?r.trash:view==='Summaries'?r.archive:!r.trash&&!r.archive&&(view==='Active'||r.keep||r.linked))&&r.name.toLowerCase().includes(q.toLowerCase()));
 async function change(action,items){
  if(action==='purge'&&!(await confirmAction('purge','This permanently removes the transaction details. You won’t be able to restore them.')))return;
  if(action==='trash'&&!(await confirmAction('trash','This removes the amount from your totals immediately. You can restore the transaction from Trash for 30 days.')))return;
  perform(async()=>{
   for(const kind of ['income','expense']){
    const ids=items.filter(r=>r.kind===kind).map(r=>r.id);
    if(ids.length)await api.post(url+'/change',{kind,ids,action,confirm:action==='purge'?'DELETE':undefined});
   }
  });
 }
 async function backup(){
  wait(true);
  try{
   const res=await api.get(url+'/excel',{responseType:'blob',timeout:90000});
   const a=document.createElement('a');a.href=URL.createObjectURL(res.data);a.download='FinTrack-backup.xlsx';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }catch{say('Backup failed. Please retry before enabling cleanup.');}
  finally{wait(false);}
 }
 return <section className="card theme-text mt-5 space-y-4">
  <h2 className="text-xl font-semibold">Data management</h2>
  <p className="text-sm theme-muted">Currently {data.months?data.months+' months':'off'} · Age starts from the later of creation or transaction date. In-app warnings arrive 5, 3 and 1 day before Trash. Older entries also get the full warning period.</p>
  <p className="text-sm">Automatic cleanup keeps totals but permanently removes individual details after 30 days in Trash. Manual deletions remove the amount from totals immediately. Paid dues are excluded. Download a private copy before cleanup.</p>
  <button disabled={busy} className={btn} onClick={backup}>Download all · Excel</button>
  <fieldset disabled={busy} className="space-y-3">
   <label className="block">Keep transactions
    <select className="theme-bg theme-text border rounded-lg p-2 ml-2" value={months} onChange={e=>period(+e.target.value)}>
     {[0,3,6,12,24].map(m=><option key={m} value={m}>{m?m+' months':'Forever · off'}</option>)}
    </select>
   </label>
   <label className="block text-sm"><input type="checkbox" checked={mail} disabled={!data.verified&&!mail} onChange={e=>email(e.target.checked)}/> Email warnings {data.verified?'':'· verify in Notifications first'}</label>
   <button className={btn} disabled={months===data.months&&mail===data.email} onClick={async ()=>{
     if(await confirmAction('settings', 'Saving resets warning dates and returns automatic Trash to history. Manual Trash is unchanged. '+(months?'Unprotected details will be permanently removed after the warning and recovery periods. Continue?':'Stop automatic cleanup?')))
      perform(()=>api.put(url,{months,email:!!months&&mail}));
   }}>Save preferences</button>
   <div className="flex flex-wrap gap-2">{['Active','Protected','Trash','Summaries'].map(v=><button key={v} aria-pressed={view===v} className={btn+(v===view?' bg-violet-700 text-white':'')} onClick={()=>{tab(v);go(0);select([]);search('');}}>{v}</button>)}</div>
   <input className="theme-bg theme-text border p-2 rounded-lg w-full" placeholder="Find category or source" value={q} onChange={e=>{search(e.target.value);go(0);select([]);}}/>
   {view==='Active'&&<button className={btn} disabled={!sel.length} onClick={()=>change('keep',sel)}>★ Keep selected ({sel.length})</button>}
   <p role="status">{busy?'Working…':msg}</p>
   {!list.length&&<p>No matching records.</p>}
   {list.slice(page*10,page*10+10).map(r=><div key={r.kind+r.id} className="border-t py-3 text-sm break-words">
    {view==='Active'&&!r.linked&&!r.keep&&<input aria-label={'Select '+r.name} type="checkbox" checked={sel.includes(r)} disabled={!sel.includes(r)&&sel.length>=200} onChange={e=>select(e.target.checked?[...sel,r]:sel.filter(x=>x!==r))}/>}
    <strong> {r.name} · ₹{r.amount.toLocaleString('en-IN')}</strong>
    <p>{r.kind} · {r.archive||r.date} {r.due&&!r.trash?' · Trash on '+r.due+' IST':''}</p>
    {r.linked?'Protected · paid due':r.archive?'Monthly total only':r.trash?<><p>{r.manual?'Manual':'Automatic'} · Removal after {new Date(r.trash).toLocaleString('en-IN')}</p>
    <button className={btn} onClick={()=>change('restore',[r])}>Restore & protect</button> <button className={btn} onClick={()=>change('purge',[r])}>Delete forever</button></>:<>
    <button className={btn} onClick={()=>change(r.keep?'release':'keep',[r])}>{r.keep?'★ Remove protection':'☆ Keep forever'}</button> <button className={btn} onClick={()=>change('trash',[r])}>Move to Trash</button></>}
   </div>)}
   <button className={btn} disabled={!page} onClick={()=>go(page-1)}>Previous</button> {page+1} / {Math.max(1,Math.ceil(list.length/10))} <button className={btn} disabled={(page+1)*10>=list.length} onClick={()=>go(page+1)}>Next</button>
  </fieldset>
 </section>;
}
