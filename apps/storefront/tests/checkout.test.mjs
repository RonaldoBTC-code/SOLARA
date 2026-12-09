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

test('quotes the cheapest carrier and total for each accessory and destination', () => {
  for (const [productId, unitPriceCents, city, carrier, costCents, total] of [
    [78455, 1490, 'guayaquil', 'GINTRACOM', 341, 1831],
    [78455, 1490, 'cuenca', 'SERVIENTREGA', 487, 1977],
    [179293, 1790, 'guayaquil', 'SERVIENTREGA', 365, 2155],
    [179293, 1790, 'cuenca', 'SERVIENTREGA', 488, 2278],
  ]) {
    const rates = getDropiTestRates([{ productId, unitPriceCents, quantity: 1 }], city)
    assert.deepEqual(rates[0], { carrier, costCents })
    assert.equal(rates.some((rate) => rate.carrier === 'VELOCES'), city === 'guayaquil')
    assert.equal(getTestCharge(unitPriceCents + costCents, 'usd').minorUnits, BigInt(total))
    assert.equal(getTestCharge(unitPriceCents + costCents, 'usdc').minorUnits, BigInt(total) * 10_000n)
  }
})

test('withholds rates for carts and destinations outside the confirmed quote', () => {
  const sleeves = { productId: 78455, unitPriceCents: 1490, quantity: 1 }
  for (const lines of [[], [disaar, disaar], [{ ...disaar, quantity: 2 }], [{ ...disaar, unitPriceCents: 1801 }],
    [disaar, sleeves], [{ ...sleeves, unitPriceCents: 1491 }], [{ ...sleeves, productId: 99999 }]]) {
    assert.deepEqual(getDropiTestRates(lines, 'guayaquil'), [])
  }

  assert.deepEqual(getDropiTestRates([disaar], ''), [])
  assert.deepEqual(getDropiTestRates([disaar], 'ambato'), [])
})

test('uses the combined Dropi quote when the cart contains one of each accessory', () => {
  const sleeves = { productId: 78455, unitPriceCents: 1490, quantity: 1 }
  const hat = { productId: 179293, unitPriceCents: 1790, quantity: 1 }
  const subtotal = sleeves.unitPriceCents + hat.unitPriceCents

  const [guayaquil] = getDropiTestRates([sleeves, hat], 'guayaquil')
  const [cuenca] = getDropiTestRates([hat, sleeves], 'cuenca')
  assert.deepEqual(guayaquil, { carrier: 'GINTRACOM', costCents: 351 })
  assert.deepEqual(cuenca, { carrier: 'SERVIENTREGA', costCents: 493 })
  assert.equal(getTestCharge(subtotal + guayaquil.costCents, 'usd').minorUnits, 3631n)
  assert.equal(getTestCharge(subtotal + cuenca.costCents, 'usdc').minorUnits, 37_730_000n)
  assert.deepEqual(getDropiTestRates([sleeves, { ...hat, quantity: 2 }], 'cuenca'), [])
  assert.deepEqual(getDropiTestRates([sleeves, { ...hat, unitPriceCents: 1800 }], 'cuenca'), [])
})

test('uses the separate Dropi rates for the bottle and sleeves bundle', () => {
  const sleeves = { productId: 78455, unitPriceCents: 1490, quantity: 1 }
  const bottle = { productId: 144782, unitPriceCents: 1890, quantity: 1 }
  const subtotal = sleeves.unitPriceCents + bottle.unitPriceCents

  const [guayaquil] = getDropiTestRates([sleeves, bottle], 'guayaquil')
  const [cuenca] = getDropiTestRates([bottle, sleeves], 'cuenca')
  assert.deepEqual(guayaquil, { carrier: 'GINTRACOM', costCents: 353 })
  assert.deepEqual(cuenca, { carrier: 'SERVIENTREGA', costCents: 494 })
  assert.equal(getTestCharge(subtotal + guayaquil.costCents, 'usd').minorUnits, 3733n)
  assert.equal(getTestCharge(subtotal + cuenca.costCents, 'usdc').minorUnits, 38_740_000n)
  assert.deepEqual(getDropiTestRates([bottle], 'cuenca'), [])
  assert.deepEqual(getDropiTestRates([sleeves, { ...bottle, quantity: 2 }], 'cuenca'), [])
  assert.deepEqual(getDropiTestRates([sleeves, { ...bottle, unitPriceCents: 1900 }], 'cuenca'), [])
})

test('uses the exact Dropi quote for the retro sunglasses and umbrella bundle', () => {
  const sunglasses = { productId: 151535, unitPriceCents: 1790, quantity: 1 }
  const umbrella = { productId: 151830, unitPriceCents: 1590, quantity: 1 }
  const subtotal = sunglasses.unitPriceCents + umbrella.unitPriceCents

  for (const city of ['guayaquil', 'cuenca']) {
    const rates = getDropiTestRates([umbrella, sunglasses], city)
    assert.deepEqual(rates.map(({ carrier, costCents }) => [carrier, costCents]), [
      ['LAARCOURIER', 512], ['GINTRACOM', 514], ['SERVIENTREGA', 520],
    ])
    assert.equal(getTestCharge(subtotal + rates[0].costCents, 'usd').minorUnits, 3892n)
    assert.equal(getTestCharge(subtotal + rates[0].costCents, 'usdc').minorUnits, 38_920_000n)
  }

  assert.deepEqual(getDropiTestRates([sunglasses], 'cuenca'), [])
  assert.deepEqual(getDropiTestRates([sunglasses, { ...umbrella, quantity: 2 }], 'cuenca'), [])
})
