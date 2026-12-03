import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, UserRound, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { timeAgo } from '../utils/format';

export default function NotificationBell() {
  const { items, pendingCount, unreadCount, seen, markRead, markAllRead, soundOn, setSoundOn, connectionError } = useNotifications();
  const [open, setOpen] = useState(false), ref = useRef(null), nav = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onDown = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const go = path => { setOpen(false); nav(path); };

  return (
    <div className="sm:relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)} aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={open}
        className="relative p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600">
        <Bell size={18} />
        {unreadCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold grid place-items-center">{unreadCount > 9 ? '9+' : unreadCount}</span>}
        {connectionError && <span className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-amber-500 border-2 border-white" title="Live updates paused" />}
      </button>

      {open && (
        <div className="notif-panel panel overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div>
              <p className="font-semibold text-sm">Notifications</p>
              <p className="text-xs muted">{pendingCount} pending request{pendingCount === 1 ? '' : 's'}</p>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setSoundOn(!soundOn)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" aria-label={soundOn ? 'Mute alert sound' : 'Unmute alert sound'} title={soundOn ? 'Sound on' : 'Sound off'}>
                {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button onClick={markAllRead} disabled={!unreadCount} className="flex items-center gap-1 text-xs font-semibold text-blue-700 px-2 py-1.5 rounded-lg hover:bg-blue-50 disabled:text-slate-400 disabled:hover:bg-transparent">
                <CheckCheck size={14} /> Mark all read
              </button>
            </div>
          </div>

          {connectionError && <p className="px-4 py-2 text-xs bg-amber-50 text-amber-800 flex items-center gap-2"><WifiOff size={14} /> Live updates paused. Trying to reconnect…</p>}

          <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.map(i => (
              <li key={i.id}>
                <button onClick={() => { markRead(i.id); go(`/admin/visits?open=${i.id}`); }} className="w-full text-left px-4 py-3 flex gap-3 hover:bg-slate-50">
                  <span className="mt-0.5 p-2 rounded-xl bg-amber-50 text-amber-700 h-fit"><UserRound size={16} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{i.full_name}</span>
                      {!seen.has(i.id) && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" aria-label="Unread" />}
                    </span>
                    <span className="block text-xs muted truncate">{i.organization} · to meet {i.host_name}</span>
                    <span className="block text-xs text-slate-400 mt-0.5">{timeAgo(i.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
            {!items.length && <li className="px-4 py-10 text-center text-sm muted">No pending requests. You’re all caught up.</li>}
          </ul>

          <button onClick={() => go('/admin/visits')} className="w-full py-3 text-sm font-semibold text-blue-700 border-t border-slate-100 hover:bg-slate-50">View all visitor requests</button>
        </div>
      )}
    </div>
  );
}
