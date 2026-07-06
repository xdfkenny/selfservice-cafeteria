import type { FastifyInstance } from 'fastify';

export async function authRoutes(app: FastifyInstance) {
  app.post('/login', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.post('/logout', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.get('/session', async (_request, _reply) => {
    return { authenticated: false };
  });
}
