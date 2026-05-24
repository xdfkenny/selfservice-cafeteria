import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export interface PythonFaceResult {
  ok: boolean
  descriptor?: number[]
  engine?: string
  faceDetected?: boolean
  matched?: boolean
  match?: {
    userId?: string
    name?: string
    distance: number
  } | null
  threshold?: number
  error?: string
}

function resolvePythonExecutable() {
  const venvPython = process.platform === 'win32'
    ? join(process.cwd(), 'server', 'python', '.venv', 'Scripts', 'python.exe')
    : join(process.cwd(), 'server', 'python', '.venv', 'bin', 'python')

  if (existsSync(venvPython)) {
    return venvPython
  }

  return process.platform === 'win32' ? 'python' : 'python3'
}

export function runPythonFaceTool(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  const scriptPath = join(process.cwd(), 'server', 'python', 'face_service.py')

  return new Promise((resolve, reject) => {
    const child = spawn(resolvePythonExecutable(), [scriptPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    })

    let stdout = ''
    let stderr = ''

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => { stdout += chunk })
    child.stderr.on('data', chunk => { stderr += chunk })
    child.on('error', reject)
    child.on('close', () => {
      try {
        const result = JSON.parse(stdout || '{}') as PythonFaceResult
        if (!result.ok) {
          reject(new Error(result.error || stderr || 'Python face tool failed'))
          return
        }
        resolve(result)
      } catch (error) {
        reject(error)
      }
    })

    child.stdin.end(JSON.stringify(payload))
  })
}
