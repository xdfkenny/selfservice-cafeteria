import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolveKioskPath } from './runtimePaths'

export interface PythonFaceResult {
  ok: boolean
  descriptor?: number[]
  dimension?: number
  engine?: string
  faceDetected?: boolean
  detScore?: number
  matched?: boolean
  match?: {
    userId?: string
    name?: string
    score: number
  } | null
  score?: number
  threshold?: number
  error?: string
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const COLD_START_TIMEOUT = 120_000 // 120s — model download on first run
const REQUEST_TIMEOUT = 30_000     // 30s — normal encode/match request

// ---------------------------------------------------------------------------
// Python executable resolution
// ---------------------------------------------------------------------------
function resolvePythonExecutable() {
  const bundledPython = process.env.KIOSK_PYTHON_EXE?.trim()
  if (bundledPython && existsSync(bundledPython)) {
    return bundledPython
  }

  const venvPython = process.platform === 'win32'
    ? resolveKioskPath('server', 'python', '.venv', 'Scripts', 'python.exe')
    : resolveKioskPath('server', 'python', '.venv', 'bin', 'python')

  if (existsSync(venvPython)) {
    return venvPython
  }

  return process.platform === 'win32' ? 'python' : 'python3'
}

// ---------------------------------------------------------------------------
// Persistent Python worker
// Manages a long-lived subprocess that keeps insightface + model in memory.
// ---------------------------------------------------------------------------
let worker: ChildProcess | null = null
let workerReady = false
let workerPending: {
  resolve: (value: PythonFaceResult) => void
  reject: (err: Error) => void
} | null = null
let workerBuffer = ''
let coldStart = true
let requestChain: Promise<void> = Promise.resolve()

function getScriptPath() {
  return resolveKioskPath('server', 'python', 'face_service.py')
}

function spawnWorker() {
  if (worker) {
    try { worker.kill() } catch { /* ignore */ }
    worker = null
  }

  workerReady = false
  workerPending = null
  workerBuffer = ''

  const pythonExe = resolvePythonExecutable()
  const scriptPath = getScriptPath()

  worker = spawn(pythonExe, [scriptPath, '--persistent'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })

  worker.stdout!.setEncoding('utf8')
  worker.stdout!.on('data', (chunk: string) => {
    workerBuffer += chunk
    // Try to consume complete JSON lines
    let newlineIdx: number
    while ((newlineIdx = workerBuffer.indexOf('\n')) !== -1) {
      const line = workerBuffer.slice(0, newlineIdx).trim()
      workerBuffer = workerBuffer.slice(newlineIdx + 1)
      if (!line) continue
      try {
        const result = JSON.parse(line) as PythonFaceResult
        workerReady = true
        coldStart = false
        if (workerPending) {
          if (result.ok) {
            workerPending.resolve(result)
          } else {
            workerPending.reject(new Error(result.error || 'Python face tool failed'))
          }
          workerPending = null
        }
      } catch {
        // Partial/malformed JSON — wait for more data
      }
    }
  })

  worker.stderr!.setEncoding('utf8')
  let stderrBuf = ''
  worker.stderr!.on('data', (chunk: string) => { stderrBuf += chunk })

  worker.on('error', (err) => {
    if (workerPending) {
      workerPending.reject(err)
      workerPending = null
    }
    workerReady = false
  })

  worker.on('exit', (code) => {
    worker = null
    workerReady = false
    if (workerPending) {
      const stderr = stderrBuf.trim()
      workerPending.reject(new Error(
        `Python worker exited (code=${code})${stderr ? ': ' + stderr : ''}`
      ))
      workerPending = null
    }
  })
}

function ensureWorker() {
  if (!worker || worker.killed || worker.exitCode !== null || worker.signalCode !== null) {
    spawnWorker()
  }
}

function sendSingleRequest(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  ensureWorker()

  return new Promise((resolve, reject) => {
    if (workerPending) {
      reject(new Error('Face worker queue is inconsistent'))
      return
    }

    workerPending = { resolve, reject }
    try {
      worker!.stdin!.write(JSON.stringify(payload) + '\n')
    } catch (err) {
      workerPending = null
      reject(new Error(`Failed to write to Python worker: ${err}`))
      return
    }

    const timeout = coldStart ? COLD_START_TIMEOUT : REQUEST_TIMEOUT
    const timer = setTimeout(() => {
      if (workerPending) {
        workerPending.reject(new Error('Python face tool timed out'))
        workerPending = null
      }
      // Kill and restart the worker
      try { worker?.kill('SIGTERM') } catch { /* ignore */ }
    }, timeout)

    // Clear timeout on response
    const origResolve = resolve
    workerPending.resolve = (value) => {
      clearTimeout(timer)
      origResolve(value)
    }
    workerPending.reject = (err) => {
      clearTimeout(timer)
      reject(err)
    }
  })
}

function sendRequest(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  return new Promise((resolve, reject) => {
    const run = () => sendSingleRequest(payload).then(resolve, reject)
    requestChain = requestChain.then(run, run).then(() => undefined, () => undefined)
  })
}

// ---------------------------------------------------------------------------
// Public API — drop-in replacement for the original runPythonFaceTool
// ---------------------------------------------------------------------------
export function runPythonFaceTool(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  return sendRequest(payload)
}

// ---------------------------------------------------------------------------
// Lifecycle (optional — can be called from a Nitro plugin for early warm-up)
// ---------------------------------------------------------------------------
export function warmupFaceWorker() {
  ensureWorker()
}

export function shutdownFaceWorker() {
  if (worker) {
    try { worker.kill() } catch { /* ignore */ }
    worker = null
    workerReady = false
  }
}

// Worker is started lazily on the first runPythonFaceTool call.
// For eager warm-up at server boot, call warmupFaceWorker() from a Nitro plugin.
