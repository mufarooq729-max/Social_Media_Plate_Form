import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useStore = create(
  persist(
    (set, get) => ({
      // Auth state
      user: null,
      token: null,
      isAuthenticated: false,
      
      // Theme state
      theme: 'dark-purple',
      
      // Actions
      setUser: (user) => set({ user, isAuthenticated: true }),
      setToken: (token) => set({ token }),
      logout: () => set({ 
        user: null, 
        token: null, 
        isAuthenticated: false 
      }),
      setTheme: (theme) => {
        document.documentElement.setAttribute('data-theme', 
          theme === 'dark-purple' ? '' : theme)
        set({ theme })
      },
      
      // Notifications
      unreadCount: 0,
      setUnreadCount: (count) => set({ unreadCount: count }),
    }),
    {
      name: 'social-media-store',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token,
        isAuthenticated: state.isAuthenticated,
        theme: state.theme
      }),
    }
  )
)

export default useStore
