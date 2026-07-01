import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
});

// Attach token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('flovix_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('flovix_token');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  demoLogin: (shopDomain?: string) => api.post('/auth/demo-login', { shopDomain }),
  getMe: () => api.get('/auth/me'),
  upgradePlan: (plan: string) => api.post('/auth/plan', { plan }),
};

export const dashboardApi = {
  getSummary: () => api.get('/dashboard/summary'),
};

export const auditsApi = {
  run: () => api.post('/audits/run'),
  getAll: () => api.get('/audits'),
  getOne: (id: string) => api.get(`/audits/${id}`),
  getLatest: () => api.get('/audits/latest/summary'),
};

export const issuesApi = {
  getAll: (params?: any) => api.get('/issues', { params }),
  updateStatus: (id: string, status: string) => api.patch(`/issues/${id}/status`, { status }),
  generateCode: (id: string) => api.post(`/issues/${id}/generate-code`),
  getStats: () => api.get('/issues/stats/summary'),
};

export const chatApi = {
  getSessions: () => api.get('/chat/sessions'),
  createSession: (title?: string) => api.post('/chat/sessions', { title }),
  getMessages: (sessionId: string) => api.get(`/chat/sessions/${sessionId}/messages`),
  sendMessage: (sessionId: string, content: string) =>
    api.post(`/chat/sessions/${sessionId}/messages`, { content }),
  quickChat: (message: string) => api.post('/chat/quick', { message }),
};

export const reportsApi = {
  getAll: () => api.get('/reports'),
  generate: (type = 'weekly') => api.post('/reports/generate', { type }),
  getOne: (id: string) => api.get(`/reports/${id}`),
};

export const competitorsApi = {
  getAll: () => api.get('/competitors'),
  add: (name: string, url: string) => api.post('/competitors', { name, url }),
  remove: (id: string) => api.delete(`/competitors/${id}`),
};

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  getUnreadCount: () => api.get('/notifications/unread/count'),
};

export default api;
