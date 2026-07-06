import type { FastifyInstance } from 'fastify';

export async function p2pRoutes(app: FastifyInstance) {
  app.get('/peers', async (_request, _reply) => {
    return { peers: [] };
  });

  app.get('/status', async (_request, _reply) => {
    return {
      connected: false,
      peers: 0,
      lastSync: null,
    };
  });

  app.post('/sync', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });
}
