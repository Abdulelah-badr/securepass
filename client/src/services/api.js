// Node.js API client: accounts, policy, history and admin. Never receives analysed passwords.
import { request } from './http.js';

const BASE = import.meta.env?.VITE_API_BASE ?? '/api';
const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
  return s ? `?${s}` : '';
};

export const api = {
  me: () => request(`${BASE}/auth/me`),
  register: (body) => request(`${BASE}/auth/register`, { method: 'POST', body }),
  login: (body) => request(`${BASE}/auth/login`, { method: 'POST', body }),
  logout: () => request(`${BASE}/auth/logout`, { method: 'POST' }),
  forgotPassword: (email) => request(`${BASE}/auth/forgot-password`, { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request(`${BASE}/auth/reset-password`, { method: 'POST', body: { token, password } }),

  updateProfile: (body) => request(`${BASE}/profile`, { method: 'PUT', body }),
  changePassword: (currentPassword, newPassword) => request(`${BASE}/profile/password`, { method: 'PUT', body: { currentPassword, newPassword } }),
  deleteAccount: (currentPassword) => request(`${BASE}/profile`, { method: 'DELETE', body: { currentPassword } }),

  policy: () => request(`${BASE}/policies`),
  updatePolicy: (policy) => request(`${BASE}/policies`, { method: 'PUT', body: policy }),

  saveHistory: (summaryToken) => request(`${BASE}/history`, { method: 'POST', body: { summaryToken } }),
  history: (page = 1, limit = 10) => request(`${BASE}/history${qs({ page, limit })}`),
  historySummary: () => request(`${BASE}/history/summary`),
  deleteHistory: (id) => request(`${BASE}/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  clearHistory: () => request(`${BASE}/history`, { method: 'DELETE' }),
  reportUrl: `${BASE}/history/report`,

  adminStats: () => request(`${BASE}/admin/statistics`),
  adminUsers: (page = 1, search = '') => request(`${BASE}/admin/users${qs({ page, limit: 10, search })}`),
  adminUpdateUser: (id, body) => request(`${BASE}/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body }),
  adminDeleteUser: (id) => request(`${BASE}/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminAudit: (page = 1, action = '') => request(`${BASE}/admin/audit-logs${qs({ page, limit: 15, action })}`),
};
