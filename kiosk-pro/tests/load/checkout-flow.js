import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 10 },
    { duration: '5m', target: 10 },
    { duration: '2m', target: 20 },
    { duration: '5m', target: 20 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const catalogRes = http.get(`${__ENV.API_URL}/api/products`);
  check(catalogRes, {
    'catalog status is 200': (r) => r.status === 200,
    'catalog response time < 200ms': (r) => r.timings.duration < 200,
  });

  sleep(2);

  const orderRes = http.post(
    `${__ENV.API_URL}/api/orders`,
    JSON.stringify({
      items: [{ productId: 'prod-1', quantity: 2 }],
      paymentMethod: 'card',
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    },
  );

  check(orderRes, {
    'order created': (r) => r.status === 201,
    'order response time < 300ms': (r) => r.timings.duration < 300,
  });

  sleep(1);
}
