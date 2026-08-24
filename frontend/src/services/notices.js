import api from './api';

export const listNotices = () => api.get('/api/notices').then(r => r.data);
export const createNotice = (data) => api.post('/api/notices', data).then(r => r.data);
export const updateNotice = (id, data) => api.patch(`/api/notices/${id}`, data).then(r => r.data);
export const deleteNotice = (id) => api.delete(`/api/notices/${id}`).then(r => r.data);
