import type { ReadyCatalog, StoreProduct } from './catalog'
import type { CheckoutCartLine } from './dropi-test-shipping'

const visor: StoreProduct = {
  dropi_id: 1_500_000_631,
  name: 'Sombrero plegable de ala ancha CJ',
  spf: null,
  package_size: 'Variante A/M · 56–58 cm',
  description: 'Sombrero plegable con ala alrededor de la copa. SKU CJMZ159635801AZ.',
  reference_price_cents: 274,
  image_urls: ['/products/cj-visera-a-m.webp'],
}

const cap: StoreProduct = {
  dropi_id: 1_500_000_632,
  name: 'Gorra de verano CJ',
  spf: null,
  package_size: 'Variante Peaked Cap',
  description: 'Gorra gris con visera frontal y panel superior de malla. SKU CJBQ204254001AZ.',
  reference_price_cents: 126,
  image_urls: ['/products/cj-gorra-peaked-cap.webp'],
}

export const cjTestCatalog: ReadyCatalog = { products: [visor, cap], combos: [] }

export const cjNewYorkQuote = {
  zip: '10001',
  carrier: 'CJPacket Ordinary',
  origin: 'China',
  days: '4–9 días',
  date: '6 dic. 2026',
  cents: 784,
} as const

export function getCjTestQuote(lines: readonly CheckoutCartLine[], zip: string) {
  if (zip.trim() !== cjNewYorkQuote.zip || lines.length !== cjTestCatalog.products.length) return undefined

  const matches = cjTestCatalog.products.every((product) => lines.some((line) =>
    line.productId === product.dropi_id && line.unitPriceCents === product.reference_price_cents && line.quantity === 1,
  ))
  return matches ? cjNewYorkQuote : undefined
}
