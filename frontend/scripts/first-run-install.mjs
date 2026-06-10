#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const INSTALL_TIMEOUT_MS = Number(process.env.KIOSK_NODE_DEPS_TIMEOUT_MS || 20 * 60 * 1000)
const RETRY_DELAYS_MS = [0, 2000, 7000]
const REQUIRED_FILES = ['package.json', 'pnpm-lock.yaml']
const MANIFEST_FILES = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', '.npmrc']
const PYTHON_REQUIREMENT_CANDIDATES = ['server/python/requirements-bundle.txt', 'server/python/requirements.txt']
const INSIGHTFACE_MODEL_NAME = 'buffalo_l'
const INSIGHTFACE_REQUIRED_MODEL_FILES = ['det_10g.onnx', 'w600k_r50.onnx']

const appRoot = resolve(process.env.KIOSK_ROOT || process.cwd())
const bootstrapDir = join(appRoot, '.bootstrap')
const nodeStatePath = join(bootstrapDir, 'node-deps-state.json')
const pythonStatePath = join(bootstrapDir, 'python-deps-state.json')
const modelStatePath = join(bootstrapDir, 'insightface-model-state.json')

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

async function readNodeState() {
  return readJsonFile(nodeStatePath)
}

async function readJsonFile(path) {
  try {
    return JSON.parse(await readText(path))
  } catch {
    return null
  }
}

export function hasInstalledNodeModules(root = appRoot, exists = existsSync) {
  return exists(join(root, 'node_modules'))
    && exists(join(root, 'node_modules', '.modules.yaml'))
}

export function hasBundledServerNodeModules(root = appRoot, exists = existsSync) {
  return [
    join(root, '.output', 'server', 'node_modules'),
    join(root, 'server', '.output', 'server', 'node_modules'),
  ].some((candidate) => exists(candidate))
}

async function dependenciesAreCurrent(manifestHash) {
  if (hasBundledServerNodeModules()) return true
  if (!hasInstalledNodeModules()) return false

  const state = await readNodeState()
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

function getBundledCliScript(...segments) {
  const candidate = join(dirname(process.execPath), ...segments)
  return existsSync(candidate) ? candidate : null
}

function isWindowsBatchCommand(command) {
  return /\.(?:bat|cmd)$/i.test(command)
}

function quoteWindowsArg(value) {
  return `"${String(value).replace(/"/g, '\\"')}"`
}

function normalizeWindowsWorkingDirectory(cwd) {
  return cwd.replace(/^[A-Za-z]:\\Mac\\(.+)$/i, '\\\\Mac\\$1')
}

function getWindowsCommand(command, args, cwd) {
  const windowsCwd = normalizeWindowsWorkingDirectory(cwd)
  if (!isWindowsBatchCommand(command)) {
    return { command, args, cwd: windowsCwd }
  }

  const commandLine = [
    'pushd',
    quoteWindowsArg(windowsCwd),
    '&&',
    'call',
    quoteWindowsArg(command),
    ...args.map(quoteWindowsArg),
  ].join(' ')

  return {
    command: 'cmd.exe',
    args: ['/d', '/c', commandLine],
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

function prependPathEntry(env, entry) {
  const pathKey = Object.keys(env).find(key => key.toLowerCase() === 'path') || (process.platform === 'win32' ? 'Path' : 'PATH')
  const pathValue = env[pathKey] || ''

  for (const key of Object.keys(env)) {
    if (key.toLowerCase() === 'path' && key !== pathKey) {
      delete env[key]
    }
  }

  env[pathKey] = [entry, pathValue].filter(Boolean).join(process.platform === 'win32' ? ';' : ':')
  return env
}

function getInstallEnv() {
  const env = {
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

  return prependPathEntry(env, dirname(process.execPath))
}

function parseFeatureFlag(value, fallback) {
  if (value === undefined) return fallback
  const normalized = String(value).trim().toLowerCase()
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true
  if (['0', 'false', 'no', 'off', ''].includes(normalized)) return false
  return fallback
}

function isFaceModelBootstrapEnabled() {
  return parseFeatureFlag(process.env.KIOSK_FACE_CAMERA_ENABLED, true)
}

async function runPnpmInstall() {
  const pnpmArgs = ['install', '--frozen-lockfile']
  const env = getInstallEnv()
  const bundledPnpm = getBundledTool('pnpm')
  if (bundledPnpm) {
    log('Installing Node dependencies with bundled pnpm...')
    await runCommand(bundledPnpm, pnpmArgs, { env })
    return
  }

  const corepackCli = getBundledCliScript('node_modules', 'corepack', 'dist', 'corepack.js')
  const corepack = corepackCli ? process.execPath : getBundledTool('corepack')
  if (corepack) {
    const pnpmVersion = getPackageManagerVersion()
    const corepackPrefix = corepackCli ? [corepackCli] : []
    try {
      log(`Preparing pnpm@${pnpmVersion} with bundled Corepack...`)
      await runCommand(corepack, [...corepackPrefix, 'prepare', `pnpm@${pnpmVersion}`, '--activate'], { env })
      log('Installing Node dependencies with Corepack pnpm...')
      await runCommand(corepack, [...corepackPrefix, 'pnpm', ...pnpmArgs], { env })
      return
    } catch (error) {
      warn(`Corepack pnpm failed: ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  const npmCli = getBundledCliScript('node_modules', 'npm', 'bin', 'npm-cli.js')
  const npm = npmCli ? process.execPath : getBundledTool('npm')
  if (!npm) {
    throw new Error('Bundled Node runtime does not include pnpm, corepack, or npm')
  }

  const pnpmVersion = getPackageManagerVersion()
  const portablePnpmRoot = join(bootstrapDir, 'portable-pnpm')
  const portablePnpmCli = join(portablePnpmRoot, 'node_modules', 'pnpm', 'bin', 'pnpm.cjs')
  log(`Installing portable pnpm@${pnpmVersion} with bundled npm...`)
  await runCommand(npm, [...(npmCli ? [npmCli] : []), 'install', '--prefix', portablePnpmRoot, `pnpm@${pnpmVersion}`], { env })
  log('Installing Node dependencies with portable pnpm...')
  await runCommand(process.execPath, [portablePnpmCli, ...pnpmArgs], { env })
}

async function writeInstallState(manifestHash) {
  await mkdir(dirname(nodeStatePath), { recursive: true })
  await writeFile(nodeStatePath, `${JSON.stringify({
    manifestHash,
    installedAt: new Date().toISOString(),
  }, null, 2)}\n`, 'utf8')
}

async function hasBundledPythonVenv() {
  const manifest = await readJsonFile(join(appRoot, 'runtime-manifest.json'))
  return manifest?.layout?.pythonVenvBundled === true
}

function getPythonBaseExecutable() {
  const candidate = process.platform === 'win32'
    ? join(appRoot, 'runtimes', 'python', 'base', 'python.exe')
    : join(appRoot, 'runtimes', 'python', 'base', 'bin', 'python')
  return existsSync(candidate) ? candidate : null
}

function getPythonVenvExecutable() {
  return process.platform === 'win32'
    ? join(appRoot, 'server', 'python', '.venv', 'Scripts', 'python.exe')
    : join(appRoot, 'server', 'python', '.venv', 'bin', 'python')
}

export function getInsightFaceRoot(root = appRoot) {
  const explicitRoot = process.env.KIOSK_INSIGHTFACE_ROOT?.trim()
  return resolve(explicitRoot || join(root, 'models', 'insightface'))
}

export function getInsightFaceModelDir(root = appRoot) {
  return join(getInsightFaceRoot(root), 'models', INSIGHTFACE_MODEL_NAME)
}

export function getInsightFaceModelStatus(root = appRoot, exists = existsSync) {
  const modelDir = getInsightFaceModelDir(root)
  const missingFiles = INSIGHTFACE_REQUIRED_MODEL_FILES
    .filter((fileName) => !exists(join(modelDir, fileName)))

  return {
    modelName: INSIGHTFACE_MODEL_NAME,
    modelRoot: getInsightFaceRoot(root),
    modelDir,
    ready: missingFiles.length === 0,
    missingFiles,
  }
}

function getPythonRequirementsPath() {
  for (const name of PYTHON_REQUIREMENT_CANDIDATES) {
    const path = join(appRoot, name)
    if (existsSync(path)) return path
  }
  return null
}

async function getPythonManifestHash(requirementsPath) {
  const hash = createHash('sha256')
  const relativeRequirements = requirementsPath.slice(appRoot.length + 1)
  hash.update(relativeRequirements)
  hash.update('\0')
  hash.update(await readText(requirementsPath))
  hash.update('\0')

  const providerPath = join(appRoot, 'server', 'python', '.provider')
  if (existsSync(providerPath)) {
    hash.update('server/python/.provider')
    hash.update('\0')
    hash.update(await readText(providerPath))
    hash.update('\0')
  }

  return hash.digest('hex')
}

async function pythonDependenciesAreCurrent(manifestHash) {
  if (!existsSync(getPythonVenvExecutable())) return false
  const state = await readJsonFile(pythonStatePath)
  if (state?.manifestHash === manifestHash) return true

  if (await hasBundledPythonVenv()) {
    await writePythonInstallState(manifestHash)
    return true
  }

  return false
}

async function writePythonInstallState(manifestHash) {
  await mkdir(dirname(pythonStatePath), { recursive: true })
  await writeFile(pythonStatePath, `${JSON.stringify({
    manifestHash,
    installedAt: new Date().toISOString(),
  }, null, 2)}\n`, 'utf8')
}

async function getInsightFaceManifestHash() {
  const hash = createHash('sha256')
  const status = getInsightFaceModelStatus()
  hash.update(INSIGHTFACE_MODEL_NAME)
  hash.update('\0')
  hash.update(status.modelRoot)
  hash.update('\0')

  const requirementsPath = getPythonRequirementsPath()
  if (requirementsPath) {
    hash.update(requirementsPath.slice(appRoot.length + 1))
    hash.update('\0')
    hash.update(await readText(requirementsPath))
    hash.update('\0')
  }

  const workerPath = join(appRoot, 'server', 'python', 'face_service.py')
  if (existsSync(workerPath)) {
    hash.update('server/python/face_service.py')
    hash.update('\0')
    hash.update(await readText(workerPath))
    hash.update('\0')
  }

  const providerPath = join(appRoot, 'server', 'python', '.provider')
  if (existsSync(providerPath)) {
    hash.update('server/python/.provider')
    hash.update('\0')
    hash.update(await readText(providerPath))
    hash.update('\0')
  }

  return hash.digest('hex')
}

async function insightFaceModelIsCurrent(manifestHash) {
  const status = getInsightFaceModelStatus()
  if (!status.ready) return false

  const state = await readJsonFile(modelStatePath)
  return state?.manifestHash === manifestHash
    && state?.modelRoot === status.modelRoot
    && state?.modelName === INSIGHTFACE_MODEL_NAME
}

async function writeInsightFaceModelState(manifestHash) {
  const status = getInsightFaceModelStatus()
  await mkdir(dirname(modelStatePath), { recursive: true })
  await writeFile(modelStatePath, `${JSON.stringify({
    manifestHash,
    modelName: INSIGHTFACE_MODEL_NAME,
    modelRoot: status.modelRoot,
    modelDir: status.modelDir,
    warmedAt: new Date().toISOString(),
  }, null, 2)}\n`, 'utf8')
}

async function ensureInsightFaceModel() {
  if (!isFaceModelBootstrapEnabled()) {
    log('Face camera is disabled; skipping InsightFace model bootstrap.')
    return
  }

  const venvPython = getPythonVenvExecutable()
  const faceServicePath = join(appRoot, 'server', 'python', 'face_service.py')
  if (!existsSync(venvPython) || !existsSync(faceServicePath)) {
    log('Python face worker is not present; skipping InsightFace model bootstrap.')
    return
  }

  const manifestHash = await getInsightFaceManifestHash()
  log(`InsightFace model manifest sha256: ${manifestHash}`)
  if (await insightFaceModelIsCurrent(manifestHash)) {
    log('InsightFace buffalo_l model is already ready.')
    return
  }

  const status = getInsightFaceModelStatus()
  const env = {
    ...process.env,
    KIOSK_INSIGHTFACE_ROOT: status.modelRoot,
    ORT_LOGGING_LEVEL: '3',
    ORT_LOG_SEVERITY_LEVEL: '3',
    PYTHONNOUSERSITE: '1',
  }

  await mkdir(status.modelRoot, { recursive: true })
  log(`Preparing InsightFace ${INSIGHTFACE_MODEL_NAME} model at ${status.modelRoot}...`)
  await runCommand(venvPython, [faceServicePath, '--warmup-model'], {
    env,
    timeoutMs: Number(process.env.KIOSK_FACE_MODEL_TIMEOUT_MS || 20 * 60 * 1000),
  })

  const refreshedStatus = getInsightFaceModelStatus()
  if (!refreshedStatus.ready) {
    throw new Error(`InsightFace ${INSIGHTFACE_MODEL_NAME} warmup completed but required files are missing: ${refreshedStatus.missingFiles.join(', ')}`)
  }

  await writeInsightFaceModelState(manifestHash)
  log('InsightFace buffalo_l model is ready.')
}

async function ensurePythonRuntime() {
  const pythonBase = getPythonBaseExecutable()
  const requirementsPath = getPythonRequirementsPath()
  if (!pythonBase || !requirementsPath) {
    log('Bundled Python runtime or requirements manifest not present; skipping Python dependency bootstrap.')
    return
  }

  const manifestHash = await getPythonManifestHash(requirementsPath)
  log(`Python dependency manifest sha256: ${manifestHash}`)
  if (await pythonDependenciesAreCurrent(manifestHash)) {
    log('Python face dependencies are already current.')
    return
  }

  const venvDir = join(appRoot, 'server', 'python', '.venv')
  const venvPython = getPythonVenvExecutable()
  const env = {
    ...process.env,
    PIP_NO_CACHE_DIR: 'true',
    PYTHONNOUSERSITE: '1',
  }

  log('Creating or refreshing bundled Python virtual environment...')
  await runCommand(pythonBase, ['-m', 'venv', venvDir], { env })
  log('Upgrading bundled Python pip...')
  await runCommand(venvPython, ['-m', 'pip', 'install', '--upgrade', 'pip'], { env })
  log('Installing bundled Python face dependencies...')
  await runCommand(venvPython, ['-m', 'pip', 'install', '-r', requirementsPath], { env })
  await writePythonInstallState(manifestHash)
  log('Python face dependencies are ready.')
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
    log('Node dependencies are already current.')
  } else {
    log('Node dependencies are missing or stale.')
    await installWithRetries(manifestHash)
    log('Node dependencies are ready.')
  }

  await ensurePythonRuntime()
  await ensureInsightFaceModel()
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch(error => {
    console.error(`[first-run-install] ${error instanceof Error ? error.message : String(error)}`)
    console.error('[first-run-install] Check network access and rerun the kiosk launcher.')
    process.exitCode = 1
  })
}
