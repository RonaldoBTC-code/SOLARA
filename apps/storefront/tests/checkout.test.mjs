import assert from 'node:assert/strict'
import test from 'node:test'
import { getTestCharge, simulateTestPayment } from '../src/lib/checkout-test.ts'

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
