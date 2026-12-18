import { cartVariants, isCjShopifyCountry } from './shopify-checkout.ts'

export type Basket = Record<string, number>
type Line = { key: string; variant_id: number; quantity: number }
type Cart = { items: Line[] }
type RequestCart = (changes?: Basket) => Promise<Cart>
const savedKey = (country: string) => isCjShopifyCountry(country) ? 'solara.cj-shopify-cart.v1' : 'solara.preview-cart.v1'

export async function cartRequest(changes?: Basket): Promise<Cart> {
  const root = (window as Window & { Shopify?: { routes?: { root?: string } } }).Shopify?.routes?.root || '/'
  const response = await fetch(root + (changes ? 'cart/update.js' : 'cart.js'), {
    method: changes ? 'POST' : 'GET', cache: 'no-store', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: changes ? JSON.stringify({ updates: changes }) : undefined,
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok) throw Error('cart-request')
  const data = await response.json()
  if (!Array.isArray(data.items)) throw Error('cart-response')
  // A checkout address can override localization and reject all destination
  // variants as sold out. Rebind only a confirmed empty basket, once.
  if (changes && data.items.every((line: Line) => line.quantity === 0)) {
    const additions = Object.entries(changes).filter(([, n]) => n > 0)
    const country = sessionStorage.getItem('solara.destination') || ''
    const ids = Object.values(cartVariants(country))
    if (additions.length && additions.every(([id, n]) => ids.includes(id) && Number.isSafeInteger(n))) {
      const check = await cartRequest()
      if (check.items.some(line => line.quantity !== 0)) throw Error('cart-changed')
      const path = additions.map(([id, n]) => id + ':' + n).join(',')
      const url = checkoutForMarket(country, window.location.origin + '/buy/' + path)
      if (!url.startsWith('/buy/')) throw Error('invalid-market')
      await fetch(url + '&continue_to=%2Fcart', {
        credentials: 'same-origin', redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(12000),
      })
      const recovered = await cartRequest()
      const expected = Object.fromEntries(additions)
      if (!equalBasket(Object.fromEntries(recovered.items.filter(line => line.quantity > 0).map(line => [line.variant_id, line.quantity])), expected)) throw Error('quantity-adjusted')
      return recovered
    }
  }
  return data
}

export function unpack(cart: Cart, country: string): Basket {
  const ids = new Map(Object.entries(cartVariants(country)).map(([id, variant]) => [variant, id]))
  const result: Basket = {}
  for (const item of cart.items) {
    // Shopify may echo removed lines from the previous market in update.js.
    if (item.quantity === 0) continue
    const id = ids.get(String(item.variant_id))
    if (!id || result[id] || !Number.isSafeInteger(item.quantity) || item.quantity < 1) throw Error('unsupported-line')
    result[id] = item.quantity
  }
  return result
}

export function equalBasket(a: Basket, b: Basket) {
  return Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([id, n]) => b[id] === n)
}

// Shopify owns the basket. Change only the intended lines, never clear the cart.
export async function reconcile(country: string, expected?: Basket, next?: Basket, request: RequestCart = cartRequest) {
  const native = await request()
  const current = unpack(native, country)
  if (!expected || !next) return current
  if (!equalBasket(current, expected)) throw Error('cart-changed')
  const variants = cartVariants(country)
  const updates: Basket = {}
  for (const id of new Set([...Object.keys(current), ...Object.keys(next)])) {
    const quantity = next[id] ?? 0
    if (!variants[id] || !Number.isSafeInteger(quantity) || quantity < 0) throw Error('invalid-line')
    if (quantity === current[id]) continue
    const line = native.items.find(item => String(item.variant_id) === variants[id])
    updates[line?.key ?? variants[id]] = quantity
  }
  if (!Object.keys(updates).length) return current
  const updated = unpack(await request(updates), country)
  if (!equalBasket(updated, next)) throw Error('quantity-adjusted')
  return updated
}

export function rememberSwitch(country: string, target: string) {
  if (country !== target) sessionStorage.setItem('solara.destination', target)
  if (savedKey(country) !== savedKey(target)) sessionStorage.setItem('solara.switch', JSON.stringify({ country, target }))
}

// A resumed Shopify checkout can retain an address from the previous market.
// Only send validated variants and the country. Never copy personal fields.
export function checkoutForMarket(country: string, href: string) {
  try {
    if (sessionStorage.getItem('solara.destination') !== country) return '/checkout'
  } catch { return '/checkout' }
  const items = new URL(href).pathname.split('/').pop()
  if (!items || !/^(?:EC|US|CA|ES|MX)$/.test(country) || !/^\d+:\d+(,\d+:\d+)*$/.test(items)) return '/checkout'
  return '/buy/' + items + '?' + new URLSearchParams({
    'context/address_country': country,
    'fulfillment/methods/0/type': 'shipping',
    'fulfillment/methods/0/destinations/0/address_country': country,
  })
}

export async function restoreMarket(country: string, readSaved: () => Basket, request: RequestCart = cartRequest) {
  const native = await request()
  let from = ''
  try {
    const change = JSON.parse(sessionStorage.getItem('solara.switch') || 'null')
    if (change?.target === country && typeof change.country === 'string') from = change.country
  } catch { /* Storage is optional when not switching catalogs. */ }
  if (!from) return unpack(native, country)
  if (native.items.some(line => line.quantity !== 0)) {
    try {
      const own = unpack(native, country)
      sessionStorage.removeItem('solara.switch')
      return own
    } catch { /* Only switch a complete, recognized basket. */ }
    localStorage.setItem(savedKey(from), JSON.stringify(unpack(native, from)))
  }
  const saved = readSaved()
  const variants = cartVariants(country)
  const updates: Basket = Object.fromEntries(native.items.filter(line => line.quantity !== 0).map(line => [line.key, 0]))
  for (const [id, n] of Object.entries(saved)) {
    if (!variants[id] || !Number.isSafeInteger(n) || n < 1) throw Error('invalid-market')
    updates[variants[id]] = n
  }
  // Empty foreign carts can reject update.js outright. With no current lines
  // to replace, restore through Shopify's market-aware cart permalink.
  if (request === cartRequest && !native.items.some(line => line.quantity !== 0) && Object.keys(updates).length) {
    const path = Object.entries(updates).map(([id, n]) => id + ':' + n).join(',')
    const url = checkoutForMarket(country, window.location.origin + '/buy/' + path)
    if (url.startsWith('/buy/')) {
      sessionStorage.removeItem('solara.switch')
      const destination = new URL(window.location.href).searchParams.get('vista') === 'carrito' ? '/?vista=carrito' : '/'
      window.location.replace(url + '&continue_to=' + encodeURIComponent(destination))
      return new Promise<Basket>(() => {}) // Navigation replaces this document.
    }
  }
  const restored = Object.keys(updates).length ? unpack(await request(updates), country) : {}
  sessionStorage.removeItem('solara.switch')
  return restored
}
