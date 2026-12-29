import { useContext, useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { UserContext } from './context/accountContext';
import { wakeServer } from './utils/wakeServer';
import api from './utils/axiosInstance';
import { API_PATHS } from './utils/apiPaths';

export default function SessionGate() {
  const { user, updateUser } = useContext(UserContext);
  const token = localStorage.getItem('token');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!token || user || failed) return;
    let active = true;
    async function restore() {
      if (!await wakeServer()) throw new Error('Unavailable');
      if (!active || token !== localStorage.getItem('token')) return;
      const { data } = await api.get(API_PATHS.AUTH.GET_USER_INFO, {timeout: 20000});
      if (!data?._id) throw new Error('Invalid profile');
      if (active && token === localStorage.getItem('token')) updateUser(data);
    }
    restore().catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [token, user, updateUser, failed]);

  if (!token) return <Navigate to="/login" replace />;
  if (user) return <Outlet />;
  return <main className="theme-text mx-auto max-w-md px-6 py-24 text-center">
    <h1 className="text-2xl font-semibold">FinTrack</h1>
    <p role="status" className="my-5">{failed
      ? 'Could not reach your dashboard. Check your connection and retry.'
      : 'Connecting to your dashboard. This may take up to two minutes.'}</p>
    {failed && <button className="rounded-xl bg-violet-700 px-6 py-3 text-white"
      onClick={() => setFailed(false)}>Retry</button>}
    <a href="/login" className="ml-4 underline">Go to sign in</a>
  </main>;
}
