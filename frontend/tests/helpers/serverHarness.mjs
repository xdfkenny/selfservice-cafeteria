// AGENT 4 — serverHarness.mjs

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import http from 'node:http'
import https from 'node:https'
import path from 'node:path'

const frontendDir = path.resolve(import.meta.dirname, '..', '..')

function resolvePackageRunner() {
  const localNuxt = path.join(frontendDir, 'node_modules', 'nuxt', 'bin', 'nuxt.mjs')
  if (existsSync(localNuxt)) {
    return {
      command: process.execPath,
      args: [localNuxt],
      shell: false,
    }
  }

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
      const response = await requestUrl(`${baseUrl}/api/auth/verify-pin`, {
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

    await new Promise((resolve) => {
      setTimeout(resolve, 1000)
    })
  }

  throw new Error(`Server did not become ready within ${timeoutMs}ms`)
}

async function stopProcessTree(child) {
  child.stdout?.destroy()
  child.stderr?.destroy()
  child.stdin?.destroy()

  if (child.exitCode !== null) {
    return
  }

  try {
    child.kill()
  } catch {
    // Fall through to platform process-tree cleanup.
  }

  if (process.platform === 'win32') {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    })

      await Promise.race([
      once(killer, 'exit'),
      new Promise((resolve) => {
        setTimeout(resolve, 5000)
      }),
    ])
  } else {
    child.kill('SIGTERM')
  }

  await Promise.race([
    once(child, 'close'),
    new Promise((resolve) => {
      setTimeout(resolve, 5000)
    }),
  ])

  child.unref()
}

export async function startFrontendServer(options = {}) {
  const port = options.port || 3910
  const baseUrl = `http://127.0.0.1:${port}`
  const runner = resolvePackageRunner()
  await mkdir(path.join(frontendDir, '.nuxt'), { recursive: true })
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
    stdio: ['ignore', 'ignore', 'pipe'],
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
      child.removeAllListeners()
    },
  }
}

export function requestUrl(url, options = {}) {
  return new Promise((resolve, reject) => {
    const target = new URL(url)
    const client = target.protocol === 'https:' ? https : http
    const body = options.body ? Buffer.from(String(options.body)) : undefined
    const headers = {
      ...(options.headers || {}),
      ...(body ? { 'Content-Length': String(body.byteLength) } : {}),
    }

    const request = client.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port,
      path: `${target.pathname}${target.search}`,
      method: options.method || 'GET',
      headers,
      agent: false,
      timeout: options.timeoutMs || 30000,
    }, (response) => {
      const chunks = []
      response.on('data', chunk => chunks.push(Buffer.from(chunk)))
      response.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({
          status: response.statusCode || 0,
          headers: response.headers,
          text: async () => text,
          json: async () => text ? JSON.parse(text) : null,
        })
      })
    })

    request.on('timeout', () => {
      request.destroy(new Error(`Request timed out: ${url}`))
    })
    request.on('error', reject)

    if (body) {
      request.write(body)
    }
    request.end()
  })
}

export function extractCookie(response) {
  const raw = typeof response.headers.get === 'function'
    ? response.headers.get('set-cookie')
    : response.headers['set-cookie']
  const setCookie = Array.isArray(raw) ? raw[0] : raw
  return setCookie ? setCookie.split(';', 1)[0] : ''
}
