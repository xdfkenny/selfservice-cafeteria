import type { FastifyInstance } from 'fastify';

export async function productRoutes(app: FastifyInstance) {
  app.get('/', async (_request, _reply) => {
    return { products: [], total: 0 };
  });

  app.get<{ Params: { id: string } }>('/:id', async (_request, _reply) => {
    return { product: null };
  });

  app.post('/', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.put<{ Params: { id: string } }>('/:id', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.delete<{ Params: { id: string } }>('/:id', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.get('/categories', async (_request, _reply) => {
    return { categories: [] };
  });

  app.get('/search', async (request, _reply) => {
    const { q } = request.query as { q?: string };
    return { products: [], query: q || '' };
  });
}
