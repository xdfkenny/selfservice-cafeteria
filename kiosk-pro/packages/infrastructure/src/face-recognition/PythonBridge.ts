import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

export interface PythonBridgeConfig {
  pythonExe: string;
  scriptPath: string;
  modelPath: string;
  timeoutMs?: number;
}

export class PythonBridge extends EventEmitter {
  private process: ChildProcess | null = null;
  private config: PythonBridgeConfig;
  private pendingRequests: Map<string, {
    resolve: (value: unknown) => void;
    reject: (reason: unknown) => void;
    timer: NodeJS.Timeout;
  }> = new Map();
  private requestId = 0;
  private buffer = '';

  constructor(config: PythonBridgeConfig) {
    super();
    this.config = {
      timeoutMs: 30000,
      ...config,
    };
  }

  async start(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.process = spawn(this.config.pythonExe, [
        this.config.scriptPath,
        '--model', this.config.modelPath,
      ], {
        stdio: ['pipe', 'pipe', 'pipe'],
        env: { ...process.env, PYTHONUNBUFFERED: '1' },
      });

      this.process.stdout?.on('data', (data: Buffer) => {
        this.buffer += data.toString();
        this.processBuffer();
      });

      this.process.stderr?.on('data', (data: Buffer) => {
        this.emit('error', data.toString());
      });

      this.process.on('close', (code) => {
        this.emit('closed', code);
        this.process = null;
      });

      this.process.on('error', (err) => {
        reject(err);
      });

      // Wait for ready signal
      const readyTimer = setTimeout(() => {
        reject(new Error('Python bridge startup timeout'));
      }, 120000);

      this.once('ready', () => {
        clearTimeout(readyTimer);
        resolve(undefined);
      });
    });
  }

  async sendRequest(method: string, params: unknown): Promise<unknown> {
    if (!this.process) {
      throw new Error('Python bridge not started');
    }

    const id = ++this.requestId;
    const request = {
      jsonrpc: '2.0',
      id,
      method,
      params,
    };

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingRequests.delete(String(id));
        reject(new Error(`Request timed out: ${method}`));
      }, this.config.timeoutMs!);

      this.pendingRequests.set(String(id), { resolve, reject, timer });
      this.process!.stdin?.write(JSON.stringify(request) + '\n');
    });
  }

  async stop(): Promise<void> {
    // Clear all pending requests
    for (const [, request] of this.pendingRequests) {
      clearTimeout(request.timer);
      request.reject(new Error('Python bridge shutting down'));
    }
    this.pendingRequests.clear();

    if (this.process) {
      this.process.kill('SIGTERM');
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (this.process && !this.process.killed) {
        this.process.kill('SIGKILL');
      }
    }
  }

  private processBuffer(): void {
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() || '';

    for (const line of lines) {
      try {
        const response = JSON.parse(line);

        if (response.jsonrpc === '2.0' && response.id) {
          const pending = this.pendingRequests.get(String(response.id));
          if (pending) {
            clearTimeout(pending.timer);
            this.pendingRequests.delete(String(response.id));

            if (response.error) {
              pending.reject(new Error(response.error.message));
            } else {
              pending.resolve(response.result);
            }
          }
        } else if (response.event) {
          this.emit(response.event, response.data);
          if (response.event === 'ready') {
            this.emit('ready');
          }
        }
      } catch {
        // Skip malformed lines
      }
    }
  }
}
