import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuthStore } from '../store'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — attach token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor — handle 401, refresh token
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true
      const refreshToken = useAuthStore.getState().refreshToken

      if (refreshToken) {
        try {
          const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken })
          useAuthStore.getState().setTokens(data.accessToken, data.refreshToken)
          original.headers.Authorization = `Bearer ${data.accessToken}`
          return api(original)
        } catch {
          useAuthStore.getState().logout()
          window.location.href = '/login'
        }
      } else {
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
    }

    // Show error toast for server errors
    if (error.response?.status >= 500) {
      toast.error('Server error. Please try again.')
    }

    return Promise.reject(error)
  }
)

// ── API methods ─────────────────────────────────────────────

export const authAPI = {
  sendOTP: (data) => api.post('/auth/send-otp', data),
  verifyOTP: (data) => api.post('/auth/verify-otp', data),
  refresh: (token) => api.post('/auth/refresh', { refreshToken: token }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
}

export const advocateAPI = {
  list: (params) => api.get('/advocates', { params }),
  get: (id) => api.get(`/advocates/${id}`),
  featured: () => api.get('/advocates/featured/list'),
  updateProfile: (data) => api.put('/advocates/profile', data),
  toggleAvailability: (is_available) => api.patch('/advocates/availability', { is_available }),
  createSlots: (slots) => api.post('/advocates/slots', { slots }),
  dashboard: () => api.get('/advocates/dashboard/stats'),
}

export const consultationAPI = {
  list: (params) => api.get('/consultations', { params }),
  create: (data) => api.post('/consultations', data),
  start: (id) => api.patch(`/consultations/${id}/start`),
  end: (id) => api.patch(`/consultations/${id}/end`),
  review: (id, data) => api.post(`/consultations/${id}/review`, data),
}

export const bookingAPI = {
  list: (params) => api.get('/bookings', { params }),
  create: (data) => api.post('/bookings', data),
  update: (id, data) => api.patch(`/bookings/${id}`, data),
}

export const caseAPI = {
  list: (params) => api.get('/cases', { params }),
  get: (id) => api.get(`/cases/${id}`),
  create: (data) => api.post('/cases', data),
  addUpdate: (id, data) => api.post(`/cases/${id}/updates`, data),
  updateStatus: (id, status) => api.patch(`/cases/${id}/status`, { status }),
}

export const paymentAPI = {
  createOrder: (data) => api.post('/payments/create-order', data),
  verify: (data) => api.post('/payments/verify', data),
  walletTopup: (amount) => api.post('/payments/wallet/topup', { amount }),
  walletVerify: (data) => api.post('/payments/wallet/verify', data),
  history: (params) => api.get('/payments/history', { params }),
}

export const walletAPI = {
  balance: () => api.get('/wallet/balance'),
  transactions: (params) => api.get('/wallet/transactions', { params }),
  debit: (data) => api.post('/wallet/debit', data),
}

export const chatAPI = {
  getMessages: (consultationId) => api.get(`/chat/messages/${consultationId}`),
  conversations: () => api.get('/chat/conversations'),
}

export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  analyzeDocument: (data) => api.post('/ai/analyze-document', data),
  matchAdvocate: (data) => api.post('/ai/match-advocate', data),
  caseStrategy: (data) => api.post('/ai/case-strategy', data),
}

export const documentAPI = {
  upload: (formData) => api.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  list: (params) => api.get('/documents', { params }),
  delete: (id) => api.delete(`/documents/${id}`),
}

export const userAPI = {
  profile: () => api.get('/users/profile'),
  update: (data) => api.put('/users/profile', data),
  uploadAvatar: (formData) => api.post('/users/avatar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

export const notificationAPI = {
  list: () => api.get('/notifications'),
  readAll: () => api.patch('/notifications/read-all'),
  read: (id) => api.patch(`/notifications/${id}/read`),
}

export const reviewAPI = {
  byAdvocate: (id) => api.get(`/reviews/advocate/${id}`),
}

export const adminAPI = {
  stats: () => api.get('/admin/stats'),
  users: (params) => api.get('/admin/users', { params }),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data),
  pendingAdvocates: () => api.get('/admin/advocates/pending'),
  verifyAdvocate: (id, data) => api.patch(`/admin/advocates/${id}/verify`, data),
  transactions: (params) => api.get('/admin/transactions', { params }),
}

export default api
