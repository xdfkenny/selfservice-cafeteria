import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import type { BrowserWindow } from 'electron'
import { getDriverChecks, type DriverCheck } from './driverCatalog'
import { ensureWritableEnv, readKioskEnv } from './env'
import { resolveKioskLayout, type KioskLayout } from './kioskPaths'

export interface SupervisorSnapshot {
  state: 'stopped' | 'bootstrapping' | 'starting' | 'running' | 'failed'
  layout: KioskLayout
  message: string
  serverReady: boolean
  driverChecks: DriverCheck[]
  lastExitCode: number | null
  logs: string[]
}

const MAX_LOG_LINES = 300
const READY_TIMEOUT_MS = 120_000

function appendBounded(logs: string[], line: string): string[] {
  const next = [...logs, line]
  return next.slice(-MAX_LOG_LINES)
}

function isWindowsBatchCommand(command: string): boolean {
  return /\.(?:bat|cmd)$/i.test(command)
}

export class KioskSupervisor extends EventEmitter {
  private child: ChildProcess | null = null
  private snapshot: SupervisorSnapshot

  constructor() {
    super()
    const layout = resolveKioskLayout()
    ensureWritableEnv(layout.appRoot, layout.dataRoot)
    const env = { ...readKioskEnv(layout.appRoot, layout.dataRoot), ...process.env }
    this.snapshot = {
      state: 'stopped',
      layout,
      message: 'Ready to start the kiosk.',
      serverReady: false,
      driverChecks: getDriverChecks(env),
      lastExitCode: null,
      logs: [],
    }
  }

  getSnapshot(): SupervisorSnapshot {
    return {
      ...this.snapshot,
      logs: [...this.snapshot.logs],
      driverChecks: [...this.snapshot.driverChecks],
    }
  }

  attachWindow(window: BrowserWindow): void {
    this.on('change', () => window.webContents.send('kiosk:status', this.getSnapshot()))
  }

  refresh(): SupervisorSnapshot {
    const layout = resolveKioskLayout()
    ensureWritableEnv(layout.appRoot, layout.dataRoot)
    const env = { ...readKioskEnv(layout.appRoot, layout.dataRoot), ...process.env }
    this.snapshot = {
      ...this.snapshot,
      layout,
      driverChecks: getDriverChecks(env),
    }
    this.emit('change')
    return this.getSnapshot()
  }

  async start(): Promise<SupervisorSnapshot> {
    if (this.child && this.snapshot.state !== 'failed') return this.getSnapshot()
    this.refresh()
    await this.runFirstRunInstall()
    await this.startServer()
    return this.getSnapshot()
  }

  stop(): SupervisorSnapshot {
    if (this.child?.pid) {
      if (process.platform === 'win32') {
        spawn('taskkill.exe', ['/PID', String(this.child.pid), '/T', '/F'], {
          stdio: 'ignore',
          windowsHide: true,
        })
      } else {
        this.child.kill('SIGTERM')
      }
    }
    this.child = null
    this.patch({ state: 'stopped', serverReady: false, message: 'Kiosk stopped.' })
    return this.getSnapshot()
  }

  async restart(): Promise<SupervisorSnapshot> {
    this.stop()
    return this.start()
  }

  private patch(partial: Partial<SupervisorSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...partial }
    this.emit('change')
  }

  private log(line: string): void {
    this.patch({ logs: appendBounded(this.snapshot.logs, line) })
  }

  private getRuntimeEnv(): NodeJS.ProcessEnv {
    const layout = this.snapshot.layout
    const fileEnv = readKioskEnv(layout.appRoot, layout.dataRoot)
    const nodePath = join(layout.appRoot, 'node_modules', '.bin')
    const pathKey = process.platform === 'win32' ? 'Path' : 'PATH'
    return {
      ...fileEnv,
      ...process.env,
      NODE_ENV: 'production',
      KIOSK_ROOT: layout.appRoot,
      KIOSK_DATA_ROOT: layout.dataRoot,
      PATH: [nodePath, process.env.PATH || process.env.Path || ''].filter(Boolean).join(process.platform === 'win32' ? ';' : ':'),
      Path: [nodePath, process.env.Path || process.env.PATH || ''].filter(Boolean).join(process.platform === 'win32' ? ';' : ':'),
      [pathKey]: [nodePath, process.env[pathKey] || process.env.PATH || process.env.Path || ''].filter(Boolean).join(process.platform === 'win32' ? ';' : ':'),
    }
  }

  private runProcess(command: string, args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): Promise<void> {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        cwd: options.cwd,
        env: options.env,
        shell: process.platform === 'win32' && isWindowsBatchCommand(command),
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })

      child.stdout?.setEncoding('utf8')
      child.stderr?.setEncoding('utf8')
      child.stdout?.on('data', chunk => this.log(String(chunk).trimEnd()))
      child.stderr?.on('data', chunk => this.log(String(chunk).trimEnd()))
      child.on('error', reject)
      child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} exited with code ${code}`)))
    })
  }

  private async runFirstRunInstall(): Promise<void> {
    const { layout } = this.snapshot
    const outputNodeModules = [
      join(layout.appRoot, '.output', 'server', 'node_modules'),
      join(layout.appRoot, 'server', '.output', 'server', 'node_modules'),
    ]
    if (outputNodeModules.some(existsSync)) {
      this.log('[launcher] built Nitro server dependencies are present; skipping first-run install.')
      return
    }

    if (!existsSync(layout.firstRunInstall)) {
      this.log('[launcher] first-run install script not found; continuing.')
      return
    }
    this.patch({ state: 'bootstrapping', message: 'Preparing kiosk dependencies...' })
    await this.runProcess(process.execPath, [layout.firstRunInstall], {
      cwd: layout.appRoot,
      env: this.getRuntimeEnv(),
    })
  }

  private async startServer(): Promise<void> {
    const { layout } = this.snapshot
    if (!existsSync(layout.nodeEntry)) {
      throw new Error(`Missing kiosk startup script: ${layout.nodeEntry}`)
    }

    this.patch({ state: 'starting', message: 'Starting the kiosk server...', serverReady: false })
    this.child = spawn(process.execPath, [layout.nodeEntry], {
      cwd: layout.appRoot,
      env: this.getRuntimeEnv(),
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    this.child.stdout?.setEncoding('utf8')
    this.child.stderr?.setEncoding('utf8')
    this.child.stdout?.on('data', chunk => this.log(String(chunk).trimEnd()))
    this.child.stderr?.on('data', chunk => this.log(String(chunk).trimEnd()))
    this.child.on('exit', code => {
      this.child = null
      this.patch({
        state: code === 0 ? 'stopped' : 'failed',
        serverReady: false,
        lastExitCode: code,
        message: code === 0 ? 'Kiosk stopped.' : `Kiosk exited with code ${code}.`,
      })
    })
    await this.waitForReady()
  }

  private async waitForReady(): Promise<void> {
    const deadline = Date.now() + READY_TIMEOUT_MS
    while (Date.now() < deadline) {
      if (!this.child) throw new Error('Kiosk process exited before it became ready.')
      try {
        const response = await fetch(this.snapshot.layout.launchUrl)
        if (response.status >= 200 && response.status < 500) {
          this.patch({ state: 'running', serverReady: true, message: 'Kiosk is running.' })
          return
        }
      } catch {
        await new Promise(resolve => setTimeout(resolve, 1500))
      }
    }

    this.patch({ state: 'failed', serverReady: false, message: 'Kiosk did not become ready in time.' })
    throw new Error('Kiosk did not become ready in time.')
  }
}
