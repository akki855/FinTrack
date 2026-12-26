import { useState } from 'react';
import AuthLayout from '../../components/layouts/AuthLayout';
import Input from '../../components/Inputs/Input';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';

export function SaveCode({ code, onContinue }) {
  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold">Save your recovery code</h1>
      <p className="theme-muted my-4 text-sm">This code can reset your password once. Save it in a password manager now. Anyone with your email and this code can change your password.</p>
      <div className="theme-card border rounded-xl p-4 font-mono select-all break-all text-center">{code}</div>
      <p className="theme-muted my-4 text-sm">It won’t be shown again. If you lose it, request a replacement when signing in with your password.</p>
      <button type="button" className="btn-primary" onClick={onContinue}>I saved it — continue</button>
    </AuthLayout>
  );
}

export function ResetForm({ email, onBack }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function reset(event) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const password = fields.get('password');
    if (password !== fields.get('confirm')) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      await axiosInstance.post(API_PATHS.AUTH.LOGIN.replace(/login$/, 'reset-password'), {
        email: fields.get('email').trim(), code: fields.get('code').trim(), password
      });
      localStorage.removeItem('token');
      onBack(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not reset password. Check your connection.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="text-2xl font-semibold">Reset password</h1>
      <p className="theme-muted my-4 text-sm">Enter the recovery code you saved earlier. No email will be sent. Resetting signs you out on all devices.</p>
      <form onSubmit={reset}>
        <Input label="Account email" type="email" defaultValue={email} name="email" autoComplete="username" required />
        <Input label="Recovery code" name="code" autoComplete="off" spellCheck={false} required maxLength={80} />
        <Input label="New password (8+ characters)" type="password" name="password" autoComplete="new-password" minLength={8} required />
        <Input label="Confirm password" type="password" name="confirm" autoComplete="new-password" required />
        {error && <p role="alert" className="mb-3 border-l-4 border-red-500 pl-3 text-sm">{error}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</button>
        <button type="button" disabled={busy} className="w-full text-sm underline" onClick={() => onBack(false)}>Back to sign in</button>
      </form>
    </AuthLayout>
  );
}
