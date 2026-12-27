import { useRef, useState } from 'react';
import { LuPencil, LuTrash2, LuX } from 'react-icons/lu';
import moment from 'moment';
import api from '../../utils/axiosInstance';

const input = 'theme-bg theme-text mt-1 w-full rounded-lg border border-slate-400/40 p-3';

export default function TransactionActions({ item, kind, onChanged }) {
  const dialog = useRef(null);
  const [remove,setRemove] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const field = kind === 'income' ? 'source' : 'category';
  const label = kind === 'income' ? 'Source' : 'Category';
  const id = item._id || item.id;
  const date = moment.utc(item.date).utcOffset(330).format('YYYY-MM-DD');
  const amount = Number(item.amount).toLocaleString('en-IN',{style:'currency',currency:'INR'});

  function open(deleting) {
    setError('');
    dialog.current.querySelector('form').reset();
    setRemove(deleting);
    dialog.current.showModal();
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const url = '/api/v1/auth/transaction-actions/' + kind + '/' + id;
    setBusy(true);
    setError('');
    try {
      const response = remove ? await api.delete(url) : await api.patch(url,{
        [field]: String(form.get('name')).trim(),
        amount: form.get('amount'), date: form.get('date')
      });
      if (!response.data?.ok) throw Error();
      dialog.current.close();
      onChanged(id, response.data.item);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not confirm the change. Refresh before trying again.');
    } finally { setBusy(false); }
  }

  return (
    <div className="flex items-center gap-1">
      <button type="button" className="rounded-lg p-2 hover:bg-violet-500/15" title="Edit"
        aria-label={'Edit '+item[field]} onClick={()=>open(false)}><LuPencil size={17}/></button>
      <button type="button" className="rounded-lg p-2 text-red-500 hover:bg-red-500/10" title="Delete"
        aria-label={'Delete '+item[field]} onClick={()=>open(true)}><LuTrash2 size={17}/></button>
      <dialog ref={dialog} aria-label={(remove?'Delete ':'Edit ')+kind}
        onCancel={event=>{if(busy)event.preventDefault();}}
        className="theme-card theme-text fixed inset-0 m-auto max-h-[90dvh] w-[92vw] max-w-md overflow-y-auto rounded-2xl border p-5 text-left shadow-xl backdrop:bg-black/60">
        <form onSubmit={submit} key={String(remove)+item[field]+date+item.amount}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-semibold">{remove?'Delete ':'Edit '}{kind}{remove?'?':''}</h2>
            <button type="button" disabled={busy} aria-label="Close" className="p-2" onClick={()=>dialog.current.close()}><LuX/></button>
          </div>
          {remove ? <>
            <p className="theme-bg break-words rounded-lg p-3 font-semibold">{item[field]} · {amount} · {date}</p>
            <p className="my-4 text-sm">Move to Trash for 30 days. Restore under Profile → Data management. Paid dues are protected.</p>
          </> : <>
            <label>{label}<input name="name" className={input} defaultValue={item[field]} required maxLength={120}/></label>
            <label>Amount (₹)<input name="amount" className={input} defaultValue={item.amount} type="number" min="0.01" step="0.01" required/></label>
            <label>Date<input name="date" className={input} defaultValue={date} type="date" required/></label>
          </>}
          {error && <p role="alert" className="my-3 border-l-4 border-red-500 pl-2 text-sm">{error}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <button type="button" className="card-btn" disabled={busy} onClick={()=>dialog.current.close()}>Cancel</button>
            <button disabled={busy} className={'rounded-lg px-4 py-2 text-sm font-semibold text-white '+(remove?'bg-red-700':'bg-violet-700')}>
              {busy?'Please wait…':remove?'Move to Trash':'Save changes'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
