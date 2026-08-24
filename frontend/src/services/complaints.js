import api from './api';

export const listComplaints = (params) => api.get('/api/complaints', { params }).then(r => r.data);
export const getComplaint = (id) => api.get(`/api/complaints/${id}`).then(r => r.data);
export const createComplaint = (formData) => api.post('/api/complaints', formData, {
  headers: { 'Content-Type': 'multipart/form-data' },
}).then(r => r.data);
export const updateStatus = (id, data) => api.post(`/api/complaints/${id}/status`, data).then(r => r.data);
export const updatePriority = (id, data) => api.patch(`/api/complaints/${id}`, data).then(r => r.data);
export const getHistory = (id) => api.get(`/api/complaints/${id}/history`).then(r => r.data);
