import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

// Attach JWT from localStorage
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('jurisai_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

// Auth
export const authAPI = {
  login:    (username, password) => api.post('/auth/login', new URLSearchParams({ username, password })),
  register: (data)               => api.post('/auth/register', data),
  me:       ()                   => api.get('/auth/me'),
}

// Cases
export const casesAPI = {
  list:           (params)           => api.get('/cases', { params }),
  get:            (id)               => api.get(`/cases/${id}`),
  stats:          ()                 => api.get('/cases/stats'),
  search:         (q, page=1)        => api.get('/cases/search', { params: { q, page } }),
  semanticSearch: (query, top_k=10)  => api.post('/cases/semantic-search', { query, top_k }),
  bookmark:       (id)               => api.post(`/cases/${id}/bookmark`),
  summarize:      (id)               => api.post(`/cases/${id}/summarize`),
  similar:        (id, top_k=4)      => api.get(`/cases/${id}/similar`, { params: { top_k } }),
  export:         (id)               => `/api/cases/${id}/export`,
}

// AI Chat
export const chatAPI = {
  send:         (message, session_id) => api.post('/chat', { message, session_id }),
  history:      (session_id)          => api.get(`/chat/${session_id}/history`),
  clearSession: (session_id)          => api.delete(`/chat/${session_id}`),
}

// Upload
export const uploadAPI = {
  upload: (file) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  list: () => api.get('/uploads'),
}

// Analytics
export const analyticsAPI = {
  full: () => api.get('/analytics'),
}

// User
export const userAPI = {
  profile:        ()    => api.get('/user/profile'),
  bookmarks:      ()    => api.get('/user/bookmarks'),
  removeBookmark: (id)  => api.delete(`/user/bookmarks/${id}`),
  history:        ()    => api.get('/user/search-history'),
  clearHistory:   ()    => api.delete('/user/search-history'),
}

export default api
