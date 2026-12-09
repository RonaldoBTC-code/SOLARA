import assert from 'node:assert/strict'
import test from 'node:test'
import { deliveryCities } from '../src/lib/ecuador-delivery.ts'
import { cantonsByProvince } from '../src/lib/ecuador-cantons.ts'
import { listCourierOffers } from '../src/lib/courier-comparison.ts'

test('courier estimates account for weight and known city surcharges', () => {
  const [quito] = listCourierOffers('Quito', 1.5, 'price')
  assert.equal(quito.id, 'comex')
  assert.equal(quito.cents, 1425)
  assert.equal(quito.priceKind, 'estimate')

  const cuenca = listCourierOffers('Cuenca', 2, 'price')
  assert.equal(cuenca.find(({ id }) => id === 'comex').priceKind, 'partial')
  assert.equal(cuenca.find(({ id }) => id === 'micompra').cents, 750)
  assert.equal(listCourierOffers('Otra ciudad', 1, 'price').find(({ id }) => id === 'micompra').cents, undefined)
})

test('shares CONALI destinations without treating selectable cities as quoted routes', () => {
  assert.equal(Object.keys(cantonsByProvince).length, 24)
  assert.equal(Object.values(cantonsByProvince).flat().length, 222)
  const carchi = deliveryCities('carchi')
  assert.equal(carchi.length, 6)
  assert.equal(carchi[0].id, 'tulcan')
  assert.ok(carchi.some(({ name }) => name === 'Montúfar (San Gabriel)'))
  assert.ok(carchi.some(({ name }) => name === 'Espejo (El Ángel)'))
  assert.ok(listCourierOffers('Tulcán', 1, 'price').every(({ priceKind }) => priceKind !== 'estimate'))
  assert.ok(listCourierOffers('Espejo (El Ángel)', 1, 'price').every(({ priceKind }) => priceKind !== 'estimate'))
  assert.deepEqual(deliveryCities('constructor'), [])
})

test('ordering by time uses comparable destination windows before unconfirmed options', () => {
  const [guayaquil] = listCourierOffers('Guayaquil', 1, 'delivery')
  assert.equal(guayaquil.id, 'micompra')
  assert.equal(guayaquil.delivery, '6–11 días · estándar')
  assert.equal(guayaquil.priceKind, 'partial')
})
