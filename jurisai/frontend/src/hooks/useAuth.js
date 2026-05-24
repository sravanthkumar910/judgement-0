import { create } from 'zustand'
import { authAPI } from '../services/api'

export const useAuthStore = create((set, get) => ({
  user:    null,
  token:   localStorage.getItem('jurisai_token') || null,
  loading: false,

  login: async (username, password) => {
    set({ loading: true })
    const { data } = await authAPI.login(username, password)
    localStorage.setItem('jurisai_token', data.access_token)
    set({ token: data.access_token, user: data.user, loading: false })
  },

  register: async (formData) => {
    set({ loading: true })
    const { data } = await authAPI.register(formData)
    localStorage.setItem('jurisai_token', data.access_token)
    set({ token: data.access_token, user: data.user, loading: false })
  },

  logout: () => {
    localStorage.removeItem('jurisai_token')
    set({ token: null, user: null })
  },

  fetchMe: async () => {
    if (!get().token) return
    try {
      const { data } = await authAPI.me()
      set({ user: data })
    } catch {
      get().logout()
    }
  },
}))
