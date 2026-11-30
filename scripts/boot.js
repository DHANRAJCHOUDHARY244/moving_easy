/**
 * Hosted / container boot helper (GoDaddy, Airo preview, Docker).
 * - Uses a writable npm cache
 * - Installs deps if missing
 * - Forces production + webpack build on restricted hosts (Turbopack port bind is denied)
 */
const { spawnSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const os = require('os')

const root = path.resolve(__dirname, '..')
const cacheDir =
  process.env.npm_config_cache ||
  process.env.NPM_CONFIG_CACHE ||
  path.join(os.tmpdir(), 'npm-cache')

process.env.npm_config_cache = cacheDir
process.env.NPM_CONFIG_CACHE = cacheDir

function isHostedContainer() {
  if (process.env.LOCAL_DEV === '1') return false
  if (process.env.FORCE_PROD === '1') return true
  if (fs.existsSync('/.dockerenv')) return true
  const h = String(process.env.HOSTNAME || '')
  // Docker short IDs like 46ce39a20b5f
  if (/^[a-f0-9]{12}$/i.test(h)) return true
  if (/airoapp|godaddy|c37\.airo/i.test(h)) return true
  if (process.env.AIRO_PREVIEW === '1') return true
  return false
}

function hasModule(name) {
  try {
    require.resolve(name, { paths: [root] })
    return true
  } catch {
    return false
  }
}

function run(cmd, args) {
  console.log(`[boot] ${cmd} ${args.join(' ')}`)
  const result = spawnSync(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    shell: process.platform === 'win32',
  })
  if (result.status !== 0) {
    process.exit(result.status || 1)
  }
}

try {
  fs.mkdirSync(cacheDir, { recursive: true })
} catch {
  /* ignore */
}

if (!fs.existsSync(path.join(root, 'package.json'))) {
  console.error('[boot] package.json missing in', root)
  process.exit(1)
}

const hosted = isHostedContainer()
if (hosted) {
  process.env.NODE_ENV = 'production'
  process.env.NEXT_WEBPACK = '1'
  console.log('[boot] hosted container detected — production + webpack')
}

if (!hasModule('next') || !hasModule('socket.io') || !hasModule('jose')) {
  console.log('[boot] dependencies missing — installing…')
  run('npm', ['install', '--no-audit', '--no-fund'])
}

const isProd = process.env.NODE_ENV === 'production'
const nextDir = path.join(root, '.next')
if (isProd && !fs.existsSync(path.join(nextDir, 'BUILD_ID'))) {
  console.log('[boot] .next missing — building with webpack…')
  run('npx', ['next', 'build', '--webpack'])
}

run('node', ['server.js'])
