const { Server } = require('socket.io')
const jwt = require('jsonwebtoken')
const { supabaseAdmin } = require('./supabase')
const logger = require('./logger')
const { corsOriginHandler } = require('./origins')

let io

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: corsOriginHandler,
      credentials: true,
    },
    pingTimeout: 60000,
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) return next(new Error('Authentication error'))

      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      socket.userId = decoded.id
      socket.userRole = decoded.role
      next()
    } catch (err) {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.userId}`)

    socket.join(`user:${socket.userId}`)

    socket.on('join:consultation', ({ consultationId }) => {
      socket.join(`consultation:${consultationId}`)
    })

    socket.on('join:case', ({ caseId }) => {
      socket.join(`case:${caseId}`)
    })

    socket.on('message:send', async (data) => {
      try {
        const { consultationId, caseId, receiverId, content, messageType, fileUrl } = data

        const messageData = {
          sender_id: socket.userId,
          receiver_id: receiverId,
          message_type: messageType || 'text',
          content,
          file_url: fileUrl || null,
        }

        if (consultationId) messageData.consultation_id = consultationId
        if (caseId) messageData.case_id = caseId

        const { data: message, error } = await supabaseAdmin
          .from('messages')
          .insert(messageData)
          .select('*, sender:users!sender_id(id, full_name, avatar_url)')
          .single()

        if (error) throw error

        const room = consultationId ? `consultation:${consultationId}` : `case:${caseId}`
        io.to(room).emit('message:new', message)

        io.to(`user:${receiverId}`).emit('notification:new', {
          type: 'chat',
          title: 'New Message',
          body: content?.substring(0, 50),
        })
      } catch (err) {
        socket.emit('error', { message: 'Failed to send message' })
        logger.error('Socket message error:', err)
      }
    })

    socket.on('typing:start', ({ room }) => {
      socket.to(room).emit('typing:user', { userId: socket.userId })
    })

    socket.on('typing:stop', ({ room }) => {
      socket.to(room).emit('typing:stopped', { userId: socket.userId })
    })

    socket.on('advocate:online', async () => {
      if (socket.userRole === 'advocate') {
        await supabaseAdmin
          .from('advocates')
          .update({ is_online: true })
          .eq('user_id', socket.userId)
        io.emit('advocate:status', { userId: socket.userId, online: true })
      }
    })

    socket.on('call:offer', ({ to, offer, consultationId }) => {
      io.to(`user:${to}`).emit('call:incoming', {
        from: socket.userId,
        offer,
        consultationId,
      })
    })

    socket.on('call:answer', ({ to, answer }) => {
      io.to(`user:${to}`).emit('call:answered', { answer })
    })

    socket.on('call:ice-candidate', ({ to, candidate }) => {
      io.to(`user:${to}`).emit('call:ice-candidate', { candidate })
    })

    socket.on('call:end', ({ to, consultationId }) => {
      io.to(`user:${to}`).emit('call:ended', { consultationId })
    })

    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.userId}`)
      if (socket.userRole === 'advocate') {
        await supabaseAdmin
          .from('advocates')
          .update({ is_online: false })
          .eq('user_id', socket.userId)
        io.emit('advocate:status', { userId: socket.userId, online: false })
      }
    })
  })

  return io
}

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized')
  return io
}

module.exports = { initSocket, getIO }
