import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolveKioskPath } from './runtimePaths'

export interface PythonFaceResult {
  ok: boolean
  command?: string
  descriptor?: number[]
  dimension?: number
  engine?: string
  modelLoaded?: boolean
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

interface QueuedJob {
  payload: Record<string, unknown>
  resolve: (value: PythonFaceResult) => void
  reject: (err: Error) => void
  timeout?: ReturnType<typeof setTimeout>
}

const COLD_START_TIMEOUT = 120_000
const REQUEST_TIMEOUT = 30_000
const HEARTBEAT_INTERVAL_MS = 15_000
const HEARTBEAT_TIMEOUT_MS = 20_000
const MAX_RESTART_ATTEMPTS = 5
const RESTART_BACKOFF_BASE_MS = 2000
const MAX_QUEUE_SIZE = 5
const POLL_INTERVAL_MS = 200
const MAX_POLLS = 600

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

let worker: ChildProcess | null = null
let workerReady = false
let workerBuffer = ''
let coldStart = true
let restartAttempts = 0
let workerStartedAt = 0
let lastHeartbeatAt = 0
let workerModelLoaded = false
let heartbeatTimer: ReturnType<typeof setInterval> | null = null
let shutdownRequested = false
let permanentFailure = false
let heartbeatPending = false

const jobQueue: QueuedJob[] = []
let jobRunning = false

function getScriptPath() {
  const override = process.env.KIOSK_FACE_WORKER_SCRIPT?.trim()
  if (override) return override
  return resolveKioskPath('server', 'python', 'face_service.py')
}

function startHeartbeat(): void {
  stopHeartbeat()
  lastHeartbeatAt = Date.now()
  heartbeatTimer = setInterval(() => {
    const activeWorker = worker
    const workerAlive = activeWorker && !activeWorker.killed && activeWorker.exitCode === null && activeWorker.signalCode === null
    if (!workerAlive || !activeWorker) return
    const now = Date.now()
    if (now - lastHeartbeatAt > HEARTBEAT_TIMEOUT_MS && heartbeatPending) {
      console.warn('[FaceWorker] Heartbeat timeout - restarting worker')
      restartWorker()
      return
    }
    if (heartbeatPending || jobRunning || jobQueue.length > 0) {
      return
    }
    heartbeatPending = true
    try {
      activeWorker.stdin!.write(JSON.stringify({ command: 'heartbeat' }) + '\n')
    } catch {
      heartbeatPending = false
      restartWorker()
    }
  }, HEARTBEAT_INTERVAL_MS)
  heartbeatTimer.unref?.()
}

function stopHeartbeat(): void {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

function spawnWorker() {
  if (shutdownRequested) return
  permanentFailure = false
  heartbeatPending = false

  if (worker) {
    try { worker.kill('SIGTERM') } catch { }
    worker = null
  }

  workerReady = false
  workerBuffer = ''
  workerStartedAt = 0
  workerModelLoaded = false

  const pythonExe = resolvePythonExecutable()
  const scriptPath = getScriptPath()

  if (!existsSync(scriptPath)) {
    console.warn(`[FaceWorker] Script not found at ${scriptPath}`)
    permanentFailure = true
    return
  }

  worker = spawn(pythonExe, [scriptPath, '--persistent'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  })
  workerStartedAt = Date.now()

  worker.stdout!.setEncoding('utf8')
  worker.stdout!.on('data', (chunk: string) => {
    workerBuffer += chunk
    let newlineIdx: number
    while ((newlineIdx = workerBuffer.indexOf('\n')) !== -1) {
      const line = workerBuffer.slice(0, newlineIdx).trim()
      workerBuffer = workerBuffer.slice(newlineIdx + 1)
      if (!line) continue
      try {
        const result = JSON.parse(line) as PythonFaceResult
        if (result.command === 'heartbeat') {
          heartbeatPending = false
          lastHeartbeatAt = Date.now()
          workerModelLoaded = result.modelLoaded === true
          if (result.ok) {
            if (!workerReady) {
              restartAttempts = 0
            }
            workerReady = true
            coldStart = !workerModelLoaded
          }
          processQueuedJobs()
          continue
        }
        if (result.ok && result.engine) {
          if (!workerReady) {
            restartAttempts = 0
          }
          workerReady = true
          if (result.engine !== 'provided_descriptor') {
            workerModelLoaded = true
            coldStart = false
          }
          lastHeartbeatAt = Date.now()
        }
        if (result.ok === false && result.error === 'heartbeat') {
          lastHeartbeatAt = Date.now()
          continue
        }
        dequeueJob(result)
      } catch {
      }
    }
  })

  worker.stderr!.setEncoding('utf8')
  let stderrBuf = ''
  worker.stderr!.on('data', (chunk: string) => { stderrBuf += chunk })

  worker.on('error', (err) => {
    console.error(`[FaceWorker] Process error:`, err)
    heartbeatPending = false
    rejectAllJobs(err)
    workerReady = false
    if (!shutdownRequested) scheduleRestart()
  })

  worker.on('exit', (code) => {
    worker = null
    workerReady = false
    heartbeatPending = false
    workerStartedAt = 0
    workerModelLoaded = false
    stopHeartbeat()
    if (!shutdownRequested) {
      const stderr = stderrBuf.trim()
      if (code !== 0) {
        console.warn(`[FaceWorker] Exited (code=${code})${stderr ? ': ' + stderr : ''}`)
      }
      scheduleRestart()
    }
  })

  startHeartbeat()
}

function scheduleRestart(): void {
  if (shutdownRequested) return
  if (restartAttempts >= MAX_RESTART_ATTEMPTS) {
    console.error(`[FaceWorker] Max restart attempts (${MAX_RESTART_ATTEMPTS}) reached`)
    permanentFailure = true
    rejectAllJobs(new Error('Face worker crashed and max restart attempts reached'))
    return
  }

  const delay = RESTART_BACKOFF_BASE_MS * Math.pow(2, restartAttempts)
  restartAttempts++
  console.log(`[FaceWorker] Restarting in ${delay}ms (attempt ${restartAttempts}/${MAX_RESTART_ATTEMPTS})`)
  setTimeout(() => {
    if (!shutdownRequested) {
      spawnWorker()
      processQueuedJobs()
    }
  }, delay)
}

function restartWorker(): void {
  heartbeatPending = false
  if (worker) {
    try { worker.kill('SIGTERM') } catch { }
    worker = null
  }
  workerReady = false
  workerModelLoaded = false
  spawnWorker()
}

function ensureWorker() {
  if (shutdownRequested || permanentFailure) return
  const isDead = !worker || worker.killed || worker.exitCode !== null || worker.signalCode !== null
  if (isDead) {
    spawnWorker()
  }
}

function clearJobTimeout(job: QueuedJob): void {
  if (job.timeout) {
    clearTimeout(job.timeout)
    job.timeout = undefined
  }
}

function dequeueJob(result: PythonFaceResult): void {
  const job = jobQueue.shift()
  if (job) {
    clearJobTimeout(job)
    jobRunning = false
    if (result.ok) {
      job.resolve(result)
    } else {
      job.reject(new Error(result.error || 'Python face tool failed'))
    }
    processQueuedJobs()
  } else {
    jobRunning = false
  }
}

function rejectAllJobs(err: Error): void {
  jobRunning = false
  while (jobQueue.length > 0) {
    const job = jobQueue.shift()!
    clearJobTimeout(job)
    job.reject(err)
  }
}

let pollCount = 0

function processQueuedJobs(): void {
  if (jobRunning || heartbeatPending || jobQueue.length === 0) return
  ensureWorker()
  if (!worker || worker.killed || worker.exitCode !== null || worker.signalCode !== null) {
    if (permanentFailure) {
      const job = jobQueue.shift()
      if (job) {
        clearJobTimeout(job)
        job.reject(new Error('Face worker unavailable'))
      }
      if (jobQueue.length > 0) setTimeout(processQueuedJobs, POLL_INTERVAL_MS)
      return
    }
    pollCount++
    if (pollCount >= MAX_POLLS) {
      pollCount = 0
      const job = jobQueue.shift()
      if (job) {
        clearJobTimeout(job)
        job.reject(new Error('Face worker failed to start within timeout'))
      }
      if (jobQueue.length > 0) setTimeout(processQueuedJobs, POLL_INTERVAL_MS)
      return
    }
    setTimeout(processQueuedJobs, POLL_INTERVAL_MS)
    return
  }
  pollCount = 0

  jobRunning = true
  const job = jobQueue[0]
  const jobNeedsModel = (job.payload.command === 'encode' || job.payload.command === 'match')
    && !Array.isArray(job.payload.descriptor)
  job.timeout = setTimeout(() => {
    const timedOut = jobQueue.shift()
    if (timedOut) {
      timedOut.reject(new Error('Face worker request timed out'))
    }
    jobRunning = false
    restartWorker()
    processQueuedJobs()
  }, coldStart && jobNeedsModel ? COLD_START_TIMEOUT : REQUEST_TIMEOUT)

  try {
    worker!.stdin!.write(JSON.stringify(job.payload) + '\n')
  } catch (err) {
    clearJobTimeout(job)
    jobQueue.shift()
    jobRunning = false
    job.reject(new Error(`Failed to write to Python worker: ${err}`))
    ensureWorker()
    processQueuedJobs()
  }
}

function enqueueJob(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  return new Promise((resolve, reject) => {
    const isEncodeOrMatch = payload.command === 'encode' || payload.command === 'match'
    if (isEncodeOrMatch && jobQueue.length >= MAX_QUEUE_SIZE) {
      reject(new Error('Face worker queue is full'))
      return
    }
    jobQueue.push({ payload, resolve, reject })
    processQueuedJobs()
  })
}

export function runPythonFaceTool(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  return enqueueJob(payload)
}

export function warmupFaceWorker() {
  shutdownRequested = false
  ensureWorker()
}

export function shutdownFaceWorker() {
  shutdownRequested = true
  heartbeatPending = false
  stopHeartbeat()
  rejectAllJobs(new Error('Face worker shutting down'))
  if (worker) {
    try { worker.kill('SIGTERM') } catch { }
    worker = null
    workerReady = false
    workerStartedAt = 0
    workerModelLoaded = false
  }
}

export function getFaceWorkerStatus(): {
  alive: boolean
  ready: boolean
  queueDepth: number
  uptime: number
  lastHeartbeatAt: number | null
  modelLoaded: boolean
} {
  const alive = worker !== null && !worker.killed && worker.exitCode === null
  return {
    alive,
    ready: workerReady,
    queueDepth: jobQueue.length,
    uptime: alive && workerStartedAt ? Date.now() - workerStartedAt : 0,
    lastHeartbeatAt: lastHeartbeatAt || null,
    modelLoaded: workerModelLoaded,
  }
}
