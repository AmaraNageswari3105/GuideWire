// ShieldWage API Client
import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: API_BASE });

// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('sw_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sw_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: data => api.post('/auth/register', data),
  login: data => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const riskAPI = {
  predict: data => api.post('/risk/predict', data),
  summary: () => api.get('/risk/summary'),
};

export const weatherAPI = {
  current: city => api.get('/weather/current', { params: { city } }),
  checkTrigger: () => api.post('/weather/check-trigger'),
};

export const claimsAPI = {
  history: (page = 1) => api.get('/claim/history', { params: { page } }),
  trigger: data => api.post('/claim/trigger', data),
  stats: () => api.get('/claim/stats'),
};

export const profileAPI = {
  get: () => api.get('/profile/'),
  update: data => api.put('/profile/update', data),
  updateBank: data => api.put('/profile/bank', data),
  toggleCoverage: active => api.put('/profile/coverage', { active }),
};

export const notificationsAPI = {
  list: () => api.get('/notifications/'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: () => api.put('/notifications/mark-read'),
};

export default api;
