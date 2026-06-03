#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'

const INSTALL_TIMEOUT_MS = Number(process.env.KIOSK_NODE_DEPS_TIMEOUT_MS || 20 * 60 * 1000)
const RETRY_DELAYS_MS = [0, 2000, 7000]
const REQUIRED_FILES = ['package.json', 'pnpm-lock.yaml']
const MANIFEST_FILES = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', '.npmrc']

const appRoot = resolve(process.env.KIOSK_ROOT || process.cwd())
const bootstrapDir = join(appRoot, '.bootstrap')
const statePath = join(bootstrapDir, 'node-deps-state.json')

function log(message) {
  console.log(`[first-run-install] ${message}`)
}

function warn(message) {
  console.warn(`[first-run-install] ${message}`)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function readText(path) {
  return readFile(path, 'utf8')
}

function requireFile(name) {
  const path = join(appRoot, name)
  if (!existsSync(path)) {
    throw new Error(`Missing required dependency manifest: ${name}`)
  }
  return path
}

function validateLockfile(content) {
  if (!content.includes('lockfileVersion:')) {
    throw new Error('pnpm-lock.yaml is missing lockfileVersion')
  }

  if (!content.includes('integrity: sha512-')) {
    throw new Error('pnpm-lock.yaml is missing package integrity checksums')
  }
}

async function getManifestHash() {
  const hash = createHash('sha256')

  for (const name of REQUIRED_FILES) {
    requireFile(name)
  }

  for (const name of MANIFEST_FILES) {
    const path = join(appRoot, name)
    if (!existsSync(path)) continue

    const content = await readText(path)
    if (name === 'pnpm-lock.yaml') {
      validateLockfile(content)
    }

    hash.update(name)
    hash.update('\0')
    hash.update(content)
    hash.update('\0')
  }

  return hash.digest('hex')
}

async function readState() {
  try {
    return JSON.parse(await readText(statePath))
  } catch {
    return null
  }
}

function hasInstalledNodeModules() {
  return existsSync(join(appRoot, 'node_modules'))
    && existsSync(join(appRoot, 'node_modules', '.modules.yaml'))
}

async function dependenciesAreCurrent(manifestHash) {
  if (!hasInstalledNodeModules()) return false

  const state = await readState()
  return state?.manifestHash === manifestHash
}

function getPackageManagerVersion() {
  try {
    const packageJson = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8'))
    const value = typeof packageJson.packageManager === 'string' ? packageJson.packageManager : ''
    const match = value.match(/^pnpm@(\d+\.\d+\.\d+(?:[-+][\w.-]+)?)$/)
    return match ? match[1] : '11.4.0'
  } catch {
    return '11.4.0'
  }
}

function getBundledTool(name) {
  const nodeDir = dirname(process.execPath)
  const fileName = process.platform === 'win32' ? `${name}.cmd` : name
  const candidate = join(nodeDir, fileName)
  return existsSync(candidate) ? candidate : null
}

function quoteWindowsArg(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`
}

function normalizeWindowsWorkingDirectory(cwd) {
  return cwd.replace(/^[A-Za-z]:\\Mac\\(.+)$/i, '\\\\Mac\\$1')
}

function getWindowsCommand(command, args, cwd) {
  const windowsCwd = normalizeWindowsWorkingDirectory(cwd)
  const commandLine = [
    'pushd',
    quoteWindowsArg(windowsCwd),
    '&&',
    quoteWindowsArg(command),
    ...args.map(quoteWindowsArg),
  ].join(' ')

  return {
    command: 'cmd.exe',
    args: ['/d', '/s', '/c', commandLine],
    cwd: process.env.SystemRoot || 'C:\\Windows',
  }
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const cwd = options.cwd || appRoot
    const commandConfig = process.platform === 'win32'
      ? getWindowsCommand(command, args, cwd)
      : { command, args, cwd }
    const child = spawn(commandConfig.command, commandConfig.args, {
      cwd: commandConfig.cwd,
      env: options.env || process.env,
      shell: false,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    let finished = false
    const timer = setTimeout(() => {
      if (finished) return
      finished = true
      warn(`Command timed out after ${Math.round(INSTALL_TIMEOUT_MS / 1000)}s: ${basename(command)}`)
      killProcessTree(child)
      reject(new Error(`Dependency installation timed out while running ${basename(command)}`))
    }, options.timeoutMs || INSTALL_TIMEOUT_MS)

    child.stdout.on('data', chunk => process.stdout.write(chunk))
    child.stderr.on('data', chunk => process.stderr.write(chunk))
    child.on('error', error => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      reject(error)
    })
    child.on('exit', code => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(`${basename(command)} exited with code ${code}`))
      }
    })
  })
}

function killProcessTree(child) {
  if (!child.pid) return

  if (process.platform === 'win32') {
    spawn('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })
    return
  }

  child.kill('SIGTERM')
}

function getInstallEnv() {
  return {
    ...process.env,
    CI: 'true',
    COREPACK_ENABLE_DOWNLOAD_PROMPT: '0',
    COREPACK_HOME: join(bootstrapDir, 'corepack'),
    PNPM_HOME: join(bootstrapDir, 'pnpm-home'),
    npm_config_script_shell: process.platform === 'win32' ? 'powershell.exe' : process.env.npm_config_script_shell,
    NPM_CONFIG_SCRIPT_SHELL: process.platform === 'win32' ? 'powershell.exe' : process.env.NPM_CONFIG_SCRIPT_SHELL,
    npm_config_cache: join(bootstrapDir, 'npm-cache'),
    NPM_CONFIG_CACHE: join(bootstrapDir, 'npm-cache'),
  }
}

async function runPnpmInstall() {
  const pnpmArgs = ['install', '--prod', '--frozen-lockfile']
  const env = getInstallEnv()
  const bundledPnpm = getBundledTool('pnpm')
  if (bundledPnpm) {
    log('Installing production Node dependencies with bundled pnpm...')
    await runCommand(bundledPnpm, pnpmArgs, { env })
    return
  }

  const corepack = getBundledTool('corepack')
  if (corepack) {
    const pnpmVersion = getPackageManagerVersion()
    try {
      log(`Preparing pnpm@${pnpmVersion} with bundled Corepack...`)
      await runCommand(corepack, ['prepare', `pnpm@${pnpmVersion}`, '--activate'], { env })
      log('Installing production Node dependencies with Corepack pnpm...')
      await runCommand(corepack, ['pnpm', ...pnpmArgs], { env })
      return
    } catch (error) {
      warn(`Corepack pnpm failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const npm = getBundledTool('npm')
  if (!npm) {
    throw new Error('Bundled Node runtime does not include pnpm, corepack, or npm')
  }

  const pnpmVersion = getPackageManagerVersion()
  const portablePnpmRoot = join(bootstrapDir, 'portable-pnpm')
  const portablePnpmCli = join(portablePnpmRoot, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs')
  log(`Installing portable pnpm@${pnpmVersion} with bundled npm...`)
  await runCommand(npm, ['install', '--prefix', portablePnpmRoot, `pnpm@${pnpmVersion}`], { env })
  log('Installing production Node dependencies with portable pnpm...')
  await runCommand(process.execPath, [portablePnpmCli, ...pnpmArgs], { env })
}

async function writeInstallState(manifestHash) {
  await mkdir(dirname(statePath), { recursive: true })
  await writeFile(statePath, `${JSON.stringify({
    manifestHash,
    installedAt: new Date().toISOString(),
  }, null, 2)}\n`, 'utf8')
}

async function installWithRetries(manifestHash) {
  let lastError = null

  for (let index = 0; index < RETRY_DELAYS_MS.length; index++) {
    const delayMs = RETRY_DELAYS_MS[index]
    if (delayMs > 0) {
      log(`Retrying dependency install in ${Math.round(delayMs / 1000)}s...`)
      await sleep(delayMs)
    }

    try {
      log(`Dependency install attempt ${index + 1} of ${RETRY_DELAYS_MS.length}`)
      await runPnpmInstall()
      if (!hasInstalledNodeModules()) {
        throw new Error('Dependency install completed but node_modules was not created')
      }
      await writeInstallState(manifestHash)
      return
    } catch (error) {
      lastError = error
      warn(error instanceof Error ? error.message : String(error))
    }
  }

  throw lastError || new Error('Dependency install failed')
}

async function main() {
  log(`App root: ${appRoot}`)
  await mkdir(bootstrapDir, { recursive: true })
  const manifestHash = await getManifestHash()
  log(`Dependency manifest sha256: ${manifestHash}`)

  if (await dependenciesAreCurrent(manifestHash)) {
    log('Production Node dependencies are already current.')
    return
  }

  log('Production Node dependencies are missing or stale.')
  await installWithRetries(manifestHash)
  log('Production Node dependencies are ready.')
}

main().catch(error => {
  console.error(`[first-run-install] ${error instanceof Error ? error.message : String(error)}`)
  console.error('[first-run-install] Check network access and rerun the kiosk launcher.')
  process.exitCode = 1
})
