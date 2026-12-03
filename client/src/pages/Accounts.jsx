import {useEffect,useState} from 'react';
import api,{messageOf} from '../services/api';

export default function Accounts(){
  const [admins,setAdmins]=useState([]),[form,setForm]=useState({name:'',email:'',password:''}),[error,setError]=useState(''),[success,setSuccess]=useState('');
  const load=()=>api.get('/admin/accounts').then(r=>setAdmins(r.data.admins)).catch(e=>setError(messageOf(e)));
  useEffect(()=>{load();},[]);
  const submit=async e=>{e.preventDefault();setError('');setSuccess('');try{await api.post('/admin/accounts',{...form,role:'ADMIN'});setForm({name:'',email:'',password:''});setSuccess('Admin account created. Share credentials securely.');load();}catch(err){setError(messageOf(err));}};
  const toggle=async a=>{try{await api.patch(`/admin/accounts/${a.id}/status`,{isActive:!a.is_active});load();}catch(e){setError(messageOf(e));}};

  return <>
    <h1 className="text-2xl font-bold">Admin accounts</h1>
    <p className="muted text-sm mt-1 mb-6">Create and manage administrator access.</p>

    <form onSubmit={submit} className="panel p-4 sm:p-5 mb-6">
      <h2 className="font-semibold mb-4">Create admin account</h2>
      <div className="grid md:grid-cols-3 gap-3">
        <input required className="field" placeholder="Full name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/>
        <input required type="email" className="field" placeholder="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
        <input required minLength="12" type="password" className="field" placeholder="Temporary password (12+ chars)" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/>
      </div>
      <button className="btn btn-primary mt-4 w-full sm:w-auto">Create admin</button>
      {error&&<p className="text-sm text-red-600 mt-3">{error}</p>}
      {success&&<p className="text-sm text-emerald-700 mt-3">{success}</p>}
    </form>

    <div className="panel table-wrap"><table className="responsive-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
      {admins.map(a=><tr key={a.id}><td data-label="Name" className="font-medium">{a.name}</td><td data-label="Email">{a.email}</td><td data-label="Role">{a.role}</td><td data-label="Status">{a.is_active?'Active':'Inactive'}</td><td data-label="Actions">{a.role==='ADMIN'&&<button onClick={()=>toggle(a)} className="btn btn-secondary !py-1.5">{a.is_active?'Deactivate':'Activate'}</button>}</td></tr>)}
    </tbody></table></div>
  </>;
}