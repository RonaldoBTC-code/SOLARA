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
  return data
}

export function unpack(cart: Cart, country: string): Basket {
  const ids = new Map(Object.entries(cartVariants(country)).map(([id, variant]) => [variant, id]))
  const result: Basket = {}
  for (const item of cart.items) {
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
  if (savedKey(country) !== savedKey(target)) sessionStorage.setItem('solara.switch', JSON.stringify({ country, target }))
}

export async function restoreMarket(country: string, readSaved: () => Basket, request: RequestCart = cartRequest) {
  const native = await request()
  let from = ''
  try {
    const change = JSON.parse(sessionStorage.getItem('solara.switch') || 'null')
    if (change?.target === country && typeof change.country === 'string') from = change.country
  } catch { /* Storage is optional when not switching catalogs. */ }
  if (!from) return unpack(native, country)
  if (native.items.length) {
    try {
      const own = unpack(native, country)
      sessionStorage.removeItem('solara.switch')
      return own
    } catch { /* Only switch a complete, recognized basket. */ }
    localStorage.setItem(savedKey(from), JSON.stringify(unpack(native, from)))
  }
  const saved = readSaved()
  const variants = cartVariants(country)
  const updates: Basket = Object.fromEntries(native.items.map(line => [line.key, 0]))
  for (const [id, n] of Object.entries(saved)) {
    if (!variants[id] || !Number.isSafeInteger(n) || n < 1) throw Error('invalid-market')
    updates[variants[id]] = n
  }
  const restored = Object.keys(updates).length ? unpack(await request(updates), country) : {}
  sessionStorage.removeItem('solara.switch')
  return restored
}
