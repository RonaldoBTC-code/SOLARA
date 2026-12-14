import type { ReadyCatalog, StoreProduct } from './catalog'

const validPrice = (price: unknown): price is number => typeof price === 'number' && Number.isSafeInteger(price) && price > 0

// En la tienda solo se listan los productos que existen y están activos en Shopify:
// la sección Liquid publica su precio, y un producto sin precio no se podría pagar.
export function applyShopifyPrices(catalog: ReadyCatalog, prices: Record<string, number | null>): ReadyCatalog {
  const products = catalog.products.flatMap((product) => {
    const price = prices[product.dropi_id]
    return validPrice(price) ? [{ ...product, reference_price_cents: price }] : []
  })
  const byId = new Map(products.map((product) => [product.dropi_id, product]))
  const combos = catalog.combos.flatMap((combo) => {
    const items = combo.products.map((item) => byId.get(item.dropi_id))
    const price = prices[`combo-${combo.slug}`]
    if (!validPrice(price) || items.some((item) => item === undefined)) return []
    return [{ ...combo, products: items as StoreProduct[], priceCents: price }]
  })
  return { ...catalog, products, combos }
}

export function retainAvailableCartItems(cart: Readonly<Record<string, number>>, catalog: ReadyCatalog) {
  const availableIds = new Set([
    ...catalog.products.map(({ dropi_id }) => String(dropi_id)),
    ...catalog.combos.map(({ slug }) => `combo:${slug}`),
  ])
  return Object.fromEntries(Object.entries(cart).filter(([id]) => availableIds.has(id)))
}
