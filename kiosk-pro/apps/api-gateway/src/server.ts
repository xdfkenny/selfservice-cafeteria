import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import sensible from '@fastify/sensible';
import { registerRoutes } from './routes/index.js';
import { createLogger, metricsHandler } from '@kiosk-pro/infrastructure';
import { healthPlugin } from './plugins/health.js';
import { registerOpenAPI } from './plugins/openapi.js';
import { registerShutdownHandlers } from './plugins/shutdown.js';

const logger = createLogger('api-gateway');
const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function buildApp() {
  const app = Fastify({
    logger,
    ajv: {
      customOptions: {
        removeAdditional: 'all',
        coerceTypes: true,
      },
    },
  });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  await app.register(sensible);

  app.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  }));

  await app.register(healthPlugin, { prefix: '/health' });
  app.get('/metrics', metricsHandler);

  await registerOpenAPI(app);
  await registerRoutes(app);

  registerShutdownHandlers(app);

  return app;
}

async function start() {
  try {
    const app = await buildApp();
    await app.listen({ port: PORT, host: HOST });
    logger.info({ port: PORT }, 'API Gateway started');
  } catch (err) {
    logger.error({ err }, 'Failed to start API Gateway');
    process.exit(1);
  }
}

start();

export { buildApp };
