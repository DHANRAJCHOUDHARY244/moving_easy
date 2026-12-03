/**
 * Custom Next.js HTTP server.
 * - REST /api/* is proxied by next.config.mjs rewrites → Express (preserves auth cookies)
 * - /socket.io is proxied here → Express (WebSocket upgrade)
 *
 * Dev:  npm run dev
 * Prod: npm run start
 */
try {
  require('dotenv').config({ path: '.env' })
} catch {
  /* dotenv optional */
}

const fs = require('fs')
const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const httpProxy = require('http-proxy')

function isHostedContainer() {
  if (process.env.LOCAL_DEV === '1') return false
  if (process.env.FORCE_PROD === '1') return true
  if (fs.existsSync('/.dockerenv')) return true
  const h = String(process.env.HOSTNAME || '')
  if (/^[a-f0-9]{12}$/i.test(h)) return true
  if (/airoapp|godaddy|c37\.airo/i.test(h)) return true
  return process.env.AIRO_PREVIEW === '1'
}

const hosted = isHostedContainer()
if (hosted && process.env.NODE_ENV !== 'production') {
  process.env.NODE_ENV = 'production'
  console.log('[server] hosted container — forcing NODE_ENV=production')
}

const dev = process.env.NODE_ENV !== 'production'
const hostname =
  process.env.HOST ||
  (dev || process.env.LOCAL_DEV === '1' ? 'localhost' : process.env.HOSTNAME) ||
  'localhost'
const port = Number(process.env.PORT || 3000)
const backendUrl = (
  process.env.BACKEND_URL ||
  process.env.API_PROXY_TARGET ||
  'http://127.0.0.1:4000'
).replace(/\/$/, '')

const useWebpack =
  process.env.NEXT_WEBPACK === '1' ||
  hosted ||
  process.env.NODE_ENV === 'production'

const proxy = httpProxy.createProxyServer({
  target: backendUrl,
  changeOrigin: true,
  xfwd: true,
  ws: true,
})

proxy.on('error', (err, _req, res) => {
  console.error('[proxy]', err.message)
  if (res && !res.headersSent && typeof res.writeHead === 'function') {
    res.writeHead(502, { 'Content-Type': 'text/plain' })
    res.end('Bad gateway')
  } else if (_req?.socket && !_req.socket.destroyed) {
    _req.socket.destroy()
  }
})

function isSocketPath(pathname) {
  return pathname === '/socket.io' || pathname.startsWith('/socket.io/')
}

const app = next({
  dev,
  hostname,
  port,
  ...(useWebpack ? { webpack: true } : {}),
})
const handle = app.getRequestHandler()

if (useWebpack) {
  console.log('[server] bundler=webpack (Turbopack disabled for this host)')
}

app.prepare().then(() => {
  const upgradeHandler =
    typeof app.getUpgradeHandler === 'function' ? app.getUpgradeHandler() : null

  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    const pathname = parsedUrl.pathname || '/'

    // Only Socket.IO HTTP long-polling — REST /api goes through Next rewrites
    if (isSocketPath(pathname)) {
      proxy.web(req, res, { target: backendUrl })
      return
    }

    handle(req, res, parsedUrl).catch((err) => {
      console.error('[server] request error', err)
      res.statusCode = 500
      res.end('internal server error')
    })
  })

  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = parse(req.url).pathname || '/'

    if (isSocketPath(pathname)) {
      proxy.ws(req, socket, head, { target: backendUrl })
      return
    }

    if (upgradeHandler) {
      upgradeHandler(req, socket, head)
    }
  })

  httpServer.listen(port, () => {
    console.log(
      `> Ready on http://${hostname}:${port} (api rewrite + socket → ${backendUrl})`,
    )
  })
})
