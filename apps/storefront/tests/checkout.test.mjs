import assert from 'node:assert/strict'
import test from 'node:test'
import { getTestCharge, simulateTestPayment } from '../src/lib/checkout-test.ts'
import { getDropiTestRates } from '../src/lib/dropi-test-shipping.ts'

test('charges USD in cents and USDC in millionths at the synthetic rate', () => {
  assert.deepEqual(getTestCharge(1801, 'usd'), { currency: 'USD', decimals: 2, minorUnits: 1801n })
  assert.deepEqual(getTestCharge(1801, 'usdc'), { currency: 'USDC', decimals: 6, minorUnits: 18_010_000n })
})

test('rejects zero, negative, fractional and unsafe totals', () => {
  for (const amount of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => getTestCharge(amount, 'usd'), RangeError)
  }
})

test('reports the selected outcome for either currency without changing the charge', () => {
  for (const method of ['usd', 'usdc']) {
    for (const outcome of ['approved', 'declined']) {
      assert.deepEqual(simulateTestPayment(3600, method, outcome), { ...getTestCharge(3600, method), outcome })
    }
  }
})

const disaar = { productId: 40580, unitPriceCents: 1800, quantity: 1 }

test('adds the Dropi shipping cost to the simulated charge for Guayaquil and Cuenca', () => {
  for (const city of ['guayaquil', 'cuenca']) {
    const [rate] = getDropiTestRates([disaar], city)
    assert.deepEqual(rate, { carrier: 'GINTRACOM', costCents: 504 })
    const total = disaar.unitPriceCents + rate.costCents
    assert.equal(simulateTestPayment(total, 'usd', 'approved').minorUnits, 2304n)
    assert.equal(simulateTestPayment(total, 'usdc', 'approved').minorUnits, 23_040_000n)
  }

  const guayaquil = getDropiTestRates([disaar], 'guayaquil')
  const cuenca = getDropiTestRates([disaar], 'cuenca')
  assert.deepEqual(guayaquil.map(({ costCents }) => costCents), [504, 512, 515, 529])
  assert.deepEqual(cuenca.map(({ costCents }) => costCents), [504, 512, 515])
})

test('withholds rates for carts and destinations outside the confirmed quote', () => {
  for (const lines of [[], [disaar, disaar], [{ ...disaar, quantity: 2 }], [{ ...disaar, unitPriceCents: 1801 }],
    [{ ...disaar, productId: 78455 }]]) {
    assert.deepEqual(getDropiTestRates(lines, 'guayaquil'), [])
  }

  assert.deepEqual(getDropiTestRates([disaar], ''), [])
  assert.deepEqual(getDropiTestRates([disaar], 'quito'), [])
})
