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

test('withholds the checkout for unlinked products and mixes linked shipping profiles', () => {
  const mixed = getShopifyCheckout([duo, line('1500000631', 'Visera CJ'), line('combo:mangas', 'Combo')])
  assert.equal(mixed.href, null)
  assert.deepEqual(mixed.pending, ['Visera CJ', 'Combo'])
  const unsupported = getShopifyCheckout([line('48882', 'Botella sin vincular')])
  assert.equal(unsupported.hasLinkedProducts, false)
  assert.equal(unsupported.href, null)
  assert.equal(getShopifyCheckout([duo, cotton]).href, `${shop}/cart/71318904930492:1,71319127130300:1`)
  assert.equal(getShopifyCheckout([duo, disaar]).href, `${shop}/cart/71318904930492:1,71319127425212:1`)
})

test('sends quantities to Shopify and caps each variant', () => {
  assert.equal(getShopifyCheckout([line('148108', 'Dúo TOCOBO', 3)]).href, `${shop}/cart/71318904930492:3`)
  const tooMany = getShopifyCheckout([line('148108', 'Dúo TOCOBO', 11)])
  assert.equal(tooMany.href, null)
  assert.deepEqual(tooMany.quantityLimits, ['Dúo TOCOBO'])
  assert.equal(getShopifyCheckout([line('148108', 'Dúo TOCOBO', 0)]).href, null)
  assert.equal(getShopifyCheckout([line('148108', 'Dúo TOCOBO', 2)]).shippingCents, undefined)
})

test('expands the accessory combo into the same two Shopify variants and adds up repeats', () => {
  assert.equal(getShopifyCheckout([sleeves]).href, `${shop}/cart/71319129489596:1`)
  assert.equal(getShopifyCheckout([hat]).href, `${shop}/cart/71319129522364:1`)
  assert.equal(getShopifyCheckout([accessoryBundle]).href, `${shop}/cart/71319129489596:1,71319129522364:1`)
  assert.equal(getShopifyCheckout([accessoryBundle]).href, getShopifyCheckout([sleeves, hat]).href)
  assert.equal(getShopifyCheckout([sleeves, accessoryBundle]).href, `${shop}/cart/71319129489596:2,71319129522364:1`)
  assert.equal(getShopifyCheckout([{ ...accessoryBundle, quantity: 2 }]).href, `${shop}/cart/71319129489596:2,71319129522364:2`)
  assert.deepEqual(getShopifyCheckout([{ ...accessoryBundle, quantity: 10 }, hat]).quantityLimits, ['Sombrero'])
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
    assert.equal(getShopifyCheckout([bundle, sleeves]).shippingCents, undefined)
    const repriced = getShopifyCheckout([{ ...bundle, item: { ...bundle.item, priceCents: priceCents + 100 } }])
    assert.equal(repriced.href, shop + '/cart/' + variant + ':1')
    assert.equal(repriced.shippingCents, undefined)
  }
  const bottle = line('144782', 'Botella')
  bottle.item.priceCents = 1890
  assert.equal(getShopifyCheckout([bottle]).href, shop + '/cart/71320245862588:1')
  assert.equal(getShopifyCheckout([bottle]).shippingCents, 504)
})

test('keeps both CJ accessories in the selected checkout market and applies its quantity limit', () => {
  const visor = line('1500000631', 'Visera CJ')
  const cap = line('1500000632', 'Gorra CJ')

  for (const country of ['US', 'CA', 'ES', 'MX']) {
    const result = getShopifyCheckout(
      [{ ...visor, quantity: 2 }, { ...cap, quantity: 2 }],
      'https://solaraec.myshopify.com',
      country,
    )
    const checkout = new URL(result.href)
    assert.equal(checkout.pathname, '/buy/71320391844028:2,71320391876796:2')
    assert.equal(checkout.searchParams.get('context/address_country'), country)
    assert.equal(result.shippingCents, undefined)
  }

  assert.equal(getShopifyCheckout([visor, cap], shop, 'EC').href, null)
  assert.equal(getShopifyCheckout([duo, cap], shop, 'MX').href, null)
  assert.equal(new URL(getShopifyCheckout([{ ...visor, quantity: 4 }], shop, 'CA').href).pathname, '/buy/71320391844028:4')
  const overLimit = getShopifyCheckout([{ ...visor, quantity: 2 }, { ...cap, quantity: 3 }], shop, 'CA')
  assert.equal(overLimit.href, null)
  assert.deepEqual(overLimit.quantityLimits, ['Visera CJ', 'Gorra CJ'])
})
