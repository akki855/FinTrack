import { useRef, useState } from 'react';
import axiosInstance from '../../utils/axiosInstance';

const url = '/api/v1/auth/monthlyReport';
const rupees = n => n.toLocaleString('en-IN',{style:'currency',currency:'INR'});
const defaultMonth = () => new Date(Date.now()+19800000).toISOString().slice(0,7);

function Bars({items}) {
  const max = items.reduce((m,[,n])=>Math.max(m,Math.abs(n)),1);
  return items.map(([label,value,color])=>(
    <div key={label} style={{margin:'12px 0',breakInside:'avoid'}}>
      <div style={{display:'flex',justifyContent:'space-between',gap:12,overflowWrap:'anywhere'}}>
        <span>{label}</span><strong>{rupees(value)}</strong>
      </div>
      <div style={{background:'rgba(148,163,184,.18)',marginTop:5,borderRadius:6}}>
        <div style={{width:Math.abs(value)*100/max+'%',height:9,background:color||'#8b5cf6',borderRadius:6}} />
      </div>
    </div>
  ));
}

function printReport(node) {
  const win=window.open('','_blank');
  if(!win) return false;
  win.opener=null;
  const doc=win.document;
  doc.title='FinTrack-'+node.dataset.month;
  const style=doc.createElement('style');
  style.textContent='@page{size:A4;margin:16mm}body{font:14px Arial;color:#172033;print-color-adjust:exact;-webkit-print-color-adjust:exact}table{width:100%;border-collapse:collapse;font-size:12px}td,th{text-align:left;padding:7px;border-bottom:1px solid #ddd;overflow-wrap:anywhere}tr{break-inside:avoid}h3{break-after:avoid}';
  doc.head.append(style);
  doc.body.append(doc.importNode(node,true));
  win.focus();
  win.print();
  return true;
}

export default function MonthlyReport(){
  const [month,setMonth]=useState(defaultMonth);
  const [data,setData]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const content=useRef(null);

  async function load(excel=false){
    setBusy(true);
    setError('');
    if(!excel) setData(null);
    try {
      const result=await axiosInstance.get(url,{
        params:{month,format:excel?'xlsx':'json'},responseType:excel?'blob':'json'
      });
      if(excel){
        const link=document.createElement('a');
        link.href=URL.createObjectURL(result.data);
        link.download='FinTrack-'+month+'.xlsx';
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      } else setData(result.data);
    } catch {
      setError('Could not load the report. Check your login and backend, then retry.');
    } finally { setBusy(false); }
  }

  return (
    <section className="card min-w-0 p-5 my-6 theme-text">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">Monthly reports</h2>
          <p className="theme-muted text-xs">Income, spending and net savings · Indian time</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="Report month" type="month" value={month} disabled={busy}
            className="theme-bg rounded-lg border p-2 text-sm"
            onChange={e=>{setMonth(e.target.value);setData(null);setError('');}} />
          <button type="button" disabled={busy||!month} onClick={()=>load()}
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm text-white disabled:opacity-60">
            {busy?'Preparing…':'View report'}
          </button>
        </div>
      </div>
      {error && <p className="mt-3" role="alert">{error}</p>}
      {data && <>
        <div className="flex flex-wrap gap-3 my-4">
          <button type="button" className="card-btn" onClick={()=>{
            if(!printReport(content.current)) setError('Allow pop-ups for FinTrack to print your report.');
          }}>Print / Save PDF</button>
          <button type="button" className="card-btn" disabled={busy} onClick={()=>load(true)}>Download Excel</button>
          <button type="button" className="card-btn" disabled={busy} onClick={()=>setData(null)}>Close</button>
        </div>
        <article ref={content} data-month={month} className="text-sm">
          <h2 className="font-bold text-xl">FinTrack · {new Date(month+'-01T00:00:00Z').toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}</h2>
          <Bars items={[[ 'Income',data.earned,'#059669'],['Expenses',data.spent,'#e05262']]} />
          <p className="font-bold text-lg">{data.net<0?'Shortfall':'Net savings'} · {rupees(Math.abs(data.net))}</p>
          {data.categories.length>0 && <>
            <h3 className="mt-6 font-semibold">Expenses by category</h3>
            <Bars items={data.categories} />
          </>}
          <h3 className="my-4 font-semibold">Transactions ({data.rows.length})</h3>
          {!data.rows.length ? <p>No transactions recorded for this month.</p> :
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead><tr>{['Date (IST)','Type','Category or source','Amount'].map(x=><th className="p-2" key={x}>{x}</th>)}</tr></thead>
                <tbody>{data.rows.map((row,i)=><tr key={i} className="border-t border-slate-400/25">
                  {row.map((value,j)=><td key={j} className="p-2">{j===3?rupees(value):value}</td>)}
                </tr>)}</tbody>
              </table>
            </div>}
        </article>
      </>}
    </section>
  );
}
