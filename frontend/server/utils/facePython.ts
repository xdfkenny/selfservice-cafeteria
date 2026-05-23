import { spawn } from 'node:child_process'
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

export function runPythonFaceTool(payload: Record<string, unknown>): Promise<PythonFaceResult> {
  const scriptPath = join(process.cwd(), 'server', 'python', 'face_service.py')

  return new Promise((resolve, reject) => {
    const child = spawn('python', [scriptPath], {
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
