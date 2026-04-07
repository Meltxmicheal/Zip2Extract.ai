import axios from 'axios';
import toast from 'react-hot-toast';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 60000,
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('z2e_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const url = err.config?.url || '';

    if (status === 401) {
      // Only redirect to login if the /auth/me check fails (token truly invalid)
      // Don't redirect for other protected routes — let them show their own error
      if (url.includes('/auth/me')) {
        localStorage.removeItem('z2e_token');
        delete api.defaults.headers.common['Authorization'];
        if (window.location.pathname !== '/login') window.location.href = '/login';
      }
      // For other routes (premium, files, etc.) just reject — don't auto-logout
    } else if (status === 429) {
      toast.error('Too many requests, please slow down');
    } else if (status >= 500) {
      toast.error('Server error, please try again');
    }

    return Promise.reject(err);
  }
);

export default api;