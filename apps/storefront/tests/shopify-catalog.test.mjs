import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyShopifyPrices, retainAvailableCartItems } from '../src/lib/shopify-catalog.ts'

const product = (dropi_id, cents = 1000) => ({
  dropi_id, name: `P${dropi_id}`, spf: null, package_size: '1', reference_price_cents: cents, image_urls: [],
})

test('lists only products and combos that Shopify can sell, at the Shopify price', () => {
  const catalog = {
    products: [product(1), product(2), product(3)],
    combos: [
      { slug: 'uno-dos', name: 'Combo 1+2', description: '', priceCents: 1500, products: [product(1), product(2)] },
      { slug: 'uno-tres', name: 'Combo 1+3', description: '', priceCents: 1500, products: [product(1), product(3)] },
    ],
  }
  const result = applyShopifyPrices(catalog, { 1: 1890, 2: 1490, 3: null, 'combo-uno-dos': 3290 })

  assert.deepEqual(result.products.map(({ dropi_id, reference_price_cents }) => [dropi_id, reference_price_cents]), [[1, 1890], [2, 1490]])
  assert.deepEqual(result.combos.map(({ slug, priceCents }) => [slug, priceCents]), [['uno-dos', 3290]])
  assert.equal(result.combos[0].products[0].reference_price_cents, 1890)
  assert.equal(catalog.products[0].reference_price_cents, 1000, 'no modifica el catálogo original')
})

test('ignores invalid Shopify prices', () => {
  const result = applyShopifyPrices({ products: [product(1), product(2)], combos: [] }, { 1: 0, 2: 12.5 })
  assert.equal(result.products.length, 0)
})

test('removes old cart lines without deleting purchasable items or their quantities', () => {
  const catalog = {
    products: [product(1), product(2)],
    combos: [
      { slug: 'actual', name: 'Combo actual', description: '', priceCents: 1500, products: [product(1), product(2)] },
      { slug: 'anterior', name: 'Combo anterior', description: '', priceCents: 1500, products: [product(1), product(2)] },
    ],
  }
  const listed = applyShopifyPrices(catalog, { 1: 1000, 2: 1000, 'combo-actual': 2000 })
  const saved = { 1: 4, 99: 2, 'combo:actual': 2, 'combo:anterior': 1 }
  assert.deepEqual(retainAvailableCartItems(saved, listed), { 1: 4, 'combo:actual': 2 })
  assert.equal(saved[99], 2)
})
