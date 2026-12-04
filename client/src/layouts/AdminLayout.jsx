import {useEffect,useState} from 'react';
import {Link,NavLink,Outlet,useLocation,useNavigate} from 'react-router-dom';
import {ClipboardList,LayoutDashboard,QrCode,ScrollText,Users,LogOut,Menu,X} from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';
import Brand from '../components/Brand';

const TITLES={'/admin':'Overview','/admin/visits':'Visitor history','/admin/logs':'Audit logs','/admin/qr':'Entrance QR','/admin/accounts':'Admin accounts','/admin/profile':'Profile'};

export default function AdminLayout(){
  const {user,logout}=useAuth(),navigate=useNavigate(),{pathname}=useLocation(),[open,setOpen]=useState(false);
  const links=[['/admin',LayoutDashboard,'Overview'],['/admin/visits',ClipboardList,'Visitor history'],['/admin/logs',ScrollText,'Audit logs'],['/admin/qr',QrCode,'Entrance QR'],...(user?.role==='SUPER_ADMIN'?[['/admin/accounts',Users,'Admin accounts']]:[])];
  useEffect(()=>{setOpen(false);},[pathname]);

  return <div className="min-h-screen flex">
    <div className={`sidebar-overlay ${open?'open':''}`} onClick={()=>setOpen(false)}/>
    <aside className={`sidebar ${open?'open':''}`}>
      <div className="flex items-center justify-between mb-10">
        <Brand dark subtitle="Management portal"/>
        <button className="md:hidden text-slate-300 p-1" onClick={()=>setOpen(false)} aria-label="Close menu"><X size={20}/></button>
      </div>
      <p className="eyebrow !text-slate-500 px-3 mb-2">Navigate</p>
      <nav className="space-y-1.5">
        {links.map(([to,Icon,label])=><NavLink end={to==='/admin'} key={to} to={to} className={({isActive})=>`nav-link ${isActive?'active':''}`}><Icon size={18}/>{label}</NavLink>)}
      </nav>
      <div className="mt-auto pt-4">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="avatar shrink-0" aria-hidden="true">{user?.name?.[0]?.toUpperCase()||'A'}</div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-slate-400">{user?.role?.replace('_',' ')}</p>
            </div>
          </div>
          <button onClick={()=>{logout();navigate('/login')}} className="mt-3 w-full flex items-center justify-center gap-2 text-sm font-semibold text-slate-200 hover:text-white rounded-full border border-white/15 hover:bg-white/10 py-2 transition-colors"><LogOut size={16}/> Sign out</button>
        </div>
      </div>
    </aside>

    <main className="flex-1 min-w-0">
      <header className="topbar px-4 md:px-8 py-3 flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button className="md:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100" onClick={()=>setOpen(true)} aria-label="Open menu"><Menu size={22}/></button>
          <h2 className="font-extrabold truncate">{TITLES[pathname]||'VisitorDesk'}</h2>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell/>
          <Link to="/admin/profile" aria-label="View profile" title="View profile" className="flex items-center gap-2.5 rounded-full px-2 py-1 -mr-1 hover:bg-slate-100 transition-colors">
            <div className="hidden sm:block text-sm font-semibold text-slate-700 max-w-[160px] truncate">{user?.name}</div>
            <div className="avatar" aria-hidden="true">{user?.name?.[0]?.toUpperCase()||'A'}</div>
          </Link>
        </div>
      </header>
      <div className="p-4 sm:p-5 md:p-8 max-w-7xl mx-auto"><Outlet/></div>
    </main>
  </div>;
}