import type { FastifyInstance, FastifyReply } from 'fastify';
import { sql } from 'drizzle-orm';
import fs from 'fs/promises';
import { getLogger } from '@kiosk-pro/infrastructure';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: Record<string, HealthCheckResult>;
  timestamp: string;
  version: string;
  uptime: number;
}

export interface HealthCheckResult {
  status: 'pass' | 'fail' | 'warn';
  responseTime: number;
  message?: string;
  lastSuccess?: string;
}

type HealthCheck = () => Promise<HealthCheckResult>;

export async function healthPlugin(
  fastify: FastifyInstance,
  options: {
    db?: any;
    faceService?: any;
    p2pNetwork?: any;
  } = {},
) {
  const checks = new Map<string, HealthCheck>();
  const logger = getLogger();

  if (options.db) {
    checks.set('database', async () => {
      const start = performance.now();
      try {
        await options.db.execute(sql`SELECT 1`);
        return {
          status: 'pass' as const,
          responseTime: performance.now() - start,
          lastSuccess: new Date().toISOString(),
        };
      } catch (err: any) {
        return {
          status: 'fail' as const,
          responseTime: performance.now() - start,
          message: err.message,
        };
      }
    });
  }

  if (options.faceService) {
    checks.set('face-worker', async () => {
      const start = performance.now();
      try {
        const status = await options.faceService.getStatus();
        return {
          status: status?.ready ? 'pass' : ('warn' as const),
          responseTime: performance.now() - start,
          message: status?.ready ? undefined : 'Face worker not ready',
        };
      } catch (err: any) {
        return {
          status: 'fail' as const,
          responseTime: performance.now() - start,
          message: err.message,
        };
      }
    });
  }

  if (options.p2pNetwork) {
    checks.set('p2p-network', async () => {
      const start = performance.now();
      try {
        const peers = options.p2pNetwork.getConnectedPeers?.() || [];
        return {
          status: peers.length > 0 ? 'pass' : ('warn' as const),
          responseTime: performance.now() - start,
          message: `${peers.length} peers connected`,
        };
      } catch (err: any) {
        return {
          status: 'fail' as const,
          responseTime: performance.now() - start,
          message: err.message,
        };
      }
    });
  }

  checks.set('disk-space', async () => {
    const start = performance.now();
    try {
      const stats = await fs.statfs(process.env.KIOSK_DATA_ROOT || '.');
      const freePercent = (stats.bavail / stats.blocks) * 100;

      return {
        status:
          freePercent > 10 ? 'pass' : freePercent > 5 ? ('warn' as const) : ('fail' as const),
        responseTime: performance.now() - start,
        message: `${freePercent.toFixed(1)}% disk space remaining`,
      };
    } catch (err: any) {
      return {
        status: 'warn' as const,
        responseTime: performance.now() - start,
        message: err.message,
      };
    }
  });

  fastify.get('/health/live', async () => ({
    status: 'alive',
    timestamp: new Date().toISOString(),
  }));

  fastify.get('/health/ready', async (_request, reply: FastifyReply) => {
    const results: Record<string, HealthCheckResult> = {};
    let overall: HealthStatus['status'] = 'healthy';

    for (const [name, check] of checks) {
      const result = await check();
      results[name] = result;

      if (result.status === 'fail') overall = 'unhealthy';
      else if (result.status === 'warn' && overall === 'healthy')
        overall = 'degraded';
    }

    const status: HealthStatus = {
      status: overall,
      checks: results,
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION || 'unknown',
      uptime: process.uptime(),
    };

    const code = overall === 'unhealthy' ? 503 : 200;
    logger.info({ health: status }, 'Health check completed');
    return reply.code(code).send(status);
  });
}
