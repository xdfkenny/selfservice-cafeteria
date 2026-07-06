import type { FastifyInstance } from 'fastify';

export async function orderRoutes(app: FastifyInstance) {
  app.get('/', async (_request, _reply) => {
    return { orders: [], total: 0 };
  });

  app.get<{ Params: { id: string } }>('/:id', async (_request, _reply) => {
    return { order: null };
  });

  app.post('/', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.post<{ Params: { id: string } }>('/:id/cancel', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.get('/recent', async (_request, _reply) => {
    return { orders: [] };
  });

  app.get('/revenue', async (_request, _reply) => {
    return { revenue: 0, count: 0 };
  });
}
