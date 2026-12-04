import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {AlertCircle,ArrowRight,Bell,ClipboardCheck,Eye,EyeOff,FileSpreadsheet,Loader2,Lock,Mail} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import {messageOf} from '../services/api';
import {FieldError} from '../layouts/ui';
import {validateLogin} from '../utils/validation';
import Brand from '../components/Brand';

const FEATURES=[
  [ClipboardCheck,'Review and approve visitor requests in one place'],
  [Bell,'Get alerted the moment a new visitor registers'],
  [FileSpreadsheet,'Export visitor history to Excel or CSV']
];

export default function Login(){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[show,setShow]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [expired]=useState(()=>{try{return sessionStorage.getItem('vms_expired')==='1';}catch{return false;}});
  const {login}=useAuth(),nav=useNavigate();
  const [fe,setFe]=useState({});

  const submit=async e=>{
    e.preventDefault();setError('');
    const found=validateLogin({email,password});setFe(found);
    const first=Object.keys(found)[0];
    if(first){document.getElementById(`login-${first}`)?.focus();return;}
    setBusy(true);
    try{await login({email:email.trim().toLowerCase(),password});nav('/admin');}
    catch(err){const f=err.response?.data?.errors;if(f&&typeof f==='object')setFe(f);setError(messageOf(err));}
    finally{setBusy(false);}
  };

  return <div className="min-h-screen grid lg:grid-cols-2">
    <aside className="hidden lg:flex flex-col justify-between dark-grid text-white p-12 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{backgroundImage:'linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px)',backgroundSize:'48px 48px',maskImage:'radial-gradient(ellipse at 70% 20%,#000,transparent 75%)',WebkitMaskImage:'radial-gradient(ellipse at 70% 20%,#000,transparent 75%)'}}/>
      <div className="relative"><Brand dark size="lg"/></div>
      <div className="relative max-w-md">
        <p className="eyebrow !text-blue-300">Visitor management</p>
        <h2 className="text-5xl font-extrabold leading-[1.05] mt-4">Every visit, recorded and <span className="gradient-text">approved.</span></h2>
        <p className="text-slate-300 mt-5 text-lg">A simple, secure portal for managing visitors at your organization.</p>
        <ul className="mt-9 space-y-3.5">
          {FEATURES.map(([Icon,text])=><li key={text} className="flex items-center gap-3.5 text-slate-200 rounded-2xl border border-white/10 bg-white/5 backdrop-blur px-4 py-3">
            <span className="p-2 rounded-xl bg-white/10 text-blue-300 shrink-0"><Icon size={18}/></span>{text}
          </li>)}
        </ul>
      </div>
      <p className="relative text-xs text-slate-400">Authorized personnel only. Activity is recorded in the audit log.</p>
    </aside>

    <main className="relative flex items-center justify-center p-4 sm:p-8 auth-bg">
      <div className="w-full max-w-md">
        <div className="lg:hidden mb-6 flex justify-center"><Brand/></div>

        <form onSubmit={submit} noValidate className="panel p-6 sm:p-8">
          <p className="eyebrow">Staff sign in</p>
          <h1 className="text-3xl font-extrabold mt-2">Welcome back</h1>
          <p className="muted text-sm mt-1.5 mb-6">Sign in to the visitor management dashboard.</p>

          {expired&&!error&&<div role="status" className="alert alert-warning mb-4"><AlertCircle size={18} className="shrink-0 mt-0.5"/><div>Your session expired. Please sign in again.</div></div>}

          <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700">Email</label>
          <div className="relative mt-1.5">
            <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
            <input id="login-email" required type="email" autoComplete="username" maxLength={255} value={email}
              onChange={e=>{setEmail(e.target.value);setFe(x=>({...x,email:''}));}}
              aria-invalid={!!fe.email} aria-describedby={fe.email?'login-email-err':undefined}
              className={`field block ${fe.email?'!border-red-400':''}`} style={{paddingLeft:40}}/>
          </div>
          <FieldError id="login-email-err">{fe.email}</FieldError>

          <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mt-4">Password</label>
          <div className="relative mt-1.5">
            <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"/>
            <input id="login-password" required type={show?'text':'password'} autoComplete="current-password" maxLength={200} value={password}
              onChange={e=>{setPassword(e.target.value);setFe(x=>({...x,password:''}));}}
              aria-invalid={!!fe.password} aria-describedby={fe.password?'login-password-err':undefined}
              className={`field block ${fe.password?'!border-red-400':''}`} style={{paddingLeft:40,paddingRight:46}}/>
            <button type="button" onClick={()=>setShow(s=>!s)} aria-label={show?'Hide password':'Show password'} aria-pressed={show} className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100">
              {show?<EyeOff size={18}/>:<Eye size={18}/>}
            </button>
          </div>
          <FieldError id="login-password-err">{fe.password}</FieldError>

          {error&&<div role="alert" className="alert alert-error mt-4"><AlertCircle size={18} className="shrink-0 mt-0.5"/><div>{error}</div></div>}

          <button disabled={busy} className="btn btn-primary w-full !py-3.5 mt-6 text-base">
            {busy?<><Loader2 size={18} className="animate-spin"/> Signing in…</>:<>Sign in <ArrowRight size={18}/></>}
          </button>
          <p className="text-xs muted mt-5 text-center">Admin accounts are provisioned by the Super Admin. Public registration is disabled.</p>
        </form>

        <p className="text-center text-sm muted mt-6">Visiting someone? <Link to="/register" className="text-blue-700 font-semibold underline">Register as a visitor</Link></p>
      </div>
    </main>
  </div>;
}