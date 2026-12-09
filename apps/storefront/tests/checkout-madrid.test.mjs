import assert from 'node:assert/strict'
import test from 'node:test'
import { getCjSpainQuote } from '../src/lib/cj-spain-quote.ts'
import { getDropiTestRates } from '../src/lib/dropi-test-shipping.ts'

test('Madrid freight applies only to the exact CJ bundle and postcode', () => {
  const lines = [
    { productId: 1_500_000_631, unitPriceCents: 274, quantity: 1 },
    { productId: 1_500_000_632, unitPriceCents: 126, quantity: 1 },
  ]
  assert.equal(getCjSpainQuote(lines, '28001')?.cents, 665)
  assert.equal(getCjSpainQuote(lines, '10001'), undefined)
  assert.equal(getCjSpainQuote(lines.slice(0, 1), '28001'), undefined)
  assert.equal(getCjSpainQuote([lines[0], { ...lines[1], quantity: 2 }], '28001'), undefined)
})

test('the Quito quote applies only to one Disaar at the quoted product price', () => {
  assert.deepEqual(getDropiTestRates([{ productId: 40580, unitPriceCents: 1800, quantity: 1 }], 'quito')[0],
    { carrier: 'GINTRACOM', costCents: 343 })
  assert.deepEqual(getDropiTestRates([{ productId: 78455, unitPriceCents: 1490, quantity: 1 }], 'quito'), [])
})
