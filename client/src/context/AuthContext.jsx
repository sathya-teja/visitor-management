import { createContext, useContext, useEffect, useState } from 'react';
import api, { setUnauthorizedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(true);

  // Registered first so the /auth/me check below can use it.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      sessionStorage.setItem('vms_expired', '1');
      setUser(null);
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('vms_token');
    if (!token) { setLoading(false); return; }
    api.get('/auth/me').then(r => setUser(r.data.user)).catch(() => localStorage.removeItem('vms_token')).finally(() => setLoading(false));
  }, []);

  const login = async credentials => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('vms_token', data.token);
    sessionStorage.removeItem('vms_expired');
    setUser(data.user);
  };
  const logout = () => { localStorage.removeItem('vms_token'); setUser(null); };

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);