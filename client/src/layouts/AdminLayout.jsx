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
      <div className="flex items-center justify-between mb-9">
        <Brand subtitle="Management portal"/>
        <button className="md:hidden text-slate-500 p-1" onClick={()=>setOpen(false)} aria-label="Close menu"><X size={20}/></button>
      </div>
      <p className="eyebrow !text-slate-400 px-4 mb-2">Navigate</p>
      <nav className="space-y-1.5">
        {links.map(([to,Icon,label])=><NavLink end={to==='/admin'} key={to} to={to} className={({isActive})=>`nav-link ${isActive?'active':''}`}><Icon size={18}/>{label}</NavLink>)}
      </nav>
      <div className="mt-auto pt-4">
        <div className="rounded-3xl glass p-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="avatar shrink-0" aria-hidden="true">{user?.name?.[0]?.toUpperCase()||'A'}</div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.role?.replace('_',' ')}</p>
            </div>
          </div>
          <button onClick={()=>{logout();navigate('/login')}} className="btn btn-dark mt-3 w-full !py-2.5 text-sm"><LogOut size={16}/> Sign out</button>
        </div>
      </div>
    </aside>

    <main className="flex-1 min-w-0">
      <header className="topbar px-4 md:px-8 py-3 flex justify-between items-center gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button className="md:hidden p-2 -ml-2 rounded-full hover:bg-slate-100" onClick={()=>setOpen(true)} aria-label="Open menu"><Menu size={22}/></button>
          <h2 className="font-semibold truncate">{TITLES[pathname]||'VisitorDesk'}</h2>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <NotificationBell/>
          <Link to="/admin/profile" aria-label="View profile" title="View profile" className="flex items-center gap-2.5 rounded-full px-2 py-1 -mr-1 hover:bg-slate-100 transition-colors">
            <div className="hidden sm:block text-sm font-medium text-slate-700 max-w-[160px] truncate">{user?.name}</div>
            <div className="avatar" aria-hidden="true">{user?.name?.[0]?.toUpperCase()||'A'}</div>
          </Link>
        </div>
      </header>
      <div className="p-4 sm:p-5 md:p-8 max-w-7xl mx-auto"><Outlet/></div>
    </main>
  </div>;
}