import pino from 'pino';
import { AsyncLocalStorage } from 'async_hooks';

export interface LogContext {
  requestId: string;
  traceId: string;
  spanId: string;
  userId?: string;
  kioskId?: string;
  sessionId?: string;
}

const asyncStorage = new AsyncLocalStorage<LogContext | undefined>();

const isDevelopment = process.env.NODE_ENV !== 'production';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  base: {
    service: 'kiosk-pro',
    version: process.env.APP_VERSION || 'unknown',
    environment: process.env.NODE_ENV || 'development',
  },
  formatters: {
    level: (label: string) => ({ level: label }),
    bindings: (bindings: pino.Bindings) => ({
      pid: bindings.pid,
      hostname: bindings.hostname,
    }),
  },
  serializers: {
    err: pino.stdSerializers.err,
    req: (req: any) => ({
      id: req?.id,
      method: req?.method,
      url: req?.url,
      remoteAddress: req?.remoteAddress,
      remotePort: req?.remotePort,
    }),
    res: (res: any) => ({
      statusCode: res?.statusCode,
    }),
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.password',
      '*.pin',
      '*.token',
      '*.secret',
      '*.embedding',
      '*.creditCard',
      '*.cvv',
    ],
    remove: true,
  },
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss Z',
          ignore: 'pid,hostname',
        },
      }
    : undefined,
});

export function createLogger(name: string, level?: string): pino.Logger {
  return pino({
    name,
    level: level || process.env.LOG_LEVEL || 'info',
    transport: isDevelopment
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss Z',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
  });
}

export function getLogger(): pino.Logger {
  const context = asyncStorage.getStore();
  if (!context) return logger;

  return logger.child({
    requestId: context.requestId,
    traceId: context.traceId,
    spanId: context.spanId,
    userId: context.userId,
    kioskId: context.kioskId,
  });
}

export function runWithContext<T>(
  context: LogContext,
  operation: () => T,
): T {
  return asyncStorage.run(context, operation);
}

export function runWithContextAsync<T>(
  context: LogContext,
  operation: () => Promise<T>,
): Promise<T> {
  return asyncStorage.run(context, operation);
}

export function getCurrentContext(): LogContext | undefined {
  return asyncStorage.getStore();
}

export { asyncStorage };
export type { Logger } from 'pino';
