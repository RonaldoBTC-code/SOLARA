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
    if (items.some((item) => item === undefined)) return []
    const price = prices[`combo-${combo.slug}`]
    return [{ ...combo, products: items as StoreProduct[], priceCents: validPrice(price) ? price : combo.priceCents }]
  })
  return { ...catalog, products, combos }
}
