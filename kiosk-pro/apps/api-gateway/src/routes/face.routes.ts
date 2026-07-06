import type { FastifyInstance } from 'fastify';

export async function faceRoutes(app: FastifyInstance) {
  app.post('/enroll', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.post('/recognize', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.get<{ Params: { id: string } }>('/records/:id', async (_request, reply) => {
    reply.code(501);
    return { message: 'Not implemented' };
  });

  app.get('/records', async (_request, _reply) => {
    return { records: [] };
  });
}
