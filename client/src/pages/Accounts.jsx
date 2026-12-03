import {useEffect,useState} from 'react';
import {Loader2} from 'lucide-react';
import api,{messageOf} from '../services/api';
import {FieldError} from '../layouts/ui';
import {adminRules,validateAdmin,squash} from '../utils/validation';

const BLANK={name:'',email:'',password:''};
const bad=e=>e?'!border-red-400':'';

export default function Accounts(){
  const [admins,setAdmins]=useState([]),[form,setForm]=useState(BLANK),[errors,setErrors]=useState({}),[error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false),[toggling,setToggling]=useState('');
  const load=()=>api.get('/admin/accounts').then(r=>setAdmins(r.data.admins)).catch(e=>setError(messageOf(e)));
  useEffect(()=>{load();},[]);

  const change=e=>{
    const {name,value}=e.target;
    setForm(f=>({...f,[name]:value}));setSuccess('');
    if(errors[name])setErrors(x=>({...x,[name]:adminRules[name](value)}));
  };
  const blur=e=>{const {name,value}=e.target;setErrors(x=>({...x,[name]:adminRules[name](value)}));};

  const submit=async e=>{
    e.preventDefault();setError('');setSuccess('');
    const found=validateAdmin(form);setErrors(found);
    const first=Object.keys(found)[0];
    if(first){document.getElementById(`admin-${first}`)?.focus();return;}
    setBusy(true);
    try{
      await api.post('/admin/accounts',{name:squash(form.name),email:form.email.trim().toLowerCase(),password:form.password});
      setForm(BLANK);setErrors({});setSuccess('Admin account created. Share credentials securely.');load();
    }catch(err){
      const fe=err.response?.data?.errors;
      if(fe&&typeof fe==='object')setErrors(fe);
      setError(messageOf(err));
    }finally{setBusy(false);}
  };

  const toggle=async a=>{
    setToggling(a.id);setError('');
    try{await api.patch(`/admin/accounts/${a.id}/status`,{isActive:!a.is_active});await load();}
    catch(e){setError(messageOf(e));}
    finally{setToggling('');}
  };

  const input=(name,label,props)=><div>
    <label htmlFor={`admin-${name}`} className="block text-sm font-medium text-slate-700">{label}</label>
    <input id={`admin-${name}`} name={name} required value={form[name]} onChange={change} onBlur={blur}
      aria-invalid={!!errors[name]} aria-describedby={errors[name]?`admin-${name}-err`:undefined}
      className={`field mt-1.5 ${bad(errors[name])}`} {...props}/>
    <FieldError id={`admin-${name}-err`}>{errors[name]}</FieldError>
  </div>;

  return <>
    <h1 className="text-2xl font-bold">Admin accounts</h1>
    <p className="muted text-sm mt-1 mb-6">Create and manage administrator access.</p>

    <form onSubmit={submit} noValidate className="panel p-4 sm:p-5 mb-6">
      <h2 className="font-semibold mb-4">Create admin account</h2>
      <div className="grid md:grid-cols-3 gap-3">
        {input('name','Full name',{type:'text',maxLength:100,autoComplete:'off'})}
        {input('email','Email',{type:'email',maxLength:255,autoComplete:'off'})}
        {input('password','Temporary password',{type:'password',maxLength:128,autoComplete:'new-password'})}
      </div>
      <p className="text-xs muted mt-3">Password: at least 12 characters with an uppercase letter, a lowercase letter and a number.</p>
      <button disabled={busy} className="btn btn-primary mt-4 w-full sm:w-auto">{busy?<><Loader2 size={16} className="animate-spin"/> Creating…</>:'Create admin'}</button>
      {error&&<p role="alert" className="text-sm text-red-600 mt-3">{error}</p>}
      {success&&<p role="status" className="text-sm text-emerald-700 mt-3">{success}</p>}
    </form>

    <div className="panel table-wrap"><table className="responsive-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th></th></tr></thead><tbody>
      {admins.map(a=><tr key={a.id}><td data-label="Name" className="font-medium">{a.name}</td><td data-label="Email">{a.email}</td><td data-label="Role">{a.role}</td><td data-label="Status">{a.is_active?'Active':'Inactive'}</td><td data-label="Actions">{a.role==='ADMIN'&&<button disabled={toggling===a.id} onClick={()=>toggle(a)} className="btn btn-secondary !py-1.5">{a.is_active?'Deactivate':'Activate'}</button>}</td></tr>)}
    </tbody></table></div>
  </>;
}