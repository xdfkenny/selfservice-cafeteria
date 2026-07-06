import type { FastifyInstance } from 'fastify';

export async function adminRoutes(app: FastifyInstance) {
  app.get('/dashboard', async (_request, _reply) => {
    return {
      stats: {
        totalOrders: 0,
        totalRevenue: 0,
        activeProducts: 0,
        totalFaceRecords: 0,
      },
    };
  });

  app.get('/audit-logs', async (_request, _reply) => {
    return { logs: [] };
  });

  app.get('/config', async (_request, _reply) => {
    return { config: {} };
  });

  app.put('/config', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });
}
