import api from './api';

export const getDashboard = () => api.get('/api/admin/dashboard').then(r => r.data);
export const getAnalytics = () => api.get('/api/admin/analytics').then(r => r.data);
export const getSettings = () => api.get('/api/admin/settings').then(r => r.data);
export const updateSettings = (data) => api.patch('/api/admin/settings', data).then(r => r.data);
