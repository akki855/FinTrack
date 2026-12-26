import { SaveCode, ResetForm } from './Recovery';
// import { useContext, useState } from 'react';
import { useContext, useState, useEffect } from 'react';
import { wakeServer } from '../../utils/wakeServer';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layouts/AuthLayout';
import Input from '../../components/Inputs/Input';

import { validateEmail } from '../../utils/helper';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import { UserContext } from '../../context/accountContext';

export default function Login() {
  const [pending, setPending] = useState(null);
  const [reset, setReset] = useState(false);
  const [changed, setChanged] = useState(false);

  const navigate = useNavigate();
  const { updateUser } = useContext(UserContext);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [serverStatus, setServerStatus] = useState('checking');

useEffect(() => {
    let active = true;

    wakeServer().then((ready) => {
        if (active) {
            setServerStatus(ready ? 'ready' : 'failed');
        }
    });

    return () => {
        active = false;
    };
}, []);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function submit(event) {
    event.preventDefault();
    const replaceCode = event.nativeEvent.submitter?.value === 'replace';
    if (busy) return;
    
    if (!validateEmail(email.trim())) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');

    setError('');
    setBusy(true);
    try {
      
      // const { data } = await axiosInstance.post(API_PATHS.AUTH.LOGIN, {
        
      //   email: email.trim(), replaceCode,
      //   password
      // });


      if (serverStatus !== 'ready') {
    setServerStatus('checking');

    const ready = await wakeServer();

    if (!ready) {
        setServerStatus('failed');
        setError('Server is unavailable. Please try again.');
        return;
    }

    setServerStatus('ready');
}
      const { data } = await axiosInstance.post(
    API_PATHS.AUTH.LOGIN,
    {
        email: email.trim(),
        replaceCode,
        password
    },
    {
        timeout: 90000
    }
);

      if (!data?.token) {
        setError('The server did not return a session. Please sign in again.');
        return;
      }
      if (data.recoveryCode) {
        setPassword('');
        setPending(data);
        return;
      }
      if (replaceCode) {
        setError('The server returned no recovery code. Restart the updated backend and check the API address.');
        return;
      }
      finish(data);
    } catch (err) {
      const message = err.response?.data?.message;
      if (typeof message === 'string' && message.trim()) setError(message);
      else if (err.request && !err.response) setError('Cannot reach FinTrack. Check your connection and try again.');
      else setError('Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (reset) return <ResetForm email={email} onBack={success => {
    setReset(false);
    setChanged(success);
    setError('');
    setPassword('');

  }} />;
  function finish(session) {
    localStorage.setItem('token', session.token);
    updateUser(session.user);
    navigate('/home', { replace: true });
  }

  if (pending) return <SaveCode code={pending.recoveryCode} onContinue={() => finish(pending)} />;

  return (
    <AuthLayout>
      <h1 className="theme-text text-3xl font-semibold tracking-tight">Welcome back</h1>
      <p className="theme-muted mt-2 mb-5 text-sm">Sign in to view your FinTrack dashboard.</p>

      {serverStatus === 'checking' && (
    <div
        role="status"
        className="mb-4 flex items-center gap-3 rounded-xl
        border border-violet-200 bg-violet-50 p-3
        text-sm text-violet-700"
    >
        <div
            className="h-5 w-5 shrink-0 animate-spin
            rounded-full border-2 border-violet-600
            border-t-transparent"
        />

        <span>
            Starting FinTrack server. This may take
            up to a minute. Please wait...
        </span>
    </div>
)}

{serverStatus === 'failed' && !error && (
    <p role="alert" className="mb-4 text-sm text-red-500">
        Server is taking longer than expected.
        Click Sign in to retry.
    </p>
)}

      {changed && <p role="status" className="mb-4 text-sm">Password changed. Sign in to get a fresh recovery code.</p>}
      <form onSubmit={submit} noValidate aria-busy={busy} onChange={() => setError('')}>
        <fieldset disabled={busy} className="min-w-0 [&_.input-box]:mb-4">
          
          <Input label="Email address" name="email" type="email" autoComplete="username" required
            placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          <Input label="Password" name="password" type="password" autoComplete="current-password" required
            placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} />
          <button type="button" className="mb-3 text-sm font-semibold underline" onClick={() => setReset(true)}>Forgot password?</button>
        </fieldset>
        {error && <p role="alert" className="theme-text mb-4 rounded-lg border-l-4 border-red-500 bg-red-500/10 p-3 text-sm">{error}</p>}
        <button type="submit" disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white shadow-sm hover:bg-violet-800 disabled:cursor-wait disabled:opacity-70">
          {busy && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <Link to="/demo" className="theme-text mt-3 block rounded-xl border border-violet-500 py-3 text-center font-semibold hover:bg-violet-500/10">Try Demo <span className="theme-muted text-xs font-normal">· No signup required</span></Link>
        <button type="submit" value="replace" disabled={busy}
          className="theme-card theme-text mt-3 w-full rounded-xl border px-3 py-3 text-sm font-semibold">
          Sign in and generate a new recovery code
        </button>
        <p className="theme-muted mt-2 text-center text-xs">This replaces any previous recovery code.</p>
      </form>
      <p className="theme-muted mt-5 text-center text-sm">
        New to FinTrack?{' '}
        <Link to="/signup" className="theme-text font-semibold underline decoration-violet-500 underline-offset-4">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
