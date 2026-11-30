/**
 * GoDaddy / container boot helper.
 * Ensures dependencies (and a production build) exist before starting server.js.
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

if (!hasModule('next') || !hasModule('socket.io') || !hasModule('jose')) {
  console.log('[boot] dependencies missing — installing…')
  run('npm', ['install', '--no-audit', '--no-fund'])
}

const isProd = process.env.NODE_ENV === 'production'
const nextDir = path.join(root, '.next')
if (isProd && !fs.existsSync(nextDir)) {
  console.log('[boot] .next missing — building…')
  run('npx', ['next', 'build'])
}

run('node', ['server.js'])
