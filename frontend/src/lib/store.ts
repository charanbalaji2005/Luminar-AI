import { create } from 'zustand'

interface User {
  id: string
  name: string
  email: string
  projects_count: number
}

interface AuthStore {
  user: User | null
  token: string | null
  isLoading: boolean
  setAuth: (user: User, token: string) => void
  logout: () => void
  loadFromStorage: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  token: null,
  isLoading: true,

  setAuth: (user, token) => {
    localStorage.setItem('access_token', token)
    localStorage.setItem('user', JSON.stringify(user))
    set({ user, token, isLoading: false })
  },

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('user')
    set({ user: null, token: null, isLoading: false })
  },

  loadFromStorage: () => {
    try {
      const token = localStorage.getItem('access_token')
      const userStr = localStorage.getItem('user')
      if (token && userStr) {
        const user = JSON.parse(userStr)
        set({ user, token, isLoading: false })
      } else {
        set({ isLoading: false })
      }
    } catch {
      set({ isLoading: false })
    }
  },
}))
