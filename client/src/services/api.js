import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('vms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// AuthProvider registers this so an expired session sends the admin back to login.
let onUnauthorized = null;
export const setUnauthorizedHandler = fn => { onUnauthorized = fn; };

api.interceptors.response.use(
  res => res,
  err => {
    const isLoginCall = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !isLoginCall && localStorage.getItem('vms_token')) {
      localStorage.removeItem('vms_token');
      onUnauthorized?.();
    }
    return Promise.reject(err);
  }
);

export const messageOf = err => {
  if (err?.code === 'ECONNABORTED') return 'The request took too long. Check your connection and try again.';
  if (!err?.response) return 'Cannot reach the server. Check your internet connection and try again.';
  const { status, data } = err.response;
  if (data?.message) return data.message;
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status === 413) return 'The upload is too large. Use a smaller photograph.';
  if (status === 403) return 'You do not have permission to do this.';
  if (status >= 500) return 'The server ran into a problem. Please try again in a moment.';
  return 'Something went wrong. Please try again.';
};

export default api;