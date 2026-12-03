import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token from localStorage on every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('echo_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 — redirect to login
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('echo_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
