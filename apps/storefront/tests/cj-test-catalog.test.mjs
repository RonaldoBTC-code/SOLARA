import assert from 'node:assert/strict'
import test from 'node:test'
import { cjTestCatalog, getCjTestQuote } from '../src/lib/cj-test-catalog.ts'

const pair = cjTestCatalog.products.map(({ dropi_id, reference_price_cents }) => ({
  productId: dropi_id, unitPriceCents: reference_price_cents, quantity: 1,
}))

test('quotes one CJ visor and one cap together to ZIP 10001', () => {
  const quote = getCjTestQuote([...pair].reverse(), '10001')
  assert.equal(quote.carrier, 'CJPacket Ordinary')
  assert.equal(quote.cents, 784)
  assert.equal(pair.reduce((subtotal, line) => subtotal + line.unitPriceCents * line.quantity, 0) + quote.cents, 1184)
})

test('withholds the joint shipping rate for other destinations, products, prices and quantities', () => {
  assert.equal(getCjTestQuote(pair, '10002'), undefined)
  assert.equal(getCjTestQuote(pair.slice(0, 1), '10001'), undefined)
  assert.equal(getCjTestQuote([pair[0], { ...pair[1], quantity: 2 }], '10001'), undefined)
  assert.equal(getCjTestQuote([pair[0], { ...pair[1], productId: 40580 }], '10001'), undefined)
  assert.equal(getCjTestQuote([pair[0], { ...pair[1], unitPriceCents: 200 }], '10001'), undefined)
})
