import pino, { type DestinationStream, type Logger, type LoggerOptions } from 'pino'

let logger: Logger | null = null

export const REDACT_PATHS = [
  'adminCredentials',
  'adminSessionSecret',
  'andinoAccessToken',
  'p2pSecret',
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-p2p-token"]',
  '*.pin',
  '*.pinHash',
  '*.password',
  '*.token',
  '*.secret',
]

function loggerOptions(): LoggerOptions {
  return {
    level: process.env.KIOSK_LOG_LEVEL || process.env.LOG_LEVEL || 'info',
    base: {
      service: 'selfservice-cafeteria',
      runtime: 'nitro',
    },
    redact: {
      paths: REDACT_PATHS,
      censor: '[redacted]',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  }
}

export function createKioskLogger(destination?: DestinationStream): Logger {
  return destination ? pino(loggerOptions(), destination) : pino(loggerOptions())
}

export function getLogger(): Logger {
  if (!logger) {
    logger = createKioskLogger()
  }

  return logger
}

export function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : error.stack,
      cause: error.cause instanceof Error ? serializeError(error.cause) : error.cause,
    }
  }

  return {
    message: String(error),
  }
}
