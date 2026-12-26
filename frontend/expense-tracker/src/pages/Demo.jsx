import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LuWallet, LuTrash2 } from 'react-icons/lu';
import FinanceOverview from '../components/Dashboard/FinanceOverview';
import Last30DaysExpenses from '../components/Dashboard/Last30DaysExpenses';

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 });
const money = paise => currency.format(paise / 100);
const day = offset => new Date(Date.now() - offset * 86400000).toISOString();
function samples() {
  return [
    ['Groceries', -850, 0], ['Freelance', 5500, 1], ['Internet', -699, 3],
    ['Travel', -2400, 5], ['Dining', -1250, 7], ['Rent', -12000, 10],
    ['Salary', 45000, 12],
  ].map(([name, amount, days], id) => ({ id, name, value: amount * 100, date: day(days) }));
}
const field = 'theme-card theme-text min-w-0 w-full rounded-xl border border-slate-400/50 p-3';
const action = 'rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white hover:bg-violet-800';

export default function Demo() {
  const [rows, setRows] = useState(samples);
  const [filter, setFilter] = useState('All');
  const [budget, setBudget] = useState(25000);
  const [message, setMessage] = useState('');
  const expenses = rows.filter(r => r.value < 0);
  const spent = expenses.reduce((sum, r) => sum - r.value, 0);
  const income = rows.reduce((sum, r) => sum + Math.max(r.value, 0), 0);
  const left = budget * 100 - spent;
  const visible = rows.filter(r => filter === 'All' || (r.value > 0 ? 'Income' : 'Expense') === filter);

  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = data.get('name').trim();
    const value = Math.round(Number(data.get('amount')) * 100) * Number(data.get('sign'));
    if (!name || !Number.isSafeInteger(value) || !value) return setMessage('Enter a label and a positive amount.');
    setRows([{ name, value, date: day(0), id: (rows[0]?.id ?? 0) - 1 }, ...rows]);
    setFilter('All');
    setMessage(name + ' added.');
    form.reset();
  }

  return <main className="theme-bg theme-text min-h-screen">
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-bold"><LuWallet className="text-violet-500"/>FinTrack Demo</h1>
        <Link className="font-semibold underline" to="/login">Exit demo</Link>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-500/10 p-4 text-sm">
        Sample data only. Changes disappear on refresh or exit.
        <button className="font-semibold underline" onClick={() => window.location.reload()}>Reset demo</button>
      </div>
      <div aria-live="polite" className="grid gap-3 sm:grid-cols-3">
        {[['Balance',income-spent],['Income',income],['Expenses',spent]].map(([label,value]) =>
          <section className="card p-5" key={label}><span className="theme-muted">{label}</span>
            <p className="break-all text-2xl font-bold">{money(value)}</p></section>)}
      </div>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold">Add a sample transaction</h2>
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select name="sign" className={field} aria-label="Transaction type"><option value="-1">Expense</option><option value="1">Income</option></select>
          <input className={field} name="name" aria-label="Label" required maxLength={40} placeholder="e.g. Coffee"/>
          <input className={field} name="amount" aria-label="Amount" required type="number" step="0.01" min="0.01" max="10000000" placeholder="Amount in ₹"/>
          <button className={action}>Add transaction</button>
        </form>
        <p role="status" className="text-sm">{message}</p>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <FinanceOverview totalBalance={(income-spent)/100} totalExpense={spent/100} totalIncome={income/100}/>
        <section className="card min-w-0 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Transactions</h2>
            <select aria-label="Filter transactions" className="theme-card rounded-lg p-2" value={filter} onChange={e=>setFilter(e.target.value)}>
              <option>All</option><option>Income</option><option>Expense</option>
            </select>
          </div>
          <ul className="max-h-80 overflow-auto">{visible.map(r=>
            <li key={r.id} className="flex flex-wrap items-center gap-2 border-b border-slate-400/20 py-2">
              <div className="min-w-0 flex-1 break-words">{r.name}<p className="theme-muted text-xs">{new Date(r.date).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'})}</p></div>
              <strong>{r.value>0?'+':''}{money(r.value)}</strong>
              <button className="rounded-lg p-3 hover:bg-red-500/10" aria-label={'Remove '+r.name} onClick={()=>{setRows(rows.filter(item=>item.id!==r.id));setMessage(r.name+' removed.');}}><LuTrash2/></button>
            </li>)}</ul>
          {!visible.length && <p className="theme-muted py-4">No matching transactions.</p>}
        </section>
      </div>
      <section className="card p-5">
        <label className="font-semibold">Spending budget · {money(budget*100)}
          <input type="range" className="my-3 w-full accent-violet-600" min="5000" max="75000" step="500" value={budget} onChange={e=>setBudget(Number(e.target.value))}/>
        </label>
        <p>{money(Math.abs(left))} {left<0?'over budget':'remaining'}</p>
      </section>
      <Last30DaysExpenses expenses={expenses.map(r=>({date:r.date,category:r.name,amount:-r.value/100}))}/>
      <Link to="/signup" className={action+' block text-center'}>Create your own account</Link>
    </div>
  </main>;
}
