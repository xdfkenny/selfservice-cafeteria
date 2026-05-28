import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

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
    let timer: NodeJS.Timeout | null = null

    function clearTimer() {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    }

    timer = setTimeout(() => {
      try { child.kill('SIGTERM') } catch { /* ignore */ }
      reject(new Error('Python face tool timed out after 30s'))
    }, 30000)

    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    // Use 'readable' (paused mode) instead of 'data' (flowing mode) so that
    // manual read() calls in both the readable handler AND the close handler
    // reliably drain kernel pipe buffers.  In flowing mode, read() in 'close'
    // may return null even with undelivered data on Windows.
    child.stdout.on('readable', () => {
      let chunk: string | null
      while ((chunk = child.stdout.read()) !== null) {
        stdout += chunk
      }
    })
    child.stderr.on('data', chunk => { stderr += chunk })
    child.on('error', (err) => {
      clearTimer()
      reject(err)
    })
    child.on('close', (code) => {
      clearTimer()
      // Defensive drain: in readable (paused) mode, the 'readable' handler
      // above should have consumed everything before 'close' fires, but on
      // Windows the pipe closure event can race with the last read.  This
      // final synchronous drain catches any straggler bytes still buffered
      // in libuv's internal buffer.
      {
        let leftover: string | null
        while ((leftover = child.stdout.read()) !== null) {
          stdout += leftover
        }
      }

      // Scan backward through stdout looking for a parseable JSON object.
      // The Python script prints json.dumps(...) as its very last line on
      // stdout, but ONNX Runtime may have already dumped C-level printf
      // that contains braces ({'CPUExecutionProvider': {}}).  Pipe buffers
      // can also truncate the final output on Windows (4 KB default).
      // Strategy: collect every '{' position from the end, try to parse
      // from that position to end-of-string, and keep the first success.
      const bracePositions: number[] = []
      let idx = -1
      while ((idx = stdout.indexOf('{', idx + 1)) !== -1) {
        bracePositions.push(idx)
      }

      for (let i = bracePositions.length - 1; i >= 0; i--) {
        const candidate = stdout.slice(bracePositions[i])
        try {
          const result = JSON.parse(candidate) as PythonFaceResult
          if (!result.ok) {
            reject(new Error(result.error || stderr || 'Python face tool failed'))
            return
          }
          resolve(result)
          return
        } catch {
          continue
        }
      }

      const excerpt = stdout.trim().slice(0, 400)
      const stderrExcerpt = stderr.trim().slice(0, 300)
      reject(new Error(
        `No parseable JSON in Python face tool output. ` +
        `Exit code: ${code}. ` +
        `Raw stdout: ${excerpt || '(empty)'}. ` +
        `Stderr: ${stderrExcerpt || '(empty)'}`
      ))
    })

    child.stdin.end(JSON.stringify(payload))
  })
}
