import { confirmAction } from '../../components/ConfirmAction';
import thumbnail from '../../utils/thumbnail';
import { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import Input from '../../components/Inputs/Input';
import { UserContext } from '../../context/accountContext';
import { useUserAuth } from '../../hooks/useUserAuth';
import api from '../../utils/axiosInstance';

const url='/api/v1/auth/profile';
const button='rounded-xl bg-violet-700 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50';

function Account({user}){
  const {updateUser,clearUser}=useContext(UserContext);
  const navigate=useNavigate();
  const [name,setName]=useState(user.fullName||'');
  const [photo,setPhoto]=useState(undefined);
  const [info,setInfo]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState('');
  const preview=photo===undefined?user.profileImageUrl:photo;
  const initials=name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()||'U';

  async function choose(event){
    const file=event.target.files[0];
    event.target.value='';
    if(!file)return;
    setBusy('photo'); setInfo('');
    try{setPhoto(await thumbnail(file));}
    catch(err){setInfo(err.message||'Could not open this photo.');}
    finally{setBusy('');}
  }

  async function save(event) {
  event.preventDefault();

  if (busy) return;

  setBusy('save');
  setInfo('');

  try {
    const { data } = await api.patch(url, {
      fullName: name.trim(),
      profileImageUrl: photo
    });

    updateUser(data.user);
    setName(data.user.fullName);
    setPhoto(undefined);

    navigate('/dashboard', { replace: true });

  } catch (err) {
    setInfo(
      err.response?.data?.message || 'Could not save profile.'
    );
  } finally {
    setBusy('');
  }
}
  async function change(event){
    event.preventDefault();
    if(busy)return;
    const values=new FormData(event.currentTarget);
    const currentPassword=values.get('current'),newPassword=values.get('next');
    if(newPassword!==values.get('confirm'))return setError('New passwords do not match.');
    if(!(await confirmAction('password', 'This signs you out on all devices and invalidates your old recovery code.')))return;
    setBusy('password');setError('');
    try{
      const {data}=await api.post(url+'/password',{currentPassword,newPassword});
      if(!data.ok)throw Error();
      localStorage.removeItem('token');
      clearUser();
      navigate('/login',{replace:true});
    }catch(err){setError(err.response?.data?.message||'Could not confirm the change. Try signing in again.');}
    finally{setBusy('');}
  }

  return <div className="theme-text my-6">
    <h1 className="mb-5 text-2xl font-bold">My profile</h1>
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <form onSubmit={save} className="card min-w-0 p-5">
        <fieldset disabled={!!busy} className="min-w-0">
          <h2 className="mb-4 text-lg font-semibold">Personal details</h2>
          <div className="mb-5 flex flex-wrap items-center gap-4">
            {preview?<img src={preview} alt="Profile preview" className="size-24 rounded-full object-cover"/>:
              <div className="grid size-24 place-items-center rounded-full bg-violet-700 text-2xl font-bold text-white">{initials}</div>}
            <div className="min-w-0">
              <label className="cursor-pointer underline">Choose photo
                <input className="mt-2 block max-w-full text-xs" type="file" accept="image/jpeg,image/png,image/webp" onChange={choose}/>
              </label>
              <p className="theme-muted mb-2 text-xs">JPG, PNG or WebP · 5 MB max · square crop</p>
              {preview&&<button type="button" className="card-btn" onClick={()=>{setPhoto(null);setInfo('Save to remove this photo.');}}>Remove photo</button>}
            </div>
          </div>
          <Input type="text" label="Full name" value={name} autoComplete="name" maxLength={100} required onChange={e=>{setName(e.target.value);setInfo('');}}/>
          <Input label="Email (read-only)" type="email" value={user.email||''} readOnly/>
          <p role="status" className="mb-3 text-sm">{info}</p>
          <button type="submit" className={button}>{busy==='save'?'Saving…':'Save profile'}</button>
        </fieldset>
      </form>
      <form onSubmit={change} className="card min-w-0 p-5">
        <fieldset disabled={!!busy} className="min-w-0">
          <h2 className="mb-4 text-lg font-semibold">Change password</h2>
          <Input type="password" name="current" label="Current password" required autoComplete="current-password"/>
          <Input type="password" name="next" label="New password" minLength={8} required autoComplete="new-password" placeholder="At least 8 characters"/>
          <Input type="password" name="confirm" label="Confirm new password" required autoComplete="new-password"/>
          <p className="theme-muted mb-4 text-sm">Changing your password signs you out everywhere. Save the new recovery code at your next login.</p>
          {error&&<p role="alert" className="mb-3 border-l-4 border-red-500 pl-2">{error}</p>}
          <button type="submit" className={button}>{busy==='password'?'Updating…':'Change password'}</button>
        </fieldset>
      </form>
    </div>
  </div>;
}


export default function Profile(){
  useUserAuth();
  const {user}=useContext(UserContext);
  return <DashboardLayout activeMenu="Profile">{user?<Account key={user._id} user={user}/>:<p role="status">Loading profile…</p>}</DashboardLayout>;
}
