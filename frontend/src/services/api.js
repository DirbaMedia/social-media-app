/**
 * API-Service
 * Zentraler HTTP-Client für alle Backend-Aufrufe
 */

import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// --- Kunden ---

export const getCustomers = () => api.get('/customers').then(r => r.data);
export const getCustomer = (id) => api.get(`/customers/${id}`).then(r => r.data);
export const createCustomer = (data) => api.post('/customers', data).then(r => r.data);
export const updateCustomer = (id, data) => api.put(`/customers/${id}`, data).then(r => r.data);
export const deleteCustomer = (id) => api.delete(`/customers/${id}`).then(r => r.data);

// --- Posts ---

export const getPosts = (params) => api.get('/posts', { params }).then(r => r.data);
export const getPendingPosts = () => api.get('/posts/pending').then(r => r.data);
export const approvePost = (id) => api.put(`/posts/${id}/approve`).then(r => r.data);
export const rejectPost = (id) => api.put(`/posts/${id}/reject`).then(r => r.data);
export const updateCaption = (id, caption) => api.put(`/posts/${id}/caption`, { caption }).then(r => r.data);
export const approveAllPosts = (customerId) => api.post(`/posts/approve-all/${customerId}`).then(r => r.data);

// --- Content-Generierung ---

export const generateContent = (customerId) => api.post(`/content/generate/${customerId}`).then(r => r.data);
export const generateAllContent = () => api.post('/content/generate-all').then(r => r.data);

// --- Dashboard ---

export const getDashboard = () => api.get('/dashboard').then(r => r.data);
export const getDashboardStats = () => api.get('/dashboard/stats').then(r => r.data);

export default api;
