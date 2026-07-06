import { describe, it, expect } from 'vitest';
import { PactV3 } from '@pact-foundation/pact';
import { MatchersV3 } from '@pact-foundation/pact';

const provider = new PactV3({
  consumer: 'kiosk-pro-api',
  provider: 'andino-api',
  dir: './pacts',
});

describe('Andino API Contract', () => {
  it('should return product list', async () => {
    await provider
      .given('products exist')
      .uponReceiving('a request for all products')
      .withRequest({
        method: 'GET',
        path: '/api/v1/products',
        headers: { Authorization: 'Bearer token' },
      })
      .willRespondWith({
        status: 200,
        body: MatchersV3.eachLike({
          id: MatchersV3.uuid(),
          sku: MatchersV3.string(),
          name: MatchersV3.string(),
          price: MatchersV3.integer(),
          stock: MatchersV3.integer(),
        }),
      });

    await provider.executeTest(async (mockserver: any) => {
      const response = await fetch(`${mockserver.url}/api/v1/products`, {
        headers: { Authorization: 'Bearer token' },
      });
      const products = await response.json();
      expect(products).toBeDefined();
      expect(products.length).toBeGreaterThan(0);
    });
  });
});
