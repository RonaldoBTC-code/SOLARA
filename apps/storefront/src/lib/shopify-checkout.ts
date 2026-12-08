const brandedShopifyStore = "https://solaraec.myshopify.com"
const originalShopifyStore = 'https://mvj0yg-qd.myshopify.com'

// Add each Dropi product after checking its variant, stock and shipping profile in Shopify.
const dropiVariants: Readonly<Record<string, { id: string; shippingProfile: string }>> = {
  '148108': { id: '71318904930492', shippingProfile: 'duo' },
  '134506': { id: '71319127130300', shippingProfile: 'bars' },
  '134507': { id: '71319127097532', shippingProfile: 'bars' },
  '40580': { id: '71319127425212', shippingProfile: 'disaar' },
  '78455': { id: '71319129489596', shippingProfile: 'accessories' },
  '179293': { id: '71319129522364', shippingProfile: 'accessories' },
}

const dropiBundles: Readonly<Record<string, { productIds: number[]; priceCents: number }>> = {
  'combo:mangas-sombrero': { productIds: [78455, 179293], priceCents: 3280 },
}

type CheckoutLine = {
  item: { id: string; name: string; priceCents: number; products: readonly { dropi_id: number }[] }
  quantity: number
}

export function getShopifyCheckout(lines: readonly CheckoutLine[], origin = globalThis.location?.origin) {
  if (!lines.length) return null

  const variantIds = new Set<string>()
  const pending: string[] = []
  const quantityLimits: string[] = []
  const shippingProfiles = new Set<string>()
  for (const { item, quantity } of lines) {
    const bundle = Object.hasOwn(dropiBundles, item.id) ? dropiBundles[item.id] : undefined
    if (bundle && (item.priceCents !== bundle.priceCents || item.products.length !== bundle.productIds.length ||
      !bundle.productIds.every((id) => item.products.some((product) => product.dropi_id === id)))) {
      pending.push(item.name)
      continue
    }

    const productIds = bundle ? bundle.productIds.map(String) : [item.id]
    if (productIds.some((id) => !Object.hasOwn(dropiVariants, id))) {
      pending.push(item.name)
      continue
    }

    const variants = productIds.map((id) => dropiVariants[id])
    if (quantity !== 1 || variants.some(({ id }) => variantIds.has(id))) {
      quantityLimits.push(item.name)
    }
    for (const { id, shippingProfile } of variants) {
      variantIds.add(id)
      shippingProfiles.add(shippingProfile)
    }
  }

  const shopifyStore = origin === brandedShopifyStore ? brandedShopifyStore : originalShopifyStore
  const needsSeparateCheckout = shippingProfiles.size > 1
  return {
    href: pending.length || quantityLimits.length || needsSeparateCheckout
      ? null : `${shopifyStore}/cart/${[...variantIds].map((id) => `${id}:1`).join(',')}`,
    pending,
    quantityLimits,
    needsSeparateCheckout,
    hasLinkedProducts: shippingProfiles.size > 0,
  }
}
