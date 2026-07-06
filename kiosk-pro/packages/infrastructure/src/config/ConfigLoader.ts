import { z } from 'zod';
import { config as dotenvConfig } from 'dotenv';
import fs from 'fs';
import fsPromises from 'fs/promises';
import { getLogger } from '../observability/logger';

export const ConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),

  DATABASE_URL: z.string().default('file:./data/kiosk.db'),
  DATABASE_POOL_SIZE: z.coerce.number().default(10),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRY: z.string().default('24h'),
  ADMIN_CREDENTIALS: z.string().regex(/^[^:]+:[^:]+$/),

  P2P_ENABLED: z.coerce.boolean().default(true),
  P2P_PORT: z.coerce.number().default(3001),
  P2P_SHARED_SECRET: z.string().min(16),
  P2P_MAX_PEERS: z.coerce.number().default(10),

  FACE_MODEL_PATH: z.string().default('./models/buffalo_l'),
  FACE_DETECTION_THRESHOLD: z.coerce.number().min(0).max(1).default(0.6),
  FACE_MAX_WORKERS: z.coerce.number().default(2),

  POS_ENABLED: z.coerce.boolean().default(false),
  POS_TYPE: z.enum(['verifone', 'transbank']).optional(),
  POS_IP: z.string().ip().optional(),
  POS_PORT: z.coerce.number().optional(),

  UPDATE_SERVER_URL: z.string().url().default('https://updates.kiosk-pro.io'),
  UPDATE_CHANNEL: z.enum(['stable', 'beta', 'alpha']).default('stable'),

  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  SENTRY_DSN: z.string().url().optional(),
  JAEGER_ENDPOINT: z.string().url().optional(),
  METRICS_PORT: z.coerce.number().default(9090),
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export function loadConfig(): AppConfig {
  const envFiles = [
    '.env.local',
    `.env.${process.env.NODE_ENV || 'development'}`,
    '.env',
  ];

  for (const file of envFiles) {
    try {
      dotenvConfig({ path: file, override: false });
    } catch {
      // Ignore missing env files
    }
  }

  const result = ConfigSchema.safeParse(process.env);

  if (!result.success) {
    console.error('Configuration validation failed:');
    for (const issue of result.error.issues) {
      console.error(`  ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  return result.data;
}

export class RuntimeConfig {
  private config: AppConfig;
  private watchers: Set<(config: AppConfig) => void> = new Set();
  private watcher?: fs.FSWatcher;

  constructor(initial: AppConfig) {
    this.config = initial;

    if (process.env.NODE_ENV === 'development') {
      this.watchRuntimeConfig();
    }
  }

  get(): AppConfig {
    return this.config;
  }

  update(partial: Partial<AppConfig>): void {
    this.config = { ...this.config, ...partial };
    this.watchers.forEach((cb) => cb(this.config));
  }

  onChange(callback: (config: AppConfig) => void): () => void {
    this.watchers.add(callback);
    return () => this.watchers.delete(callback);
  }

  private watchRuntimeConfig(): void {
    try {
      const watcher = fs.watch('./config', (eventType, filename) => {
        if (filename === 'runtime.json') {
          this.reload().catch((err) => {
            getLogger().warn({ err }, 'Failed to reload runtime config');
          });
        }
      });
      this.watcher = watcher;

      process.on('SIGTERM', () => watcher.close());
    } catch {
      // Config directory may not exist in dev
    }
  }

  private async reload(): Promise<void> {
    try {
      const raw = await fsPromises.readFile('./config/runtime.json', 'utf-8');
      const updates = JSON.parse(raw);
      this.update(updates);
      getLogger().info({ updates }, 'Runtime config reloaded');
    } catch (err) {
      getLogger().warn({ err }, 'Failed to reload runtime config');
    }
  }

  stop(): void {
    this.watcher?.close();
  }
}
