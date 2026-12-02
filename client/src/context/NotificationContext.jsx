import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const POLL_MS = 8000;
const SEEN_KEY = 'vms_seen_visits', SOUND_KEY = 'vms_notif_sound';
const NotificationContext = createContext(null);

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx(), osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.4);
    osc.onended = () => ctx.close();
  } catch { /* audio may be blocked until the user interacts with the page */ }
}

const readSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')); } catch { return new Set(); } };

export function NotificationProvider({ children }) {
  const { user } = useAuth(), toast = useToast(), navigate = useNavigate();
  const [items, setItems] = useState([]), [pendingCount, setPendingCount] = useState(0);
  const [newArrivals, setNewArrivals] = useState(0), [connectionError, setConnectionError] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const [soundOn, setSoundOnState] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off');

  const seenRef = useRef(seen), itemsRef = useRef([]), soundRef = useRef(soundOn);
  const known = useRef(new Set()), initialised = useRef(false), failures = useRef(0);
  const toastRef = useRef(toast), navRef = useRef(navigate);
  toastRef.current = toast; navRef.current = navigate; soundRef.current = soundOn;

  const persistSeen = useCallback(next => {
    seenRef.current = next; setSeen(next);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify([...next].slice(-200))); } catch { /* ignore */ }
  }, []);
  const markRead = useCallback(id => { if (!seenRef.current.has(id)) persistSeen(new Set(seenRef.current).add(id)); }, [persistSeen]);
  const markAllRead = useCallback(() => persistSeen(new Set([...seenRef.current, ...itemsRef.current.map(i => i.id)])), [persistSeen]);
  const setSoundOn = useCallback(on => { setSoundOnState(on); try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* ignore */ } }, []);

  const fetchNow = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/notifications');
      const first = !initialised.current;
      const fresh = first ? [] : data.items.filter(i => !known.current.has(i.id));
      data.items.forEach(i => known.current.add(i.id));
      initialised.current = true; failures.current = 0;
      itemsRef.current = data.items;
      setConnectionError(false); setItems(data.items); setPendingCount(data.pendingCount);

      if (first) {
        const unread = data.items.filter(i => !seenRef.current.has(i.id)).length;
        if (unread) toastRef.current.info(`${unread} visitor request${unread > 1 ? 's are' : ' is'} waiting for review.`, {
          action: { label: 'Review requests', onClick: () => navRef.current('/admin/visits') }
        });
      } else if (fresh.length) {
        setNewArrivals(n => n + 1);
        const one = fresh.length === 1 ? fresh[0] : null;
        toastRef.current.notify(
          one ? `${one.full_name} from ${one.organization} is waiting for approval.` : `${fresh.length} new visitor requests are waiting for approval.`,
          { title: 'New visitor request', action: { label: 'Review', onClick: () => navRef.current(one ? `/admin/visits?open=${one.id}` : '/admin/visits') } }
        );
        if (soundRef.current) beep();
      }
    } catch {
      failures.current += 1;
      if (failures.current >= 3) setConnectionError(true);
    }
  }, []);

  useEffect(() => {
    if (!user) {
      initialised.current = false; known.current = new Set(); itemsRef.current = [];
      setItems([]); setPendingCount(0); setConnectionError(false);
      return;
    }
    fetchNow();
    const id = setInterval(() => { if (!document.hidden) fetchNow(); }, POLL_MS);
    const onVisible = () => { if (!document.hidden) fetchNow(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
  }, [user?.id, fetchNow]);

  const unreadCount = useMemo(() => items.filter(i => !seen.has(i.id)).length, [items, seen]);

  useEffect(() => {
    const base = 'Visitor Management';
    document.title = user && unreadCount > 0 ? `(${unreadCount}) ${base}` : base;
    return () => { document.title = base; };
  }, [unreadCount, user]);

  const value = useMemo(() => ({
    items, pendingCount, unreadCount, seen, newArrivals, connectionError, soundOn,
    setSoundOn, markRead, markAllRead, refresh: fetchNow
  }), [items, pendingCount, unreadCount, seen, newArrivals, connectionError, soundOn, setSoundOn, markRead, markAllRead, fetchNow]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
export const useNotifications = () => useContext(NotificationContext);
