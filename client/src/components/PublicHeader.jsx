import { Link, NavLink } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const link = ({ isActive }) => `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'}`;

// Shared top bar for the public pages (register, status, login, 404).
// `overlay` floats it over a page that has its own hero panel (login) and hides the logo on large screens.
export default function PublicHeader({ overlay = false }) {
  const { user } = useAuth();
  return (
    <header className={overlay ? 'absolute top-0 inset-x-0 z-10' : 'bg-white/90 backdrop-blur border-b border-slate-200'}>
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <Link to="/register" className={`flex items-center gap-2.5 font-bold ${overlay ? 'lg:invisible' : ''}`} aria-label="VisitorDesk home">
          <span className="bg-blue-600 text-white p-1.5 rounded-lg"><ShieldCheck size={18} /></span>
          <span>Visitor<span className="text-blue-600">Desk</span></span>
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main">
          <NavLink to="/register" className={link}>Register visit</NavLink>
          {user
            ? <NavLink to="/admin" className={link}>Dashboard</NavLink>
            : <NavLink to="/login" className={link}>Staff sign in</NavLink>}
        </nav>
      </div>
    </header>
  );
}
