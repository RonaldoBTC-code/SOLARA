import test from 'node:test'
import assert from 'node:assert/strict'
import { productCategory } from '../src/lib/catalog-categories.ts'
import { shippingDestinations } from '../src/lib/ecuador-delivery.ts'
import { provinces } from '../src/lib/solar-location.ts'
import { activeReferral, applyDemoSaleEvent, demoCommission, quoteDemoShipping, referralWindowMs } from '../src/lib/demo-commerce.ts'

const combo = [
  { productId: 78455, unitPriceCents: 1490, quantity: 1 },
  { productId: 179293, unitPriceCents: 1790, quantity: 1 },
]
const pending = {
  id: 'demo-1', channel: 'checkout', label: 'Mangas y sombrero', promoter: 'solara-demo',
  commissionCents: 100, delivered: false, paid: false, reversed: false,
}

test('quotes the combo in Guayaquil and Cuenca using the existing reference rates', () => {
  for (const [city, shipping, total] of [['guayaquil', 351, 3631], ['cuenca', 493, 3773]]) {
    const quote = quoteDemoShipping(combo, city)
    assert.equal(quote.status, 'quoted')
    assert.equal(quote.shipments.length, 1)
    assert.equal(quote.cents, shipping)
    assert.equal(3280 + quote.cents, total)
  }
})

test('quotes Gintracom only for one of each TOCOBO stick at the declared prices', () => {
  const cotton = { productId: 134506, unitPriceCents: 1500, quantity: 1 }
  const cica = { productId: 134507, unitPriceCents: 1500, quantity: 1 }
  const subtotal = cotton.unitPriceCents + cica.unitPriceCents

  for (const [city, cents, total] of [['quito', 350, 3350], ['guayaquil', 511, 3511], ['cuenca', 511, 3511]]) {
    assert.deepEqual(quoteDemoShipping([cica, cotton], city), {
      status: 'quoted', shipments: [{ warehouse: 'Envío Dropi', carrier: 'GINTRACOM', cents }], cents,
    })
    assert.equal(subtotal + cents, total)
  }

  for (const lines of [[cotton], [cotton, cotton], [cotton, { ...cica, quantity: 2 }],
    [cotton, { ...cica, unitPriceCents: 1499 }], [cotton, cica, combo[0]]]) {
    assert.deepEqual(quoteDemoShipping(lines, 'quito'), { status: 'no-quote' })
  }
})

test('classifies supplier bundles alongside catalog combos without reclassifying single sticks', () => {
  const sunscreen = { package_size: 'Protección solar', spf: null }
  assert.equal(productCategory({ ...sunscreen, name: 'Dúo TOCOBO Cotton y Cica Cooling' }), 'Combos')
  assert.equal(productCategory({ ...sunscreen, name: 'TOCOBO Cotton Soft' }), 'Protección solar')
  assert.equal(productCategory({ ...sunscreen, package_size: 'Combos', name: 'Set TOCOBO' }), 'Combos')
})

test('quotes the packaged TOCOBO duo at USD 20 only on verified routes', () => {
  const duo = { productId: 148108, unitPriceCents: 2000, quantity: 1 }
  for (const [city, cents] of [['quito', 345], ['guayaquil', 506], ['cuenca', 506]]) {
    assert.deepEqual(quoteDemoShipping([duo], city), {
      status: 'quoted', shipments: [{ warehouse: 'Envío Dropi', carrier: 'GINTRACOM', cents }], cents,
    })
  }
  assert.deepEqual(quoteDemoShipping([duo], 'puerto-baquerizo-moreno'), { status: 'no-quote' })
  assert.deepEqual(quoteDemoShipping([{ ...duo, quantity: 2 }], 'quito'), { status: 'no-quote' })
  assert.deepEqual(quoteDemoShipping([{ ...duo, unitPriceCents: 1500 }], 'quito'), { status: 'no-quote' })
})

test('covers every province in the selector and withholds unverified island and rural prices', () => {
  assert.equal(new Set(shippingDestinations.map(({ id }) => id)).size, shippingDestinations.length)
  assert.deepEqual(new Set(shippingDestinations.map(({ province }) => province)), new Set(Object.keys(provinces)))

  const sticks = [134506, 134507].map((productId) => ({ productId, unitPriceCents: 1500, quantity: 1 }))
  const quoted = shippingDestinations.filter(({ id }) => quoteDemoShipping(sticks, id).status === 'quoted')
  assert.equal(quoted.length, 31)
  assert.equal(new Set(quoted.map(({ province }) => province)).size, 23)
  assert.deepEqual(quoteDemoShipping(sticks, 'duran'), {
    status: 'quoted', shipments: [{ warehouse: 'Envío Dropi', carrier: 'GINTRACOM', cents: 569 }], cents: 569,
  })
  assert.equal(quoteDemoShipping(sticks, 'sangolqui').cents, 408)
  for (const city of ['puerto-baquerizo-moreno', 'santa-cruz', 'san-cristobal', 'other']) {
    assert.deepEqual(quoteDemoShipping(sticks, city), { status: 'no-quote' })
  }
})

test('handles unavailability and uses both warehouse rates for a split', () => {
  assert.equal(quoteDemoShipping(combo, 'cuenca', 'out-of-stock').status, 'out-of-stock')
  assert.equal(quoteDemoShipping(combo, 'cuenca', 'no-quote').status, 'no-quote')
  assert.equal(quoteDemoShipping(combo, 'other').status, 'no-quote')
  const quote = quoteDemoShipping(combo.map((line, index) => ({ ...line, warehouse: 'Bodega ' + index })), 'cuenca')
  assert.deepEqual(quote.shipments.map((shipment) => shipment.cents), [487, 488])
  assert.equal(quote.cents, 975)
})

test('never reuses an Ecuador shipping rate for an international destination', () => {
  assert.deepEqual(quoteDemoShipping(combo, 'guayaquil', 'reference', 'international'), { status: 'no-quote' })
  assert.deepEqual(quoteDemoShipping(combo, 'cuenca', 'split', 'international'), { status: 'no-quote' })
})

test('attributes for 30 days to the last valid code and rejects future and malformed timestamps', () => {
  const first = { code: 'solara-demo', seenAt: 10 }
  const last = { code: 'solara-demo-2', seenAt: 20 }
  assert.equal(activeReferral(last, 21)?.code, 'solara-demo-2')
  assert.equal(activeReferral(first, 10 + referralWindowMs), null)
  assert.equal(activeReferral(last, 19), null)
  assert.equal(activeReferral({ ...last, code: 'other,code' }, 21), null)
})

test('confirms once after delivery and payment, then reverses on return', () => {
  const delivered = applyDemoSaleEvent(pending, 'delivered')
  assert.equal(demoCommission([delivered], pending.promoter), 0)
  const paid = applyDemoSaleEvent(delivered, 'paid')
  assert.equal(demoCommission([paid, applyDemoSaleEvent(paid, 'paid')], pending.promoter), 100)
  const reversed = applyDemoSaleEvent(paid, 'returned')
  assert.equal(demoCommission([reversed], pending.promoter), 0)
  assert.deepEqual(applyDemoSaleEvent(reversed, 'paid'), reversed)
})

test('a click on an affiliate offer only earns simulated commission after a store confirmation', () => {
  const visit = { ...pending, channel: 'affiliate' }
  assert.equal(demoCommission([], pending.promoter), 0)
  assert.equal(demoCommission([applyDemoSaleEvent(visit, 'paid')], pending.promoter), 0)
  const converted = applyDemoSaleEvent(visit, 'confirmed-by-store')
  assert.equal(demoCommission([converted, converted], pending.promoter), 100)
  assert.equal(demoCommission([converted], 'solara-demo-2'), 0)
})
