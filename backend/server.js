const express = require('express')
const http = require('http')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
require('dotenv').config()

const { initSocket } = require('./config/socket')
const logger = require('./config/logger')
const { corsOriginHandler, collectOrigins } = require('./config/origins')

const authRoutes = require('./routes/auth')
const userRoutes = require('./routes/users')
const advocateRoutes = require('./routes/advocates')
const consultationRoutes = require('./routes/consultations')
const bookingRoutes = require('./routes/bookings')
const caseRoutes = require('./routes/cases')
const paymentRoutes = require('./routes/payments')
const chatRoutes = require('./routes/chat')
const aiRoutes = require('./routes/ai')
const documentRoutes = require('./routes/documents')
const reviewRoutes = require('./routes/reviews')
const adminRoutes = require('./routes/admin')
const notificationRoutes = require('./routes/notifications')
const walletRoutes = require('./routes/wallet')

const app = express()
const server = http.createServer(app)

initSocket(server)

app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false,
}))

app.use(cors({
  origin: corsOriginHandler,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-refresh-token'],
}))

app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) },
}))

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many auth attempts, please try again later.' },
})

app.use('/api/', globalLimiter)
app.use('/api/auth', authLimiter)

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'yourvakeel API',
    version: '1.0.0',
  })
})

app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/advocates', advocateRoutes)
app.use('/api/consultations', consultationRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/cases', caseRoutes)
app.use('/api/payments', paymentRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/documents', documentRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/wallet', walletRoutes)

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

app.use((err, req, res, next) => {
  logger.error(`Error: ${err.message}`, { stack: err.stack })

  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message })
  }
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({ error: 'Invalid token' })
  }
  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Token expired' })
  }

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  })
})

const PORT = process.env.PORT || 5000

server.listen(PORT, () => {
  logger.info(`yourvakeel server running on port ${PORT}`)
  logger.info(`Environment: ${process.env.NODE_ENV}`)
  logger.info(`Allowed origins: ${collectOrigins().join(', ')}`)
})

module.exports = { app, server }
