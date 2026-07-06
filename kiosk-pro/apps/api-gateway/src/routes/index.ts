import type { FastifyInstance } from 'fastify';
import { productRoutes } from './product.routes.js';
import { orderRoutes } from './order.routes.js';
import { authRoutes } from './auth.routes.js';
import { faceRoutes } from './face.routes.js';
import { adminRoutes } from './admin.routes.js';
import { p2pRoutes } from './p2p.routes.js';

export async function registerRoutes(app: FastifyInstance) {
  await app.register(productRoutes, { prefix: '/api/products' });
  await app.register(orderRoutes, { prefix: '/api/orders' });
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(faceRoutes, { prefix: '/api/face' });
  await app.register(adminRoutes, { prefix: '/api/admin' });
  await app.register(p2pRoutes, { prefix: '/api/p2p' });
}
