import { spawn } from 'node:child_process'
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'

/** Route prefix owned by the Bob studio panel. */
export const PREFIX = '/bob-studio'

const MAX_FILES = 60
const SCAN_LIMIT = 500
const KINDS = {
  '.png': 'image',
  '.jpg': 'image',
  '.jpeg': 'image',
  '.webp': 'image',
  '.gif': 'image',
  '.glb': 'model',
  '.stl': 'model',
  '.3mf': 'model',
}
const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.glb': 'model/gltf-binary',
  '.stl': 'model/stl',
  '.3mf': 'model/3mf',
}

const DOCKER_CACHE_MS = 4000
let dockerCache = { at: 0, promise: null }

function isLoopback(req) {
  const address = req.socket?.remoteAddress
  if (address === undefined) return true
  return address === '127.0.0.1' || address === '::1' || address === '::ffff:127.0.0.1' || address.startsWith('127.')
}

function isSameOrigin(req) {
  const origin = req.headers.origin
  if (typeof origin !== 'string' || origin === '') return true
  const host = req.headers.host
  if (typeof host !== 'string' || host === '') return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function sendJson(res, status, payload) {
  if (res.writableEnded || res.destroyed) return
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  res.end(body)
}

function fail(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, ...(message ? { message } : {}) } })
}

function checkDocker() {
  const now = Date.now()
  if (dockerCache.promise !== null && now - dockerCache.at < DOCKER_CACHE_MS) return dockerCache.promise
  const promise = new Promise((resolve) => {
    let child
    try {
      child = spawn('docker', ['version', '--format', '{{.Server.Version}}'], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    } catch (error) {
      resolve({ running: false, reason: error && error.code === 'ENOENT' ? 'not-installed' : 'error' })
      return
    }
    let stdout = ''
    let settled = false
    function finish(value) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve(value)
    }
    const timer = setTimeout(() => {
      try {
        child.kill()
      } catch {
        // The process may already have exited.
      }
      finish({ running: false, reason: 'error' })
    }, 5000)
    child.stdout.on('data', (chunk) => {
      stdout += chunk
      if (stdout.length > 2000) stdout = stdout.slice(-2000)
    })
    child.stderr.on('data', () => {})
    child.on('error', (error) => {
      finish({ running: false, reason: error && error.code === 'ENOENT' ? 'not-installed' : 'error' })
    })
    child.on('close', (code) => {
      if (code === 0) finish({ running: true, version: stdout.trim() })
      else finish({ running: false, reason: 'not-running' })
    })
  })
  dockerCache = { at: now, promise }
  return promise
}

async function scanFiles(outDir) {
  const found = []
  let stopped = false

  async function walk(dir, depth) {
    if (stopped) return
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (stopped) return
      if (entry.name.startsWith('.')) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (depth > 0) await walk(full, depth - 1)
        continue
      }
      if (!entry.isFile()) continue
      const ext = extname(entry.name).toLowerCase()
      const kind = KINDS[ext]
      if (!kind) continue
      if (found.length >= SCAN_LIMIT) {
        stopped = true
        return
      }
      let info
      try {
        info = await stat(full)
      } catch {
        continue
      }
      const name = relative(outDir, full).split(sep).join('/')
      const mtime = Math.round(info.mtimeMs)
      found.push({
        name,
        kind,
        ext: ext.slice(1),
        size: info.size,
        mtime,
        url: `${PREFIX}/file?path=${encodeURIComponent(name)}&v=${mtime}`,
      })
    }
  }

  await walk(outDir, 2)
  found.sort((a, b) => b.mtime - a.mtime)
  return {
    files: found.slice(0, MAX_FILES),
    total: found.length,
    truncated: stopped || found.length > MAX_FILES,
  }
}

function isInside(root, target) {
  const rel = relative(root, target)
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
}

function fileResponse(req, res, outDir, url) {
  const raw = url.searchParams.get('path')
  if (typeof raw !== 'string' || raw === '') return fail(res, 400, 'BAD_REQUEST', '缺少 path')
  const ext = extname(raw).toLowerCase()
  if (MIME[ext] === undefined) return fail(res, 404, 'NOT_FOUND', '文件类型不支持')
  let realOut
  let realTarget
  try {
    realOut = realpathSync(outDir)
    realTarget = realpathSync(resolve(outDir, raw))
  } catch {
    return fail(res, 404, 'NOT_FOUND', '文件不存在')
  }
  if (!isInside(realOut, realTarget)) return fail(res, 403, 'FORBIDDEN', '文件不在输出目录中')
  let stat
  try {
    stat = statSync(realTarget)
  } catch {
    return fail(res, 404, 'NOT_FOUND', '文件不存在')
  }
  if (!stat.isFile()) return fail(res, 404, 'NOT_FOUND', '文件不存在')
  res.writeHead(200, {
    'content-type': MIME[ext],
    'content-length': stat.size,
    'cache-control': 'no-store',
    'content-disposition': `inline; filename="${encodeURIComponent(realTarget.split(/[\\/]/).pop() || 'file')}"`,
  })
  if ((req.method || 'GET').toUpperCase() === 'HEAD') {
    res.end()
    return
  }
  createReadStream(realTarget)
    .on('error', () => {
      if (!res.writableEnded) res.destroy()
    })
    .pipe(res)
}

function customBobExists(value) {
  if (typeof value !== 'string' || value === '') return false
  if (/[\\/]/.test(value) || /^[A-Za-z]:/.test(value)) return existsSync(value)
  const windows = process.platform === 'win32'
  const splitPattern = windows ? ';' : ':'
  const extensions = windows ? String(process.env.PATHEXT || '.COM;.EXE;.BAT;.CMD').split(';').filter(Boolean) : ['']
  const hasExtension = extname(value) !== ''
  for (const rawDir of String(process.env.PATH || '').split(splitPattern)) {
    const dir = rawDir.replace(/^"|"$/g, '')
    if (dir === '') continue
    for (const extension of extensions) {
      if (existsSync(join(dir, hasExtension ? value : value + extension))) return true
    }
  }
  return false
}

export function createStudioRoutes({ outDir, config, python, pythonVersion, bob, bobMode, bobVersion }) {
  const mode =
    bobMode ||
    (config?.bob ? 'custom' : process.platform === 'linux' && process.arch === 'x64' ? 'native' : 'docker')
  const customPath = mode === 'custom' ? String(bob ?? config?.bob ?? '') : ''

  async function runtime() {
    if (mode === 'custom') {
      if (!customBobExists(customPath)) {
        return { mode: 'custom', ready: false, reason: 'custom-missing', detail: '找不到自定义 Bob 可执行文件' }
      }
      return { mode: 'custom', ready: true, detail: '使用配置的 Bob 可执行文件' }
    }
    if (mode === 'native') {
      return { mode: 'native', ready: true, detail: `内置 Bob ${bobVersion || '1.1.1'}，Linux 原生运行` }
    }
    if (mode === 'system') {
      if (!bob || !existsSync(String(bob))) {
        return { mode: 'system', ready: false, reason: 'system-missing', detail: '找不到自动发现的本机 Bob' }
      }
      return { mode: 'system', ready: true, detail: '自动发现的本机 Bob' }
    }
    const docker = await checkDocker()
    return {
      mode: 'docker',
      ready: docker.running,
      detail: docker.running ? `Docker ${docker.version || ''}`.trim() : '需要 Docker Desktop 正在运行',
      docker,
    }
  }

  return async function handle(req, res) {
    try {
      if (!isLoopback(req)) return fail(res, 403, 'NOT_LOOPBACK', '仅允许本机访问')
      if (!isSameOrigin(req)) return fail(res, 403, 'BAD_ORIGIN', '跨站请求被拒绝')
      const method = (req.method || 'GET').toUpperCase()
      if (method !== 'GET' && method !== 'HEAD') return fail(res, 405, 'METHOD_NOT_ALLOWED', '只支持 GET')
      const url = new URL(req.url ?? '/', 'http://localhost')
      const pathname = url.pathname.startsWith(PREFIX) ? url.pathname.slice(PREFIX.length) || '/' : url.pathname
      if (pathname === '/status') {
        const runtimeState = await runtime()
        return sendJson(res, 200, {
          ok: true,
          bobVersion: bobVersion || null,
          outputDir: outDir,
          platform: `${process.platform}-${process.arch}`,
          python: { command: python.command, version: pythonVersion || null },
          runtime: runtimeState,
        })
      }
      if (pathname === '/files') {
        const listing = await scanFiles(outDir)
        return sendJson(res, 200, { ok: true, outputDir: outDir, ...listing })
      }
      if (pathname === '/file') return fileResponse(req, res, outDir, url)
      return fail(res, 404, 'NOT_FOUND', '未知接口')
    } catch (error) {
      return fail(res, 500, 'INTERNAL_ERROR', error instanceof Error ? error.message : String(error))
    }
  }
}
