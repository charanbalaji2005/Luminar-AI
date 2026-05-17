import axios from 'axios'

const API_URL = process.env.NEXT_PUBLIC_API_URL || '/api'

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('access_token')
      localStorage.removeItem('user')
      window.location.href = '/auth'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

// ─── Research ──────────────────────────────────────────────────
export const researchAPI = {
  create: (formData: FormData) =>
    api.post('/research/create', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: () => api.get('/research/list'),
  get: (id: string) => api.get(`/research/${id}`),
  getReport: (id: string) => api.get(`/research/${id}/report`),
  getSlides: (id: string) => api.get(`/research/${id}/slides`),
  getDiagram: (id: string) => api.get(`/research/${id}/diagram`),
  getLogs: (id: string) => api.get(`/research/${id}/logs`),
  delete: (id: string) => api.delete(`/research/${id}`),
  askQuestion: (id: string, question: string) => api.post(`/research/${id}/chat`, { question }),
}

// ─── Agents ────────────────────────────────────────────────────
export const agentsAPI = {
  list: () => api.get('/agents/'),
  status: (projectId: string) => api.get(`/agents/status/${projectId}`),
}

// ─── WebSocket ─────────────────────────────────────────────────
export function createWS(projectId: string): WebSocket {
  let WS_URL = process.env.NEXT_PUBLIC_WS_URL;
  if (!WS_URL) {
    if (typeof window !== 'undefined') {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      WS_URL = `${protocol}//${window.location.host}/ws`;
    } else {
      WS_URL = 'ws://localhost:8000/ws';
    }
  }
  return new WebSocket(`${WS_URL}/${projectId}`)
}
