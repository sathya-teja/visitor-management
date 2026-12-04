import {useEffect,useRef,useState} from 'react';
import {Users,Clock3,CheckCircle2,XCircle,ArrowRight,ArrowUpRight,ChevronRight,ClipboardList,QrCode,ScrollText,WifiOff} from 'lucide-react';
import {Link} from 'react-router-dom';
import api,{messageOf} from '../services/api';
import {useAuth} from '../context/AuthContext';
import {useNotifications} from '../context/NotificationContext';
import {Alert} from '../layouts/ui';
import {timeAgo} from '../utils/format';

const greeting=()=>{const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening';};
const today=()=>new Date().toLocaleDateString([],{weekday:'long',day:'numeric',month:'long',year:'numeric'});

const ACTIONS=[
  ['/admin/visits',ClipboardList,'Visitor history','Search, filter and export records'],
  ['/admin/qr',QrCode,'Entrance QR','Print or download the sign-in code'],
  ['/admin/logs',ScrollText,'Audit logs','Review recorded events']
];

export default function Dashboard(){
  const {user}=useAuth(),{newArrivals,pendingCount,items,connectionError}=useNotifications(),[stats,setStats]=useState(null),[error,setError]=useState('');
  const load=(silent=false)=>{if(!silent)setError('');return api.get('/admin/stats').then(r=>{setStats(r.data);setError('');}).catch(e=>{if(!silent)setError(messageOf(e));});};
  const loadRef=useRef(load);loadRef.current=load;

  useEffect(()=>{load();},[]);
  useEffect(()=>{
    const tick=()=>{if(!document.hidden)loadRef.current(true);};
    const id=setInterval(tick,15000);
    document.addEventListener('visibilitychange',tick);
    return()=>{clearInterval(id);document.removeEventListener('visibilitychange',tick);};
  },[]);
  const first=useRef(true);
  useEffect(()=>{if(first.current){first.current=false;return;}loadRef.current(true);},[newArrivals,pendingCount]);

  const cards=[
    {label:'Visitors today',value:stats?.totalToday,Icon:Users,tone:'bg-blue-50 text-blue-700',hint:'Registered since midnight',to:'/admin/visits'},
    {label:'Pending review',value:stats?.pending,Icon:Clock3,tone:'bg-amber-50 text-amber-700',hint:'Waiting for a decision',to:'/admin/visits?status=PENDING',alert:(stats?.pending||0)>0},
    {label:'Approved',value:stats?.approved,Icon:CheckCircle2,tone:'bg-emerald-50 text-emerald-700',hint:'All time',to:'/admin/visits?status=APPROVED'},
    {label:'Rejected',value:stats?.rejected,Icon:XCircle,tone:'bg-rose-50 text-rose-700',hint:'All time',to:'/admin/visits?status=REJECTED'}
  ];
  const waiting=items.slice(0,5);

  return <>
    <section className="pastel-hero hero-card mb-5 sm:mb-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">{today()}</p>
          <h1 className="text-2xl sm:text-4xl font-semibold mt-2 break-words leading-tight"><span className="gradient-text">{greeting()}{user?.name?`, ${user.name.split(' ')[0]}`:''}</span></h1>
          <p className="text-slate-600 text-sm sm:text-base mt-2">Here is what is happening with visitors.</p>
          <div className="flex flex-wrap gap-3 mt-5">
            <Link to="/admin/visits?status=PENDING" className="btn btn-dark">Review pending <ArrowUpRight size={16}/></Link>
            <Link to="/admin/qr" className="btn btn-primary">Entrance QR <QrCode size={16}/></Link>
          </div>
        </div>
        {connectionError
          ?<span className="inline-flex items-center gap-2 text-xs font-medium rounded-full px-3.5 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 shrink-0"><WifiOff size={14}/> Reconnecting…</span>
          :<span className="inline-flex items-center gap-2 text-xs font-medium rounded-full px-3.5 py-1.5 bg-white/80 text-emerald-700 border border-emerald-200 shrink-0"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"/> Live updates</span>}
      </div>
    </section>

    {error&&<Alert className="mb-4" onRetry={()=>load()}>{error}</Alert>}

    <div className="grid grid-cols-1 min-[380px]:grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(({label,value,Icon,tone,hint,to,alert})=><Link key={label} to={to} className={`group panel block p-4 sm:p-5 min-w-0 transition hover:-translate-y-0.5 hover:shadow-glow ${alert?'ring-2 ring-amber-300':''}`}>
        <div className="flex justify-between items-start gap-2">
          <div className={`p-2.5 rounded-2xl shrink-0 ${tone}`}><Icon size={18}/></div>
          <ChevronRight size={15} className="text-slate-300 group-hover:text-blue-600 transition-colors shrink-0"/>
        </div>
        {stats?<p className="text-3xl sm:text-4xl font-semibold mt-4 tabular-nums">{value??0}</p>:<div className="skeleton h-9 w-16 mt-4"/>}
        <p className="text-xs sm:text-sm font-semibold mt-1 truncate">{label}</p>
        <p className="text-[11px] sm:text-xs muted mt-0.5 truncate">{hint}</p>
      </Link>)}
    </div>

    <div className="grid lg:grid-cols-3 gap-4 mt-5 sm:mt-6">
      <section className="panel lg:col-span-2 overflow-hidden min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 sm:px-5 sm:py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-semibold text-base sm:text-lg truncate">Waiting for review</h2>
            {pendingCount>0&&<span className="min-w-6 h-6 px-1.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold grid place-items-center shrink-0">{pendingCount}</span>}
          </div>
          <Link to="/admin/visits?status=PENDING" className="text-xs sm:text-sm font-semibold text-blue-700 inline-flex items-center gap-1 hover:underline shrink-0">View all <ArrowRight size={14}/></Link>
        </div>

        {!stats&&<ul className="divide-y divide-slate-100" aria-hidden="true">{[0,1,2].map(i=><li key={i} className="px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3"><div className="skeleton w-10 h-10 rounded-full shrink-0"/><div className="flex-1 space-y-2"><div className="skeleton h-4 w-1/3"/><div className="skeleton h-3 w-1/2"/></div><div className="skeleton h-3 w-12"/></li>)}</ul>}

        {stats&&waiting.length>0&&<ul className="divide-y divide-slate-100">
          {waiting.map(i=><li key={i.id}>
            <Link to={`/admin/visits?open=${i.id}`} className="flex items-center gap-3 px-4 py-3 sm:px-5 sm:py-3.5 hover:bg-blue-50/60 transition-colors">
              <div className="avatar !w-9 !h-9 sm:!w-10 sm:!h-10 shrink-0">{i.full_name?.[0]?.toUpperCase()||'?'}</div>
              <div className="min-w-0 flex-1">
                <p className="text-sm sm:text-base font-medium truncate">{i.full_name}</p>
                <p className="text-xs sm:text-sm muted truncate">{i.organization} · to meet {i.host_name}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{timeAgo(i.created_at)}</span>
              <ChevronRight size={16} className="text-slate-300 shrink-0"/>
            </Link>
          </li>)}
        </ul>}

        {stats&&!waiting.length&&<div className="px-4 py-10 sm:px-5 sm:py-12 text-center">
          <div className="inline-flex p-3 rounded-2xl bg-emerald-50 text-emerald-600"><CheckCircle2 size={26}/></div>
          <p className="font-semibold mt-3">You are all caught up</p>
          <p className="muted text-sm mt-1">No visitor requests are waiting for review.</p>
        </div>}

        {stats&&pendingCount>waiting.length&&<Link to="/admin/visits?status=PENDING" className="block text-center text-sm font-semibold text-blue-700 py-3 border-t border-slate-100 hover:bg-blue-50/60">+ {pendingCount-waiting.length} more waiting</Link>}
      </section>

      <section className="panel p-4 sm:p-5 flex flex-col min-w-0">
        <p className="eyebrow">Shortcuts</p>
        <h2 className="font-semibold text-base sm:text-lg mt-1 mb-3">Quick actions</h2>
        <nav className="space-y-1.5 mb-5" aria-label="Quick actions">
          {ACTIONS.map(([to,Icon,title,desc])=><Link key={to} to={to} className="group flex items-center gap-3 rounded-2xl p-2.5 -mx-1 hover:bg-blue-50/60 transition-colors">
            <span className="p-2.5 rounded-full bg-blue-100 text-blue-700 shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors"><Icon size={18}/></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold truncate">{title}</span><span className="block text-xs muted truncate">{desc}</span></span>
            <ArrowUpRight size={16} className="text-slate-300 shrink-0 group-hover:text-blue-600 transition-colors"/>
          </Link>)}
        </nav>
        <p className="text-xs muted mt-auto pt-4 border-t border-slate-100">Approval represents entry authorization; it does not independently confirm physical entry.</p>
      </section>
    </div>
  </>;
}