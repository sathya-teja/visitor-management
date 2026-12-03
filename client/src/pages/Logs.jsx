import {useEffect,useState} from 'react';
import api,{messageOf} from '../services/api';
import {Alert,SkeletonRows} from '../layouts/ui';

const short=v=>v?new Date(v).toLocaleString([],{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'—';

const tone=a=>{
  if(/APPROVED|ACTIVATED/.test(a))return 'bg-emerald-50 text-emerald-700';
  if(/REJECTED|DEACTIVATED/.test(a))return 'bg-rose-50 text-rose-700';
  if(/REGISTERED/.test(a))return 'bg-blue-50 text-blue-700';
  if(/CHECKED_OUT/.test(a))return 'bg-sky-50 text-sky-700';
  if(/EXPORTED/.test(a))return 'bg-violet-50 text-violet-700';
  return 'bg-slate-100 text-slate-700';
};

const show=v=>v&&typeof v==='object'
  ?(Object.entries(v).filter(([,x])=>x).map(([a,b])=>`${a}=${b}`).join(', ')||'none')
  :String(v);

function Chip({action}){return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${tone(action)}`}>{action.replace(/_/g,' ')}</span>;}

function Meta({data}){
  const e=Object.entries(data||{}).filter(([,v])=>v!==undefined&&v!==null&&v!=='');
  if(!e.length)return <span className="text-slate-400">—</span>;
  return <div className="flex flex-wrap gap-1.5">{e.map(([k,v])=><span key={k} className="inline-flex gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600 break-all"><b className="font-semibold">{k}:</b>{show(v)}</span>)}</div>;
}

export default function Logs(){
  const [logs,setLogs]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  const load=()=>{setLoading(true);setError('');return api.get('/admin/logs').then(r=>setLogs(r.data.logs)).catch(e=>setError(messageOf(e))).finally(()=>setLoading(false));};
  useEffect(()=>{load();},[]);

  return <>
    <h1 className="text-2xl font-bold">Audit logs</h1>
    <p className="muted text-sm mt-1 mb-5 sm:mb-6">Recorded administrative and visitor workflow events.</p>
    {error&&<Alert className="mb-4" onRetry={load}>{error}</Alert>}

    <p className="text-xs muted mb-2">
      {loading?'Loading…':`Showing the latest ${logs.length} event${logs.length===1?'':'s'}`}
      <span className="sm:hidden"> · swipe the table sideways to see all columns</span>
    </p>

    <div className="panel table-wrap">
      <table className="min-w-[820px]">
        <thead><tr><th>Time</th><th>Action</th><th>Actor</th><th>Visitor</th><th>Details</th></tr></thead>
        <tbody>
          {loading&&<SkeletonRows cols={5}/>}
          {!loading&&logs.map(l=><tr key={l.id}>
            <td>{short(l.created_at)}</td>
            <td><Chip action={l.action}/></td>
            <td>{l.admin_users?.name||'Visitor / system'}</td>
            <td>{l.visits?.full_name||'—'}</td>
            <td className="!whitespace-normal min-w-[240px]"><Meta data={l.metadata}/></td>
          </tr>)}
          {!loading&&!error&&!logs.length&&<tr><td colSpan="5" className="text-center muted py-10">No audit events recorded yet.</td></tr>}
        </tbody>
      </table>
    </div>
  </>;
}