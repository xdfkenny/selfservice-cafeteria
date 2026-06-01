// AGENT 4 — serverHarness.mjs

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import path from 'node:path'

const frontendDir = path.resolve(import.meta.dirname, '..', '..')

function resolvePackageRunner() {
  const npmExecPath = process.env.npm_execpath || ''
  if (path.basename(npmExecPath).toLowerCase().includes('pnpm')) {
    if (/\.[cm]?js$/i.test(npmExecPath)) {
      return { command: process.execPath, args: [npmExecPath], shell: false }
    }

    return { command: npmExecPath, args: [], shell: process.platform === 'win32' }
  }

  return {
    command: process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    args: [],
    shell: process.platform === 'win32',
  }
}

async function waitForReady(baseUrl, timeoutMs) {
  const startedAt = Date.now()

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(`${baseUrl}/api/auth/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (response.status === 400 || response.status === 429) {
        return
      }
    } catch {
      // wait for next poll
    }

    await new Promise((resolve) => setTimeout(resolve, 1000))
  }

  throw new Error(`Server did not become ready within ${timeoutMs}ms`)
}

async function stopProcessTree(child) {
  if (child.exitCode !== null) {
    return
  }

  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })

    await Promise.race([
      once(killer, 'exit'),
      new Promise((resolve) => setTimeout(resolve, 5000)),
    ])
  } else {
    child.kill('SIGTERM')
  }

  await Promise.race([
    once(child, 'exit'),
    new Promise((resolve) => setTimeout(resolve, 5000)),
  ])
}

export async function startFrontendServer(options = {}) {
  const port = options.port || 3910
  const baseUrl = `http://127.0.0.1:${port}`
  const runner = resolvePackageRunner()
  const child = spawn(runner.command, [...runner.args, 'dev', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: frontendDir,
    env: {
      ...process.env,
      NUXT_ADMIN_CREDENTIALS: 'admin:1234',
      NUXT_ADMIN_SESSION_SECRET: '1234567890abcdef',
      NUXT_IGNORE_LOCK: '1',
      P2P_ENABLED: 'false',
      ...options.env,
    },
    shell: runner.shell,
    stdio: 'pipe',
    windowsHide: true,
  })

  let stderr = ''
  child.stderr?.setEncoding('utf8')
  child.stderr?.on('data', (chunk) => {
    stderr += chunk
  })

  try {
    await waitForReady(baseUrl, options.timeoutMs || 120000)
  } catch (error) {
    await stopProcessTree(child).catch(() => {})
    throw new Error(`${error instanceof Error ? error.message : String(error)}${stderr ? `\n${stderr}` : ''}`)
  }

  return {
    baseUrl,
    child,
    async stop() {
      await stopProcessTree(child)
    },
  }
}

export function extractCookie(response) {
  const setCookie = response.headers.get('set-cookie')
  return setCookie ? setCookie.split(';', 1)[0] : ''
}
