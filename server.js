/**
 * Custom Next.js HTTP server with Socket.IO for live updates.
 * Dev:  npm run dev
 * Prod: npm run start
 */
require('dotenv').config({ path: '.env' })

const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')
const { jwtVerify } = require('jose')

const dev = process.env.NODE_ENV !== 'production'
const hostname = process.env.HOSTNAME || 'localhost'
const port = Number(process.env.PORT || 3000)

const ACCESS_COOKIE = 'me_access'

function accessSecret() {
  const s = process.env.JWT_ACCESS_SECRET
  if (!s) throw new Error('JWT_ACCESS_SECRET is not set')
  return new TextEncoder().encode(s)
}

function parseCookies(header = '') {
  const out = {}
  for (const part of String(header).split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const k = part.slice(0, i).trim()
    const v = part.slice(i + 1).trim()
    if (k) out[k] = decodeURIComponent(v)
  }
  return out
}

async function userIdFromSocket(socket) {
  const cookies = parseCookies(socket.handshake.headers.cookie || '')
  const token = cookies[ACCESS_COOKIE]
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, accessSecret(), {
      algorithms: ['HS256'],
    })
    return payload.sub || null
  } catch {
    return null
  }
}

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true)
      await handle(req, res, parsedUrl)
    } catch (err) {
      console.error('[server] request error', err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  const io = new Server(httpServer, {
    path: '/socket.io',
    addTrailingSlash: false,
    cors: {
      origin: true,
      credentials: true,
    },
  })

  global.__meIo = io

  io.use(async (socket, nextFn) => {
    const userId = await userIdFromSocket(socket)
    if (!userId) {
      return nextFn(new Error('unauthorized'))
    }
    socket.data.userId = String(userId)
    nextFn()
  })

  io.on('connection', (socket) => {
    const userId = socket.data.userId
    const room = `user:${userId}`
    socket.join(room)

    socket.emit('ready', {
      userId,
      at: new Date().toISOString(),
    })

    socket.on('ping', () => {
      socket.emit('pong', { at: new Date().toISOString() })
    })

    // Client can ask server to ack presence after silent token refresh
    socket.on('auth:rebind', async () => {
      const nextUser = await userIdFromSocket(socket)
      if (!nextUser || nextUser !== userId) {
        socket.disconnect(true)
        return
      }
      socket.emit('auth:ok', { userId, at: new Date().toISOString() })
    })
  })

  httpServer.listen(port, () => {
    console.log(
      `> Ready on http://${hostname}:${port} (Socket.IO path /socket.io)`,
    )
  })
})
