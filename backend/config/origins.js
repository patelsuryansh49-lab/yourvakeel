const LOCAL_ORIGINS = ['http://localhost:5173', 'http://localhost:3000']

const normalizeOrigin = (value) => value?.trim().replace(/\/$/, '')

const collectOrigins = () => {
  const explicit = [
    process.env.FRONTEND_URL,
    ...(process.env.FRONTEND_URLS || '').split(','),
  ]
    .map(normalizeOrigin)
    .filter(Boolean)

  return [...new Set([...LOCAL_ORIGINS, ...explicit])]
}

const isAllowedOrigin = (origin) => {
  if (!origin) return true

  const normalizedOrigin = normalizeOrigin(origin)
  const allowedOrigins = collectOrigins()

  if (allowedOrigins.includes(normalizedOrigin)) {
    return true
  }

  if (process.env.ALLOW_VERCEL_PREVIEWS === 'true' && /\.vercel\.app$/i.test(new URL(normalizedOrigin).hostname)) {
    return true
  }

  return false
}

const corsOriginHandler = (origin, callback) => {
  if (isAllowedOrigin(origin)) {
    callback(null, true)
    return
  }

  callback(new Error(`Origin not allowed by CORS: ${origin}`))
}

module.exports = {
  collectOrigins,
  corsOriginHandler,
}
