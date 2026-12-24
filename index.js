import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStudioRoutes, PREFIX } from './studio-server.js'

export const name = 'dsh-bob-studio'
export const inject = ['mcpManager', 'webServer']

const ROOT = dirname(fileURLToPath(import.meta.url))
const WINDOWS = process.platform === 'win32'
const BUNDLED_BOB_VERSION = '1.1.1'

function expandHome(value) {
  if (value === '~') return homedir()
  if (value.startsWith('~/') || value.startsWith('~\\')) return join(homedir(), value.slice(2))
  return value
}

function pythonWorks(command, args) {
  let result
  try {
    result = spawnSync(command, [...args, '--version'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 15000,
    })
  } catch {
    return false
  }
  if (result.error || result.status !== 0) return false
  const text = `${result.stdout || ''}\n${result.stderr || ''}`
  const match = /Python\s+(\d+)\.(\d+)/.exec(text)
  return Boolean(match && (Number(match[1]) > 3 || (Number(match[1]) === 3 && Number(match[2]) >= 8)))
}

function pythonVersionOf(command, args) {
  let result
  try {
    result = spawnSync(command, [...args, '--version'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 15000,
    })
  } catch {
    return null
  }
  const match = /Python\s+\d+\.\d+(?:\.\d+)?/.exec(`${result.stdout || ''}\n${result.stderr || ''}`)
  return match ? match[0] : null
}

function findPython(config) {
  if (config.python) {
    const command = String(config.python)
    const args = Array.isArray(config.pythonArgs) ? config.pythonArgs.map(String) : []
    if (!pythonWorks(command, args)) {
      throw new Error(`Bob 3D 建模无法运行 Python 命令 "${command}"（需要 Python 3.8+）。请在插件配置中设置 python 或 pythonArgs。`)
    }
    return { command, args }
  }
  const candidates = []
  if (process.env.DSH_BOB_PYTHON) candidates.push({ command: process.env.DSH_BOB_PYTHON, args: [] })
  if (WINDOWS) {
    candidates.push({ command: 'py', args: ['-3'] }, { command: 'python', args: [] }, { command: 'python3', args: [] })
  } else {
    candidates.push({ command: 'python3', args: [] }, { command: 'python', args: [] })
  }
  for (const candidate of candidates) {
    if (pythonWorks(candidate.command, candidate.args)) return candidate
  }
  throw new Error('Bob 3D 建模需要 Python 3.8+。请安装 Python 3，或在插件配置中设置 python（必要时设置 pythonArgs）。')
}

function cmdWord(value) {
  const text = String(value).replace(/%/g, '%%')
  return /[\s"&|<>^()]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function shQuote(value) {
  return `'${String(value).replace(/'/g, "'\\''")}'`
}

function dockerLauncher(python) {
  const dir = join(tmpdir(), 'dsh-bob-studio')
  mkdirSync(dir, { recursive: true })
  const script = join(ROOT, 'server', 'bob-run.py')
  const stamp = `${process.pid}-${Date.now()}`
  if (WINDOWS) {
    const file = join(dir, `bob-${stamp}.cmd`)
    const line = [cmdWord(python.command), ...python.args.map(cmdWord), cmdWord(script), '%*'].join(' ')
    writeFileSync(file, `@echo off\r\n${line}\r\n`, 'ascii')
    return file
  }
  const file = join(dir, `bob-${stamp}.sh`)
  const line = [python.command, ...python.args, script].map(shQuote).join(' ')
  writeFileSync(file, `#!/bin/sh\nexec ${line} "$@"\n`, 'utf8')
  chmodSync(file, 0o755)
  return file
}

function bobVersionOf(command) {
  const text = String(command)
  if (WINDOWS && /\.(cmd|bat)$/i.test(text)) return null
  let result
  try {
    result = spawnSync(text, ['version'], {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10000,
    })
  } catch {
    return null
  }
  if (result.error || result.status !== 0) return null
  const match = /\bbob\s+(\d+\.\d+(?:\.\d+)?(?:[-+][0-9A-Za-z.-]+)?)/i.exec(`${result.stdout || ''}\n${result.stderr || ''}`)
  return match ? match[1] : null
}

function installedBob() {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return null
  const path = join(homedir(), '.local', 'bin', process.platform === 'win32' ? 'bob.exe' : 'bob')
  if (!existsSync(path)) return null
  const version = bobVersionOf(path)
  return version ? { path, version } : null
}

function resolveBobSelection(config, python) {
  if (config.bob) {
    const path = expandHome(String(config.bob))
    return { mode: 'custom', path, version: bobVersionOf(path) }
  }
  if (process.platform === 'linux' && process.arch === 'x64') {
    const file = join(ROOT, 'vendor', 'bob-linux-x86_64')
    if (!existsSync(file)) throw new Error('Bob 3D 建模缺少内置的 Bob 二进制文件 vendor/bob-linux-x86_64，请重新安装插件。')
    chmodSync(file, 0o755)
    return { mode: 'native', path: file, version: bobVersionOf(file) || BUNDLED_BOB_VERSION }
  }
  const installed = installedBob()
  if (installed) return { mode: 'system', path: installed.path, version: installed.version }
  return { mode: 'docker', path: dockerLauncher(python), version: BUNDLED_BOB_VERSION }
}

function outputDirectory(config) {
  const dir = expandHome(config.outputDir ? String(config.outputDir) : join(homedir(), 'bob-studio'))
  mkdirSync(dir, { recursive: true })
  return dir
}

export function apply(ctx, config = {}) {
  const python = findPython(config)
  const pythonVersion = pythonVersionOf(python.command, python.args)
  const outDir = outputDirectory(config)
  const bobSelection = resolveBobSelection(config, python)
  const bob = bobSelection.path
  const serverName = config.serverName ? String(config.serverName) : 'bob'
  ctx.mcpManager.register(serverName, {
    transport: 'stdio',
    command: python.command,
    args: [...python.args, join(ROOT, 'server', 'bob-mcp.py')],
    cwd: outDir,
    env: {
      BOB: bob,
      BOB_MCP_DIR: outDir,
      PYTHONUTF8: '1',
    },
    toolCallTimeoutMs: Number(config.toolCallTimeoutMs) || 1200000,
    startupTimeoutMs: Number(config.startupTimeoutMs) || 30000,
  })

  const studioHandler = createStudioRoutes({
    outDir,
    config,
    python,
    pythonVersion,
    bob,
    bobMode: bobSelection.mode,
    bobVersion: bobSelection.version,
  })
  ctx.effect(() => {
    const dispose = ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler: studioHandler })
    return () => {
      if (typeof dispose === 'function') dispose()
    }
  })
}
