import thumbnail from '../../utils/thumbnail';
import { SaveCode } from './Recovery';
import { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layouts/AuthLayout';
import Input from '../../components/Inputs/Input';
import ProfilePhotoSelector from '../../components/Inputs/ProfilePhotoSelector';
import { validateEmail } from '../../utils/helper';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import { UserContext } from '../../context/accountContext';

export default function SignUp() {
  const [pending, setPending] = useState(null);
  const navigate = useNavigate();
  const { updateUser } = useContext(UserContext);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!fullName.trim()) return setError('Enter your full name.');
    if (!validateEmail(email.trim())) return setError('Enter a valid email address.');
    if (password.length < 8) return setError('Use at least 8 characters for your password.');

    setError('');
    setBusy(true);
    try {
      let profileImageUrl = '';
      if (photo) {
        try {profileImageUrl = await thumbnail(photo);}
        catch {setError('Choose a JPG, PNG or WebP photo under 5 MB.');return;}
      }
      const { data } = await axiosInstance.post(API_PATHS.AUTH.REGISTER, {
        fullName: fullName.trim(), profileImageUrl,
        email: email.trim(),
        password
      });

      if (!data?.token) {
        setError('The server did not return a session. Please sign in again.');
        return;
      }
      if (data.recoveryCode) {
        setPassword('');
        setPending(data);
        return;
      }
      setError('Account created without a recovery code. Sign in and request a new code.');
    } catch (err) {
      const message = err.response?.data?.message;
      if (typeof message === 'string' && message.trim()) setError(message);
      else if (err.request && !err.response) setError('Cannot reach FinTrack. Check your connection and try again.');
      else setError('Could not complete signup. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function finish(session) {
    localStorage.setItem('token', session.token);
    updateUser(session.user);
    navigate('/home', { replace: true });
  }

  if (pending) return <SaveCode code={pending.recoveryCode} onContinue={() => finish(pending)} />;

  return (
    <AuthLayout>
      <h1 className="theme-text text-3xl font-semibold tracking-tight">Create your account</h1>
      <p className="theme-muted mt-2 mb-5 text-sm">Add your details below. A profile photo is optional.</p>
      <form onSubmit={submit} noValidate aria-busy={busy} onChange={() => setError('')}>
        <fieldset disabled={busy} className="min-w-0 [&_.input-box]:mb-4">
          <ProfilePhotoSelector image={photo} setImage={setPhoto} />
          <Input label="Full name" name="fullName" autoComplete="name" required
            placeholder="Your full name" value={fullName} onChange={e => setFullName(e.target.value)} />
          <Input label="Email address" name="email" type="email" autoComplete="email" required
            placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} />
          <Input label="Password" name="password" type="password" autoComplete="new-password" required
            placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} />
        </fieldset>
        {error && <p role="alert" className="theme-text mb-4 rounded-lg border-l-4 border-red-500 bg-red-500/10 p-3 text-sm">{error}</p>}
        <button type="submit" disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white shadow-sm hover:bg-violet-800 disabled:cursor-wait disabled:opacity-70">
          {busy && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="theme-muted mt-5 text-center text-sm">
        Already have an account?{' '}
        <Link to="/login" className="theme-text font-semibold underline decoration-violet-500 underline-offset-4">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
