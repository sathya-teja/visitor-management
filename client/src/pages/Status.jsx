import {useCallback,useEffect,useState} from 'react';
import {useParams,Link,useLocation} from 'react-router-dom';
import {CheckCircle2,Clock3,ShieldCheck,LogOut} from 'lucide-react';
import api,{messageOf} from '../services/api';
import StatusBadge from '../components/StatusBadge';

const POLL_MS=8000;

export default function Status(){
  const {token}=useParams(),loc=useLocation();
  const [visit,setVisit]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[stopped,setStopped]=useState(false);

  const load=useCallback(async(silent=false)=>{
    try{const r=await api.get(`/public/visits/status/${token}`);setVisit(r.data.visit);setError('');}
    catch(e){if(e.response?.status===404){setStopped(true);setError(messageOf(e));}else if(!silent)setError(messageOf(e));}
  },[token]);

  useEffect(()=>{load();},[load]);

  useEffect(()=>{
    if(visit?.status!=='PENDING'||stopped)return;
    const tick=()=>{if(!document.hidden)load(true);};
    const id=setInterval(tick,POLL_MS);
    document.addEventListener('visibilitychange',tick);
    return()=>{clearInterval(id);document.removeEventListener('visibilitychange',tick);};
  },[visit?.status,stopped,load]);

  const checkout=async()=>{setBusy(true);setError('');try{await api.post(`/public/visits/checkout/${token}`);await load();}catch(e){setError(messageOf(e));}finally{setBusy(false);}};

  return <div className="min-h-screen flex items-center justify-center p-4">
    <div className="panel max-w-lg w-full p-5 sm:p-7 text-center">
      <div className="inline-flex p-3 bg-blue-50 text-blue-700 rounded-2xl"><ShieldCheck size={30}/></div>
      <h1 className="text-2xl font-bold mt-4">Visit request status</h1>
      {loc.state?.newVisit&&<p className="text-sm text-emerald-700 mt-2">Your request has been submitted successfully.</p>}
      {error&&<p className="text-sm text-red-600 mt-4">{error}</p>}

      {visit&&<>
        <p className="text-slate-600 mt-3">Hello, {visit.full_name}</p>
        <div className="my-6"><StatusBadge status={visit.status}/></div>
        <p className="text-sm muted">Registered {new Date(visit.created_at).toLocaleString()}</p>
        {visit.decision_at&&<p className="text-sm muted mt-2">Decision recorded {new Date(visit.decision_at).toLocaleString()}</p>}

        {visit.status==='PENDING'&&<div className="mt-6 bg-amber-50 rounded-xl p-4 text-sm text-amber-800 text-left">
          <div className="flex gap-2"><Clock3 className="shrink-0"/>Your request is awaiting review by an administrator.</div>
          <p className="mt-2 text-xs text-amber-700 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"/>This page updates automatically. No need to refresh.</p>
        </div>}
        {visit.status==='APPROVED'&&<div className="mt-6 bg-emerald-50 rounded-xl p-4 text-sm text-emerald-800 flex gap-2 text-left"><CheckCircle2 className="shrink-0"/>Your visit has been approved. Please follow the host’s instructions.</div>}
        {visit.status==='REJECTED'&&<div className="mt-6 bg-rose-50 rounded-xl p-4 text-sm text-rose-800">Your visit request was not approved.</div>}
        {visit.status==='APPROVED'&&<button onClick={checkout} disabled={busy} className="btn btn-primary w-full mt-6"><LogOut size={16}/>{busy?'Recording checkout…':'Check out'}</button>}
        {visit.status==='CHECKED_OUT'&&<p className="mt-6 text-sm text-sky-700">Checkout recorded {visit.checkout_at?new Date(visit.checkout_at).toLocaleString():''}.</p>}
      </>}

      {!visit&&!error&&<p className="muted text-sm mt-5">Loading your request…</p>}
      <div className="mt-7"><Link to="/register" className="text-sm text-blue-700 underline">Visitor registration</Link></div>
    </div>
  </div>;
}