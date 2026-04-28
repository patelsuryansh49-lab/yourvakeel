import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getAIGreeting } from '../utils/i18n'

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      advocate: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      setAuth: (user, advocate, accessToken, refreshToken) =>
        set({ user, advocate, accessToken, refreshToken, isAuthenticated: true }),

      updateUser: (updates) =>
        set((state) => ({ user: { ...state.user, ...updates } })),

      updateAdvocate: (updates) =>
        set((state) => ({ advocate: state.advocate ? { ...state.advocate, ...updates } : updates })),

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      logout: () =>
        set({ user: null, advocate: null, accessToken: null, refreshToken: null, isAuthenticated: false }),

      isAdvocate: () => get().user?.role === 'advocate',
      isAdmin: () => get().user?.role === 'admin',
      isClient: () => get().user?.role === 'client',
    }),
    {
      name: 'yourvakeel-auth',
      partialize: (state) => ({
        user: state.user,
        advocate: state.advocate,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

export const useLanguageStore = create(
  persist(
    (set) => ({
      language: 'en',
      setLanguage: (language) => set({ language }),
    }),
    {
      name: 'yourvakeel-language',
    }
  )
)

export const useUIStore = create((set) => ({
  sidebarOpen: false,
  notificationsOpen: false,
  aiChatOpen: false,
  unreadNotifications: 0,
  unreadMessages: 0,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  closeSidebar: () => set({ sidebarOpen: false }),
  toggleNotifications: () => set((state) => ({ notificationsOpen: !state.notificationsOpen })),
  toggleAIChat: () => set((state) => ({ aiChatOpen: !state.aiChatOpen })),
  closeAIChat: () => set({ aiChatOpen: false }),
  setUnreadNotifications: (count) => set({ unreadNotifications: count }),
  setUnreadMessages: (count) => set({ unreadMessages: count }),
  decrementNotifications: () => set((state) => ({ unreadNotifications: Math.max(0, state.unreadNotifications - 1) })),
}))

export const useChatStore = create((set) => ({
  activeConsultation: null,
  messages: {},
  typingUsers: {},

  setActiveConsultation: (consultation) => set({ activeConsultation: consultation }),

  addMessage: (consultationId, message) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [consultationId]: [...(state.messages[consultationId] || []), message],
      },
    })),

  setMessages: (consultationId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [consultationId]: messages },
    })),

  setTyping: (consultationId, userId, isTyping) =>
    set((state) => ({
      typingUsers: {
        ...state.typingUsers,
        [consultationId]: isTyping
          ? { ...state.typingUsers[consultationId], [userId]: true }
          : Object.fromEntries(
              Object.entries(state.typingUsers[consultationId] || {}).filter(([key]) => key !== userId)
            ),
      },
    })),
}))

export const useAIStore = create((set) => ({
  sessionId: `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
  messages: [
    {
      role: 'assistant',
      content: getAIGreeting(useLanguageStore.getState().language),
      timestamp: new Date().toISOString(),
    },
  ],
  isLoading: false,
  suggestedAdvocates: [],
  category: null,

  addUserMessage: (content) =>
    set((state) => ({
      messages: [...state.messages, { role: 'user', content, timestamp: new Date().toISOString() }],
    })),

  addAIMessage: (content, category, advocates) =>
    set((state) => ({
      messages: [...state.messages, { role: 'assistant', content, timestamp: new Date().toISOString() }],
      suggestedAdvocates: advocates || [],
      category: category || state.category,
      isLoading: false,
    })),

  setLoading: (isLoading) => set({ isLoading }),

  resetSession: () =>
    set({
      sessionId: `session_${Date.now()}`,
      messages: [
        {
          role: 'assistant',
          content: getAIGreeting(useLanguageStore.getState().language),
          timestamp: new Date().toISOString(),
        },
      ],
      suggestedAdvocates: [],
      category: null,
    }),
}))
