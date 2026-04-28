import { io } from 'socket.io-client'
import { useAuthStore, useChatStore, useUIStore } from '../store'
import toast from 'react-hot-toast'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

let socket = null

export const connectSocket = () => {
  const token = useAuthStore.getState().accessToken
  if (!token || socket?.connected) return

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  })

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id)
  })

  socket.on('disconnect', () => {
    console.log('Socket disconnected')
  })

  socket.on('message:new', (message) => {
    const { activeConsultation, addMessage } = useChatStore.getState()
    if (message.consultation_id) {
      addMessage(message.consultation_id, message)
      if (message.consultation_id !== activeConsultation?.id) {
        useUIStore.getState().setUnreadMessages(
          useUIStore.getState().unreadMessages + 1
        )
      }
    }
  })

  socket.on('typing:user', ({ userId }) => {
    // handled per-component
  })

  socket.on('notification:new', (notification) => {
    useUIStore.getState().setUnreadNotifications(
      useUIStore.getState().unreadNotifications + 1
    )
    toast(notification.body, { icon: '🔔' })
  })

  socket.on('payment:success', ({ amount }) => {
    toast.success(`Payment of ₹${amount} confirmed!`)
  })

  socket.on('advocate:status', ({ userId, online }) => {
    // Advocate online status updates
  })

  socket.on('call:incoming', (data) => {
    // Handled by call component
    window.dispatchEvent(new CustomEvent('incoming-call', { detail: data }))
  })

  socket.on('call:answered', (data) => {
    window.dispatchEvent(new CustomEvent('call-answered', { detail: data }))
  })

  socket.on('call:ice-candidate', (data) => {
    window.dispatchEvent(new CustomEvent('ice-candidate', { detail: data }))
  })

  socket.on('call:ended', () => {
    window.dispatchEvent(new CustomEvent('call-ended'))
  })

  return socket
}

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

export const getSocket = () => socket

export const joinConsultation = (consultationId) => {
  socket?.emit('join:consultation', { consultationId })
}

export const sendMessage = (data) => {
  socket?.emit('message:send', data)
}

export const emitTypingStart = (room) => {
  socket?.emit('typing:start', { room })
}

export const emitTypingStop = (room) => {
  socket?.emit('typing:stop', { room })
}

export const sendCallOffer = (to, offer, consultationId) => {
  socket?.emit('call:offer', { to, offer, consultationId })
}

export const sendCallAnswer = (to, answer) => {
  socket?.emit('call:answer', { to, answer })
}

export const sendIceCandidate = (to, candidate) => {
  socket?.emit('call:ice-candidate', { to, candidate })
}

export const endCall = (to, consultationId) => {
  socket?.emit('call:end', { to, consultationId })
}

export const setAdvocateOnline = () => {
  socket?.emit('advocate:online')
}
