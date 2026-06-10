import assert from 'node:assert/strict'
import test from 'node:test'
import './helpers/registerSharedAlias.mjs'

const { normalizeProductCatalogSource } = await import('../composables/services/useProductService.ts?productCatalogStatusTests')

test('product catalog source headers preserve cache provenance for the kiosk banner', () => {
  assert.equal(normalizeProductCatalogSource('origin'), 'api')
  assert.equal(normalizeProductCatalogSource('local-cache'), 'local-cache')
  assert.equal(normalizeProductCatalogSource('peer-cache'), 'peer-cache')
  assert.equal(normalizeProductCatalogSource('local-fallback'), 'local-fallback')
  assert.equal(normalizeProductCatalogSource(null), 'api')
  assert.equal(normalizeProductCatalogSource('unknown-source'), 'api')
})
