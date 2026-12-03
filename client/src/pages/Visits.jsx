import {useEffect,useRef,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {Search,Check,X,Eye,Download,FileSpreadsheet,RotateCcw,SlidersHorizontal,ChevronRight} from 'lucide-react';
import api,{messageOf} from '../services/api';
import StatusBadge from '../components/StatusBadge';
import {useNotifications} from '../context/NotificationContext';
import {SkeletonCards,SkeletonRows} from '../layouts/ui';

const STATUSES=['PENDING','APPROVED','REJECTED','CHECKED_OUT'];
const BLANK={status:'',search:'',host:'',from:'',to:''};
const ACCENT={PENDING:'border-l-amber-400',APPROVED:'border-l-emerald-500',REJECTED:'border-l-rose-500',CHECKED_OUT:'border-l-sky-500'};
const iso=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const short=v=>v?new Date(v).toLocaleString([],{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'—';

export default function Visits(){
  const [params,setParams]=useSearchParams(),[visits,setVisits]=useState([]),[loading,setLoading]=useState(true),[f,setF]=useState(()=>{const s=params.get('status');return {...BLANK,status:STATUSES.includes(s)?s:''};}),[selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[exporting,setExporting]=useState(''),[error,setError]=useState(''),[showFilters,setShowFilters]=useState(false);
const {refresh,newArrivals,pendingCount}=useNotifications(),seq=useRef(0);
  // A ?status= link (from the Overview cards) only seeds the filter; drop it from the URL afterwards.
  useEffect(()=>{if(params.has('status')){const p=new URLSearchParams(params);p.delete('status');setParams(p,{replace:true});}},[]);  const set=(k,v)=>setF(s=>({...s,[k]:v}));
  const activeCount=Object.values(f).filter(Boolean).length;
  const extraCount=[f.host,f.status,f.from,f.to].filter(Boolean).length;

  const query=()=>({
    status:f.status||undefined,
    search:f.search.trim()||undefined,
    host:f.host.trim()||undefined,
    from:f.from?new Date(f.from+'T00:00:00').toISOString():undefined,
    to:f.to?new Date(f.to+'T23:59:59.999').toISOString():undefined
  });

const load=(silent=false)=>{const n=++seq.current;return api.get('/admin/visits',{params:query()}).then(r=>{if(n===seq.current){setVisits(r.data.visits);setError('');}}).catch(e=>{if(!silent&&n===seq.current)setError(messageOf(e));}).finally(()=>{if(n===seq.current)setLoading(false);});};
  useEffect(()=>{const t=setTimeout(load,300);return()=>clearTimeout(t);},[f]);
const loadRef=useRef(load);loadRef.current=load;
useEffect(()=>{
  const tick=()=>{if(!document.hidden)loadRef.current(true);};
  const id=setInterval(tick,15000);
  document.addEventListener('visibilitychange',tick);
  return()=>{clearInterval(id);document.removeEventListener('visibilitychange',tick);};
},[]);
const firstRun=useRef(true);
useEffect(()=>{if(firstRun.current){firstRun.current=false;return;}loadRef.current(true);},[newArrivals,pendingCount]);
  useEffect(()=>{const id=params.get('open');if(!id||!visits.length)return;const v=visits.find(x=>String(x.id)===id);if(v)setSelected(v);const p=new URLSearchParams(params);p.delete('open');setParams(p,{replace:true});},[visits,params]);

  useEffect(()=>{if(!selected)return;const h=e=>{if(e.key==='Escape')setSelected(null);};document.addEventListener('keydown',h);return()=>document.removeEventListener('keydown',h);},[selected]);

  const preset=days=>{const t=new Date(),s=new Date();s.setDate(t.getDate()-(days-1));setF(x=>({...x,from:iso(s),to:iso(t)}));};

  const decide=async decision=>{if(!selected)return;setBusy(true);setError('');try{await api.post(`/admin/visits/${selected.id}/${decision}`);setSelected(null);await load();refresh();}catch(e){setError(messageOf(e));}finally{setBusy(false);}};

  const exportData=async format=>{
    setExporting(format);setError('');
    try{
      const r=await api.get('/admin/visits/export',{params:{...query(),format,tz:Intl.DateTimeFormat().resolvedOptions().timeZone},responseType:'blob'});
      const url=URL.createObjectURL(r.data),a=document.createElement('a');
      a.href=url;a.download=`visitors-${iso(new Date())}.${format}`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
    }catch(e){
      let m=messageOf(e);
      if(e.response?.data instanceof Blob){try{m=JSON.parse(await e.response.data.text()).message||m;}catch{/* keep default */}}
      setError(m);
    }finally{setExporting('');}
  };

  const lbl="text-[11px] font-semibold uppercase tracking-wide text-slate-400";

  return <>
    <div className="flex flex-wrap justify-between items-start gap-3 mb-5 sm:mb-6">
      <div><h1 className="text-2xl font-bold">Visitor history</h1><p className="muted text-sm mt-1">Review requests, decisions and checkout timestamps.</p></div>
      <div className="flex gap-2 w-full sm:w-auto">
        <button onClick={()=>exportData('xlsx')} disabled={!!exporting} className="btn btn-primary flex-1 sm:flex-none whitespace-nowrap"><FileSpreadsheet size={16}/>{exporting==='xlsx'?'Exporting…':<><span className="sm:hidden">Excel</span><span className="hidden sm:inline">Export Excel</span></>}</button>
        <button onClick={()=>exportData('csv')} disabled={!!exporting} className="btn btn-secondary flex-1 sm:flex-none whitespace-nowrap"><Download size={16}/>{exporting==='csv'?'Exporting…':'CSV'}</button>
      </div>
    </div>

    <div className="panel p-3 sm:p-4 mb-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-0 sm:min-w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={17}/>
          <input className="field pl-10" placeholder="Search name, organization or host" value={f.search} onChange={e=>set('search',e.target.value)}/>
        </div>
        <button type="button" onClick={()=>setShowFilters(s=>!s)} aria-expanded={showFilters} className="btn btn-secondary sm:hidden relative">
          <SlidersHorizontal size={16}/> Filters
          {extraCount>0&&<span className="min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[11px] font-bold grid place-items-center">{extraCount}</span>}
        </button>

        <div className={`${showFilters?'grid':'hidden'} grid-cols-2 gap-3 w-full sm:contents`}>
          <input className="field col-span-2 sm:col-span-1 sm:w-auto sm:min-w-44" placeholder="Filter by host" value={f.host} onChange={e=>set('host',e.target.value)}/>
          <select className="field col-span-2 sm:col-span-1 sm:w-auto sm:min-w-40" value={f.status} onChange={e=>set('status',e.target.value)}>
            <option value="">All statuses</option>{STATUSES.map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
          </select>
          <label className="text-xs sm:text-sm muted sm:flex sm:items-center sm:gap-2">From<input type="date" className="field mt-1 sm:mt-0 sm:w-auto" value={f.from} max={f.to||undefined} onChange={e=>set('from',e.target.value)}/></label>
          <label className="text-xs sm:text-sm muted sm:flex sm:items-center sm:gap-2">To<input type="date" className="field mt-1 sm:mt-0 sm:w-auto" value={f.to} min={f.from||undefined} onChange={e=>set('to',e.target.value)}/></label>
          <div className="col-span-2 sm:col-span-1 grid grid-cols-3 gap-2 sm:flex">{[['Today',1],['7 days',7],['30 days',30]].map(([l,d])=><button key={l} type="button" onClick={()=>preset(d)} className="btn btn-secondary !py-1.5 text-sm">{l}</button>)}</div>
          {activeCount>0&&<button type="button" onClick={()=>setF(BLANK)} className="btn btn-secondary !py-1.5 text-sm col-span-2 sm:col-span-1 sm:ml-auto"><RotateCcw size={14}/> Clear filters ({activeCount})</button>}
        </div>
      </div>
    </div>

    {error&&<p className="text-sm text-red-600 mb-3">{error}</p>}
    <p className="text-xs muted mb-2" aria-live="polite">{loading?'Loading records…':<>{visits.length} record{visits.length===1?'':'s'}{visits.length>=500&&' (showing the latest 500 — narrow the filters; export includes up to 10,000)'}</>}</p>

    {/* Phones: cards */}
    <ul className="sm:hidden space-y-3">
      {loading?<SkeletonCards rows={4}/>:visits.map(v=><li key={v.id} role="button" tabIndex={0} onClick={()=>setSelected(v)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(v);}}}
        className={`panel p-4 border-l-4 ${ACCENT[v.status]||'border-l-slate-300'} active:bg-slate-50 transition-colors cursor-pointer`}>
        <div className="flex items-start gap-3">
          <div className="avatar !w-10 !h-10 shrink-0">{v.full_name?.[0]?.toUpperCase()||'?'}</div>
          <div className="min-w-0 flex-1"><p className="font-semibold truncate">{v.full_name}</p><p className="text-sm muted truncate">{v.organization}</p></div>
          <StatusBadge status={v.status}/>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div className="min-w-0"><p className={lbl}>Host</p><p className="truncate">{v.host_name}</p></div>
          <div className="min-w-0"><p className={lbl}>Registered</p><p>{short(v.created_at)}</p></div>
          {v.checkout_at&&<div className="col-span-2"><p className={lbl}>Checked out</p><p>{short(v.checkout_at)}</p></div>}
        </div>
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-blue-700"><span>{v.status==='PENDING'?'Review request':'View details'}</span><ChevronRight size={16}/></div>
      </li>)}
      {!loading&&!visits.length&&<li className="panel p-10 text-center muted text-sm">No visitor records found.</li>}
    </ul>

    {/* Tablet / desktop: table */}
    <div className="hidden sm:block panel table-wrap"><table><thead><tr><th>Visitor</th><th>Organization</th><th>Host</th><th>Registered</th><th>Status</th><th>Checkout</th><th></th></tr></thead><tbody>
      {loading?<SkeletonRows cols={7} rows={6}/>:visits.map(v=><tr key={v.id}><td className="font-medium">{v.full_name}</td><td>{v.organization}</td><td>{v.host_name}</td><td>{new Date(v.created_at).toLocaleString()}</td><td><StatusBadge status={v.status}/></td><td>{v.checkout_at?new Date(v.checkout_at).toLocaleString():'—'}</td><td><button className="btn btn-secondary !p-2" onClick={()=>setSelected(v)} aria-label={`View details for ${v.full_name}`}><Eye size={16}/></button></td></tr>)}
      {!loading&&!visits.length&&<tr><td colSpan="7" className="text-center muted py-10">No visitor records found.</td></tr>}
    </tbody></table></div>

    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal-card" role="dialog" aria-modal="true" aria-label="Visitor details" onClick={e=>e.stopPropagation()}><div className="flex justify-between items-start"><div><h2 className="text-xl font-bold">Visitor details</h2><p className="muted text-sm">{selected.full_name}</p></div><button onClick={()=>setSelected(null)} aria-label="Close" className="p-1 rounded-lg hover:bg-slate-100"><X/></button></div><div className="grid md:grid-cols-2 gap-5 mt-5">{selected.photoUrl&&<img src={selected.photoUrl} alt={selected.full_name} className="w-full rounded-xl object-cover max-h-72"/>}<div className="space-y-3 text-sm break-words min-w-0"><p><b>Mobile:</b> {selected.mobile_number}</p><p><b>Organization:</b> {selected.organization}</p><p><b>Host:</b> {selected.host_name}</p><p><b>Purpose:</b> {selected.purpose}</p><p><b>Registered:</b> {new Date(selected.created_at).toLocaleString()}</p><p><b>Decision:</b> {selected.decision_at?new Date(selected.decision_at).toLocaleString():'—'}</p><p><b>Checkout:</b> {selected.checkout_at?new Date(selected.checkout_at).toLocaleString():'—'}</p><StatusBadge status={selected.status}/></div></div>{selected.status==='PENDING'&&<div className="flex gap-3 mt-6"><button disabled={busy} onClick={()=>decide('approve')} className="btn btn-primary flex-1"><Check size={16}/> Approve</button><button disabled={busy} onClick={()=>decide('reject')} className="btn btn-danger flex-1"><X size={16}/> Reject</button></div>}</div></div>}
  </>;
}