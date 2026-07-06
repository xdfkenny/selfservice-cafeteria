import type { FastifyInstance } from 'fastify';
import { fastifySwagger } from '@fastify/swagger';

export async function registerOpenAPI(fastify: FastifyInstance) {
  await fastify.register(fastifySwagger, {
    openapi: {
      info: {
        title: 'Kiosk Pro API',
        description: 'Enterprise kiosk management API',
        version: '2.0.0',
        contact: { name: 'Support', email: 'support@kiosk-pro.io' },
      },
      servers: [
        { url: 'http://localhost:3000', description: 'Local development' },
        { url: 'https://api.kiosk-pro.io', description: 'Production' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
          apiKey: {
            type: 'apiKey',
            in: 'header',
            name: 'X-API-Key',
          },
        },
      },
    },
  });

  fastify.get('/docs/openapi.json', async (_request, reply) => {
    reply.send(fastify.swagger());
  });
}
