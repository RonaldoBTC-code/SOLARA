import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getShopifyCheckout } from '../src/lib/shopify-checkout.ts'

const line = (id, name, quantity = 1) => ({ item: { id, name }, quantity })
const duo = line('148108', 'Dúo TOCOBO')
const cotton = line('134506', 'Cotton Soft')
const cica = line('134507', 'Cica Cooling')
const disaar = line('40580', 'Disaar FPS 50')
const shop = 'https://mvj0yg-qd.myshopify.com'

test('hands off the duo and both individual bars to their Shopify variants', () => {
  assert.equal(getShopifyCheckout([]), null)
  assert.equal(getShopifyCheckout([duo]).href, `${shop}/cart/71318904930492:1`)
  assert.equal(getShopifyCheckout([cotton]).href, `${shop}/cart/71319127130300:1`)
  assert.equal(getShopifyCheckout([cica]).href, `${shop}/cart/71319127097532:1`)
  assert.equal(getShopifyCheckout([cotton, cica]).href, `${shop}/cart/71319127130300:1,71319127097532:1`)
  assert.equal(getShopifyCheckout([disaar]).href, `${shop}/cart/71319127425212:1`)
})

test('withholds the checkout for unsupported cart lines and untested shipping combinations', () => {
  const mixed = getShopifyCheckout([duo, line('1500000631', 'Visera CJ'), line('combo:mangas', 'Combo')])
  assert.equal(mixed.href, null)
  assert.deepEqual(mixed.pending, ['Visera CJ', 'Combo'])
  const unsupported = getShopifyCheckout([line('78455', 'Mangas')])
  assert.equal(unsupported.hasLinkedProducts, false)
  assert.equal(unsupported.href, null)
  assert.equal(getShopifyCheckout([duo, cotton]).needsSeparateCheckout, true)
  assert.equal(getShopifyCheckout([duo, cotton]).href, null)
  assert.equal(getShopifyCheckout([duo, disaar]).href, null)
  const multiple = getShopifyCheckout([line('148108', 'Dúo TOCOBO', 2)])
  assert.equal(multiple.href, null)
  assert.deepEqual(multiple.quantityLimits, ['Dúo TOCOBO'])
})
