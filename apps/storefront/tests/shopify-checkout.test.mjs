import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getShopifyCheckout } from '../src/lib/shopify-checkout.ts'

const line = (id, name, quantity = 1) => ({ item: { id, name }, quantity })
const duo = line('148108', 'Dúo TOCOBO')
const cotton = line('134506', 'Cotton Soft')
const cica = line('134507', 'Cica Cooling')
const disaar = line('40580', 'Disaar FPS 50')
const sleeves = line('78455', 'Mangas')
const hat = line('179293', 'Sombrero')
const accessoryBundle = {
  quantity: 1,
  item: {
    id: 'combo:mangas-sombrero',
    name: 'Combo de mangas y sombrero',
    priceCents: 3280,
    products: [{ dropi_id: 78455 }, { dropi_id: 179293 }],
  },
}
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
  const unsupported = getShopifyCheckout([line('48882', 'Botella sin vincular')])
  assert.equal(unsupported.hasLinkedProducts, false)
  assert.equal(unsupported.href, null)
  assert.equal(getShopifyCheckout([duo, cotton]).needsSeparateCheckout, true)
  assert.equal(getShopifyCheckout([duo, cotton]).href, null)
  assert.equal(getShopifyCheckout([duo, disaar]).href, null)
  const multiple = getShopifyCheckout([line('148108', 'Dúo TOCOBO', 2)])
  assert.equal(multiple.href, null)
  assert.deepEqual(multiple.quantityLimits, ['Dúo TOCOBO'])
})

test('expands the accessory combo into the same two Shopify variants and blocks duplicates', () => {
  assert.equal(getShopifyCheckout([sleeves]).href, `${shop}/cart/71319129489596:1`)
  assert.equal(getShopifyCheckout([hat]).href, `${shop}/cart/71319129522364:1`)
  assert.equal(getShopifyCheckout([accessoryBundle]).href, `${shop}/cart/71319129489596:1,71319129522364:1`)
  assert.equal(getShopifyCheckout([accessoryBundle]).href, getShopifyCheckout([sleeves, hat]).href)
  assert.equal(getShopifyCheckout([sleeves, accessoryBundle]).href, null)
  assert.deepEqual(getShopifyCheckout([accessoryBundle, hat]).quantityLimits, ['Sombrero'])
  assert.equal(getShopifyCheckout([{ ...accessoryBundle, quantity: 2 }]).href, null)
  const changedBundle = { ...accessoryBundle, item: { ...accessoryBundle.item, priceCents: 3190 } }
  assert.equal(getShopifyCheckout([changedBundle]).href, null)
})

test('uses the branded checkout only on the confirmed Shopify domain', () => {
  const branded = "https://solaraec.myshopify.com"
  assert.equal(getShopifyCheckout([duo], branded).href, branded + '/cart/71318904930492:1')
  assert.equal(getShopifyCheckout([duo], branded + '.example').href, shop + '/cart/71318904930492:1')
})
test('uses native bundle variants and exposes only the shipping rate verified for the full cart', () => {
  const cases = [
    ['botella-mangas', 3290, [144782, 78455], '71320249172156'],
    ['gafas-sombrilla', 3380, [151535, 151830], '71320249204924'],
  ]
  for (const [slug, priceCents, ids, variant] of cases) {
    const bundle = {
      quantity: 1,
      item: { id: 'combo:' + slug, name: slug, priceCents, products: ids.map((dropi_id) => ({ dropi_id })) },
    }
    const result = getShopifyCheckout([bundle])
    assert.equal(result.href, shop + '/cart/' + variant + ':1')
    assert.equal(result.shippingCents, 512)
    assert.equal(getShopifyCheckout([bundle, sleeves]).href, null)
  }
  const bottle = line('144782', 'Botella')
  bottle.item.priceCents = 1890
  assert.equal(getShopifyCheckout([bottle]).href, shop + '/cart/71320245862588:1')
  assert.equal(getShopifyCheckout([bottle]).shippingCents, 504)
})
