import {useCallback,useEffect,useRef,useState} from 'react';
import {LuBell,LuX,LuTrash2} from 'react-icons/lu';
import api from '../../utils/axiosInstance';

const url='/api/v1/auth/notifications';
const labels={dues:'Due reminders',welcome:'Welcome',income:'Income',expense:'Expenses',budget:'Budget warnings',low:'Low balance',reset:'Password reset',monthly:'Monthly summary'};

export default function NotificationBell(){
  const popup=useRef(null);
  const [data,setData]=useState(null);
  const [prefs,setPrefs]=useState(null);
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  const [code,setCode]=useState('');
  const load=useCallback(async()=>{
    const {data:result}=await api.get(url);
    setData(result);
    return result;
  },[]);
  useEffect(()=>{
    const refresh=()=>{if(!document.hidden)load().catch(()=>setStatus('Could not refresh alerts. Check the backend.'));};
    refresh();
    const timer=setInterval(refresh,30000);
    return ()=>clearInterval(timer);
  },[load]);
  async function action(task,message='',sync=false){
    if(busy)return;
    setBusy(true);setStatus('');
    try{
      await task();
      const latest=await load();
      if(sync){setPrefs(latest);setCode('');}
      setStatus(message);
    }catch(err){setStatus(err.response?.data?.message||'Request failed. Please retry.');}
    finally{setBusy(false);}
  }
  function toggle(channel,type){
    const list=prefs[channel];
    setPrefs({...prefs,[channel]:list.includes(type)?list.filter(x=>x!==type):[...list,type]});
  }
  const count=data?.count||0;
  return <>
    <button type="button" aria-label={'Notifications, '+count+' unread'} title="Notifications"
      className="relative rounded-xl p-2 hover:bg-violet-500/10"
      onClick={()=>{setPrefs(null);setStatus('');popup.current.showModal();load().catch(()=>setStatus('Cannot load alerts.'));}}>
      <LuBell size={20}/>
      {count>0&&<span className="absolute -top-1 -right-1 rounded-full bg-red-600 px-1.5 text-[10px] font-bold text-white">{count>99?'99+':count}</span>}
    </button>
    <dialog ref={popup} aria-label="Notifications" className="theme-card theme-text fixed inset-0 m-auto max-h-[88dvh] w-[94vw] max-w-md overflow-y-auto rounded-2xl border p-5 text-sm shadow-xl backdrop:bg-black/50">
      <header className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{prefs?'Alert settings':'Notifications'}</h2>
        <button type="button" aria-label="Close" className="p-2" onClick={()=>popup.current.close()}><LuX size={20}/></button>
      </header>
      {status&&<p role="status" className="mb-3 rounded-lg bg-violet-500/10 p-3">{status}</p>}
      {data&&<fieldset disabled={busy} className="min-w-0">
        <div className="mb-4 flex flex-wrap gap-2">
          <button className="card-btn" onClick={()=>{setPrefs(prefs?null:data);setStatus('');}}>{prefs?'Back':'Settings'}</button>
          {!prefs&&count>0&&<button className="card-btn" onClick={()=>action(()=>api.post(url+'/read'))}>Mark all as read</button>}
        </div>
        {prefs?<div className="space-y-4">
          {!data.ready&&<p className="theme-muted">Brevo is not configured. In-app alerts still work.</p>}
          {data.ready&&!data.verified&&<>
            <p className="break-all">Verify {data.email} to enable welcome, budget, password reset and monthly emails.</p>
            <button className="card-btn" onClick={()=>action(()=>api.post(url+'/code'),'Check your inbox. The code expires in 10 minutes.')}>Send verification code</button>
            <div className="flex gap-2">
              <input className="theme-bg w-full min-w-0 rounded-lg border p-2" aria-label="Email verification code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} placeholder="6-digit code"/>
              <button className="card-btn" disabled={code.length!==6} onClick={()=>action(()=>api.post(url+'/verify',{code}),'Verified. Review your settings below.',true)}>Verify</button>
            </div>
          </>}
          {data.verified&&<p className="break-all">Verified · {data.email}</p>}
          <div className="grid grid-cols-[1fr_54px_54px] gap-y-3 text-center">
            <span className="text-left">Alert</span><span>App</span><span>Email</span>
            {Object.entries(labels).map(([type,label])=><div className="contents" key={type}>
              <span className="text-left">{label}</span>
              {['app','mail'].map(channel=><input key={channel} type="checkbox" aria-label={label+' '+channel}
                disabled={channel==='mail'&&!data.verified} checked={prefs[channel].includes(type)}
                onChange={()=>toggle(channel,type)}/>)}
            </div>)}
          </div>
          <label>Low balance in ₹ (0 disables)
            <input type="number" min="0" className="theme-bg mt-2 block w-full rounded-lg border p-2" value={prefs.minimum} onChange={e=>setPrefs({...prefs,minimum:e.target.value})}/>
          </label>
          <button className="btn-primary" onClick={()=>action(()=>api.put(url,{app:prefs.app,mail:prefs.mail,minimum:Number(prefs.minimum)}),'Preferences saved.',true)}>Save preferences</button>
        </div>:<>
          {!data.items.length&&<p className="theme-muted">No notifications yet.</p>}
          {data.items.map(item=><div key={item._id} className={'mb-2 flex items-start gap-2 rounded-xl p-3 '+(item.read?'theme-bg':'bg-violet-500/10')}>
            <div className="flex-1">
              <strong>{item.type==='retention'?'Transaction cleanup':labels[item.type]} {item.read?'':'· New'}</strong>
              <p className="my-1">{item.text}</p>
              <p className="theme-muted text-xs">{new Date(item.at).toLocaleString('en-IN')}{item.delivery==='failed'?' · Email failed':''}</p>
            </div>
            <button aria-label="Delete notification" className="p-2" onClick={()=>action(()=>api.delete(url+'/'+item._id))}><LuTrash2/></button>
          </div>)}
        </>}
      </fieldset>}
    </dialog>
  </>;
}
