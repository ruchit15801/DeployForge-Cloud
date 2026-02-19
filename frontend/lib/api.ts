import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const authAPI = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  githubAuth: (code: string) => api.get(`/auth/github?code=${code}`),
};

export const projectAPI = {
  getAll: () => api.get('/projects'),
  getOne: (id: string) => api.get(`/projects/${id}`),
  create: (data: any) => api.post('/projects', data),
  deploy: (id: string, data: any) => api.post(`/projects/${id}/deploy`, data),
  getDeployments: (id: string) => api.get(`/projects/${id}/deployments`),
  rollback: (id: string, deploymentId: string) =>
    api.put(`/projects/${id}/rollback`, { deploymentId }),
};

export const deploymentAPI = {
  getOne: (id: string) => api.get(`/deployments/${id}`),
  getLogs: (id: string) => api.get(`/deployments/${id}/logs`),
};

export const githubAPI = {
  getRepositories: (token: string) =>
    api.get('/github/repositories', {
      headers: { 'x-github-token': token },
    }),
  getBranches: (owner: string, repo: string, token: string) =>
    api.get(`/github/repositories/${owner}/${repo}/branches`, {
      headers: { 'x-github-token': token },
    }),
};

export const environmentAPI = {
  getAll: (projectId: string) => api.get(`/env/${projectId}`),
  create: (projectId: string, data: { key: string; value: string }) =>
    api.post(`/env/${projectId}`, data),
  update: (projectId: string, id: string, data: { value: string }) =>
    api.put(`/env/${projectId}/${id}`, data),
  delete: (projectId: string, id: string) =>
    api.delete(`/env/${projectId}/${id}`),
};

export const monitoringAPI = {
  getStats: (projectId: string) => api.get(`/monitoring/${projectId}/stats`),
  getLogs: (projectId: string, limit?: number) =>
    api.get(`/monitoring/${projectId}/logs`, { params: { limit } }),
};

export default api;
