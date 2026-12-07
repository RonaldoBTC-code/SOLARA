import assert from 'node:assert/strict'
import test from 'node:test'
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

test('ordering by time uses comparable destination windows before unconfirmed options', () => {
  const [guayaquil] = listCourierOffers('Guayaquil', 1, 'delivery')
  assert.equal(guayaquil.id, 'micompra')
  assert.equal(guayaquil.delivery, '6–11 días · estándar')
  assert.equal(guayaquil.priceKind, 'partial')
})
