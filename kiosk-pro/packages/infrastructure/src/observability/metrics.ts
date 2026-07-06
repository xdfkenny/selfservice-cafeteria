import { Registry, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';

export const registry = new Registry();
collectDefaultMetrics({ register: registry });

export const orderMetrics = {
  created: new Counter({
    name: 'kiosk_orders_created_total',
    help: 'Total orders created',
    labelNames: ['payment_method', 'status'],
    registers: [registry],
  }),
  completed: new Counter({
    name: 'kiosk_orders_completed_total',
    help: 'Total orders completed',
    labelNames: ['payment_method'],
    registers: [registry],
  }),
  value: new Histogram({
    name: 'kiosk_order_value_clp',
    help: 'Order value distribution',
    buckets: [1000, 5000, 10000, 20000, 50000, 100000],
    registers: [registry],
  }),
  duration: new Histogram({
    name: 'kiosk_order_duration_seconds',
    help: 'Time from creation to completion',
    buckets: [5, 10, 30, 60, 120, 300],
    registers: [registry],
  }),
};

export const faceMetrics = {
  enrollmentAttempts: new Counter({
    name: 'kiosk_face_enrollments_total',
    help: 'Face enrollment attempts',
    labelNames: ['success'],
    registers: [registry],
  }),
  recognitionLatency: new Histogram({
    name: 'kiosk_face_recognition_latency_ms',
    help: 'Face recognition latency',
    buckets: [50, 100, 200, 500, 1000, 2000],
    registers: [registry],
  }),
  activeRecords: new Gauge({
    name: 'kiosk_face_active_records',
    help: 'Number of enrolled face records',
    registers: [registry],
  }),
};

export const p2pMetrics = {
  peersConnected: new Gauge({
    name: 'kiosk_p2p_peers_connected',
    help: 'Currently connected P2P peers',
    registers: [registry],
  }),
  syncLatency: new Histogram({
    name: 'kiosk_p2p_sync_latency_ms',
    help: 'P2P sync operation latency',
    buckets: [10, 50, 100, 500, 1000],
    registers: [registry],
  }),
  cacheHits: new Counter({
    name: 'kiosk_p2p_cache_hits_total',
    help: 'P2P cache hits',
    registers: [registry],
  }),
  cacheMisses: new Counter({
    name: 'kiosk_p2p_cache_misses_total',
    help: 'P2P cache misses',
    registers: [registry],
  }),
};

export const systemMetrics = {
  idleTime: new Gauge({
    name: 'kiosk_idle_time_seconds',
    help: 'Time since last user interaction',
    registers: [registry],
  }),
  updateCheckLatency: new Histogram({
    name: 'kiosk_update_check_latency_ms',
    help: 'Update check latency',
    registers: [registry],
  }),
  printerErrors: new Counter({
    name: 'kiosk_printer_errors_total',
    help: 'Printer error events',
    labelNames: ['error_type'],
    registers: [registry],
  }),
};

export async function metricsHandler(_request: any, reply: any) {
  reply.header('Content-Type', registry.contentType);
  reply.send(await registry.metrics());
}
