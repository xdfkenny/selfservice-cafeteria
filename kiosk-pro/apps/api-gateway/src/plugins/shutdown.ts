import type { FastifyInstance } from 'fastify';
import { getLogger } from '@kiosk-pro/infrastructure';

export async function gracefulShutdown(
  app: FastifyInstance,
  deps: {
    db?: { close: () => Promise<void> };
    p2pNetwork?: { stop: () => Promise<void> };
    faceService?: { shutdown: () => Promise<void> };
  } = {},
  signal: string,
) {
  const logger = getLogger();
  logger.info({ signal }, 'Starting graceful shutdown...');

  const shutdownTimeout = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);

  try {
    await app.close();

    if (deps.db) await deps.db.close();
    if (deps.p2pNetwork) await deps.p2pNetwork.stop();
    if (deps.faceService) await deps.faceService.shutdown();

    clearTimeout(shutdownTimeout);
    logger.info('Graceful shutdown complete');
    process.exit(0);
  } catch (err) {
    logger.error({ err }, 'Error during graceful shutdown');
    process.exit(1);
  }
}

export function registerShutdownHandlers(
  app: FastifyInstance,
  deps?: Parameters<typeof gracefulShutdown>[1],
) {
  const logger = getLogger();

  process.on('SIGTERM', () => gracefulShutdown(app, deps, 'SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown(app, deps, 'SIGINT'));

  process.on('uncaughtException', (err) => {
    logger.fatal({ err }, 'Uncaught exception');
    gracefulShutdown(app, deps, 'uncaughtException');
  });

  process.on('unhandledRejection', (reason) => {
    logger.fatal({ reason }, 'Unhandled rejection');
  });
}
