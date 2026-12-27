import { useEffect, useRef, useState } from 'react';
import { LuSparkles, LuX } from 'react-icons/lu';
import axiosInstance from '../../utils/axiosInstance';

const prompts = [
  ['summary','Income vs expenses'],['expense','Total spent'],['income','Total earned'],
  ['categories','Top categories'],['largest','Largest expense'],['savings','Savings ideas']
];

const topics = {
  Spending: prompts,
  Budget: [['budget','Budget left'],['overBudget','Over-limit categories'],['daily','Daily share'],['overview','Full overview']],
  Reminders: [['today','Today'],['tomorrow','Tomorrow'],['overdue','Overdue'],['monthlyDues','This month'],['upcoming','Upcoming bills']],
  Data: [['protected','Protected'],['trash','Trash'],['expiring','Cleanup warnings']]
};

export default function FinanceAssistant() {
  const dialog = useRef(null);
  const log = useRef(null);
  const [messages,setMessages] = useState([]);
  const [text,setText] = useState('');
  const [period,setPeriod] = useState('current');
  const [topic,setTopic] = useState('Spending');
  const [busy,setBusy] = useState(false);

  useEffect(()=>{
    log.current.scrollTop = log.current.scrollHeight;
  },[messages,busy]);

  async function ask(label, body) {
    if (busy || !label.trim()) return;
    setBusy(true);
    setMessages(old=>[...old.slice(-18),{mine:true,text:label}]);
    try {
      const {data} = await axiosInstance.post('/api/v1/auth/assistant',body,{timeout:18000});
      if (!data?.answer) throw Error();
      setMessages(old=>[...old,{text:data.answer,title:data.label+' · '+data.mode}]);
      if (body.question) setText('');
    } catch (error) {
      setMessages(old=>[...old,{text:error.response?.data?.message || 'Could not reach the assistant. Restart the backend and check your login.'}]);
    } finally { setBusy(false); }
  }

  return (
    <>
      <button type="button" onClick={()=>dialog.current.showModal()}
        aria-label="Ask FinTrack" title="Ask FinTrack" className="flex shrink-0 items-center gap-2 rounded-xl bg-violet-700 p-3 sm:px-4 text-sm font-semibold text-white hover:bg-violet-800">
        <LuSparkles size={18} /><span className="hidden sm:inline">Ask FinTrack</span>
      </button>
      <dialog ref={dialog} aria-labelledby="assistant-title"
        className="theme-card theme-text fixed inset-0 m-auto w-[94vw] max-w-md rounded-2xl border p-0 shadow-2xl backdrop:bg-black/50">
        <div className="flex h-[min(680px,88dvh)] flex-col text-sm">
          <header className="flex items-center justify-between p-4">
            <h2 id="assistant-title" className="text-lg font-semibold">Ask FinTrack</h2>
            <button type="button" className="p-2" aria-label="Close assistant" onClick={()=>dialog.current.close()}><LuX size={21}/></button>
          </header>
          <div ref={log} role="log" className="theme-bg min-h-0 flex-1 space-y-3 overflow-auto p-4">
            {!messages.length && <p>Try “What is my remaining budget?”, “Which bills are due tomorrow?” or “Show my protected transactions.”</p>}
            {messages.map((m,i)=><div key={i} className={'w-fit max-w-[95%] whitespace-pre-line break-words rounded-xl p-3 '+(m.mine?'ml-auto bg-violet-700 text-white':'theme-card border')}>
              {m.title && <p className="theme-muted mb-1 text-xs">{m.title}</p>}{m.text}
            </div>)}
            {busy && <p role="status">Checking your records…</p>}
          </div>
          <fieldset disabled={busy} className="min-w-0 max-h-[54%] overflow-y-auto p-3">
            <label className="flex items-center justify-between text-xs">Quick questions
              <select aria-label="Topic" className="theme-card rounded-lg border p-2" value={topic} onChange={e=>{setTopic(e.target.value);setPeriod('current');}}>
                {Object.keys(topics).map(t=><option key={t}>{t}</option>)}
              </select>
            </label>
            {['Spending','Budget'].includes(topic) && <label className="flex items-center justify-between text-xs">Period
              <select className="theme-card rounded-lg border p-2" value={period} onChange={e=>setPeriod(e.target.value)}>
                <option value="current">This month</option><option value="previous">Last month</option>{topic==='Spending' && <option value="all">All time</option>}
              </select>
            </label>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {topics[topic].filter(([key])=>period==='current'||!['daily','overview'].includes(key)).map(([intent,label])=><button type="button" key={intent} onClick={()=>ask(label,{intent,period})}
                className="rounded-full bg-violet-500/10 px-3 py-2 text-xs hover:bg-violet-500/20">{label}</button>)}
            </div>
            <p className="theme-muted my-3 text-xs">Read only. Include dates in typed questions. Unmatched questions may go to Gemini. Leave out private details.</p>
            <form className="flex gap-2" onSubmit={e=>{e.preventDefault();ask(text.trim(),{question:text.trim()});}}>
              <input aria-label="Ask a question" className="theme-bg min-w-0 flex-1 rounded-lg border p-2" placeholder="Ask about this month…" maxLength={300} value={text} onChange={e=>setText(e.target.value)} />
              <button type="submit" disabled={!text.trim()} className="rounded-lg bg-violet-700 px-4 py-2 text-white disabled:opacity-60">Ask AI</button>
            </form>
          </fieldset>
        </div>
      </dialog>
    </>
  );
}
