import {useEffect,useRef,useState} from 'react';
import {Users,Clock3,CheckCircle2,XCircle,ArrowRight} from 'lucide-react';
import {Link} from 'react-router-dom';
import api,{messageOf} from '../services/api';
import {useAuth} from '../context/AuthContext';
import {useNotifications} from '../context/NotificationContext';
import {Alert} from '../layouts/ui';

export default function Dashboard(){
  const {user}=useAuth(),{newArrivals,pendingCount}=useNotifications(),[stats,setStats]=useState(null),[error,setError]=useState('');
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
    ['Total visitors today',stats?.totalToday,Users,'bg-blue-50 text-blue-700'],
    ['Pending requests',stats?.pending,Clock3,'bg-amber-50 text-amber-700'],
    ['Approved requests',stats?.approved,CheckCircle2,'bg-emerald-50 text-emerald-700'],
    ['Rejected requests',stats?.rejected,XCircle,'bg-rose-50 text-rose-700']
  ];
  return <>
    <div className="mb-6 sm:mb-7">
      <h1 className="text-2xl font-bold">Welcome back{user?.name?`, ${user.name.split(' ')[0]}`:''}</h1>
      <p className="muted mt-1">A snapshot of visitor activity for today.</p>
    </div>
    {error&&<Alert className="mb-4" onRetry={()=>load()}>{error}</Alert>}
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
      {cards.map(([label,value,Icon,style])=><div key={label} className="panel p-4 sm:p-5">
        <div className="flex justify-between items-start gap-2"><p className="text-xs sm:text-sm muted">{label}</p><div className={`p-2 rounded-xl shrink-0 ${style}`}><Icon size={19}/></div></div>
        {stats?<p className="text-2xl sm:text-3xl font-bold mt-3 sm:mt-4">{value??0}</p>:<div className="skeleton h-8 w-16 mt-4"/>}
      </div>)}
    </div>
    <div className="panel p-5 sm:p-6 mt-6">
      <h2 className="font-semibold text-lg">Visitor request workflow</h2>
      <p className="muted text-sm mt-2">Review pending requests and record an authorization decision. Approval represents entry authorization; it does not independently confirm physical entry.</p>
      <Link to="/admin/visits" className="btn btn-primary mt-5 w-full sm:w-auto">View visitor history <ArrowRight size={16}/></Link>
    </div>
  </>;
}