import { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LuLogOut, LuTrash2, LuShieldCheck, LuReceipt, LuSettings, LuX } from 'react-icons/lu';
import './ConfirmAction.css';

const actions = {
  logout: [LuLogOut,'Log out of FinTrack?', 'Log out'],
  password: [LuShieldCheck,'Change password?', 'Change password'],
  delete: [LuTrash2,'Delete reminder?', 'Delete reminder',true],
  pay: [LuReceipt,'Record payment?', 'Record expense'],
  trash: [LuTrash2,'Move to Trash?', 'Move to Trash',true],
  purge: [LuTrash2,'Delete permanently?', 'Delete forever',true],
  settings: [LuSettings,'Update cleanup settings?', 'Save settings']
};

function Confirmation({kind,message,finish}) {
  const ref=useRef(null);
  const [typed,setTyped]=useState('');
  const [Icon,title,action,danger]=actions[kind];
  const locked=kind==='purge' && typed!=='DELETE';
  useLayoutEffect(()=>{
    const dialog=ref.current;
    dialog.showModal();
    dialog.querySelector(kind==='purge'?'input':'.ft-cancel').focus({preventScroll:true});
    const close=()=>dialog.close();
    window.addEventListener('popstate',close);
    return ()=>window.removeEventListener('popstate',close);
  },[kind]);
  return <dialog ref={ref} className={'ft-confirm'+(danger?' ft-danger':'')}
    aria-labelledby="ft-title" aria-describedby="ft-message"
    onClose={e=>finish(e.currentTarget.returnValue==='yes' && !locked)}
    onClick={e=>{if(e.target===e.currentTarget)ref.current.close();}}>
    <div className="ft-panel">
      <div className="ft-top">
        <span className="ft-symbol"><Icon aria-hidden="true" size={25}/></span>
        <button type="button" aria-label="Close" className="ft-close" onClick={()=>ref.current.close()}><LuX size={19}/></button>
      </div>
      <h2 id="ft-title">{title}</h2>
      <p id="ft-message">{message}</p>
      {kind==='purge' && <label>Type <strong>DELETE</strong> to confirm
        <input autoComplete="off" spellCheck={false} value={typed} onChange={e=>setTyped(e.target.value)}/>
      </label>}
      <div className="ft-actions">
        <button className="ft-cancel" type="button" onClick={()=>ref.current.close()}>Cancel</button>
        <button className="ft-accept" type="button" disabled={locked} onClick={()=>{if(!locked)ref.current.close('yes')}}>{action}</button>
      </div>
    </div>
  </dialog>;
}

let active=false;
export function confirmAction(kind,message){
  if(active || !actions[kind] || typeof HTMLDialogElement==='undefined' || !HTMLDialogElement.prototype.showModal)
    return Promise.resolve(false);
  active=true;
  return new Promise(resolve=>{
    const host=document.createElement('div');
    document.body.append(host);
    const root=createRoot(host);
    function finish(ok){
      queueMicrotask(()=>{root.unmount();host.remove();active=false;resolve(ok);});
    }
    root.render(<Confirmation kind={kind} message={message} finish={finish}/>);
  });
}
