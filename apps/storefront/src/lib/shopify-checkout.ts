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
  '144782': { id: '71320245862588', shippingProfile: 'folding-bottle' },
  '151535': { id: '71320246878396', shippingProfile: 'retro-sunglasses' },
  '151830': { id: '71319863689404', shippingProfile: 'parasol' },
}

const dropiBundles: Readonly<Record<string, { productIds: number[]; priceCents: number; variantId?: string }>> = {
  'combo:mangas-sombrero': { productIds: [78455, 179293], priceCents: 3280 },
  'combo:botella-mangas': { productIds: [144782, 78455], priceCents: 3290, variantId: '71320249172156' },
  'combo:gafas-sombrilla': { productIds: [151535, 151830], priceCents: 3380, variantId: '71320249204924' },
}

const fixedEcuadorRates: Readonly<Record<string, { priceCents: number; shippingCents: number }>> = {
  '144782': { priceCents: 1890, shippingCents: 504 },
  '151535': { priceCents: 1890, shippingCents: 504 },
  '151830': { priceCents: 1690, shippingCents: 503 },
  'combo:botella-mangas': { priceCents: 3290, shippingCents: 512 },
  'combo:gafas-sombrilla': { priceCents: 3380, shippingCents: 512 },
}

export const cjShopifyVariants = {
  '1500000631': '71320391844028',
  '1500000632': '71320391876796',
} as const

const cjShopifyCountries = new Set(['US', 'CA', 'ES', 'MX'])
export const isCjShopifyCountry = (country: string) => cjShopifyCountries.has(country)

export function cartVariants(country: string): Record<string, string> {
  if (isCjShopifyCountry(country)) return { ...cjShopifyVariants }
  if (country !== 'EC') return {}
  return Object.fromEntries([
    ...Object.entries(dropiVariants).map(([key, variant]) => [key, variant.id]),
    ...Object.entries(dropiBundles).flatMap(([key, bundle]) => bundle.variantId ? [[key, bundle.variantId]] : []),
  ])
}

type CheckoutLine = {
  item: { id: string; name: string; priceCents: number; products: readonly { dropi_id: number }[] }
  quantity: number
}

// Tope por variante, igual al del carrito. Shopify valida el stock real al pagar.
export const maxCheckoutQuantity = 10
export const maxCjCheckoutQuantity = 4

export function getShopifyCheckout(
  lines: readonly CheckoutLine[],
  origin = globalThis.location?.origin,
  country = '',
) {
  if (!lines.length) return null

  const quantities = new Map<string, number>()
  const pending: string[] = []
  const quantityLimits: string[] = []
  const shippingProfiles = new Set<string>()
  const cjMarket = isCjShopifyCountry(country)
  for (const { item, quantity } of lines) {
    if (cjMarket) {
      const variant = cjShopifyVariants[item.id as keyof typeof cjShopifyVariants]
      if (!variant) pending.push(item.name)
      else if (!Number.isSafeInteger(quantity) || quantity < 1 || quantities.has(variant)) quantityLimits.push(item.name)
      else {
        quantities.set(variant, quantity)
        shippingProfiles.add('cj')
      }
      continue
    }

    const bundle = Object.hasOwn(dropiBundles, item.id) ? dropiBundles[item.id] : undefined
    if (bundle && ((!bundle.variantId && item.priceCents !== bundle.priceCents) ||
      item.products.length !== bundle.productIds.length ||
      !bundle.productIds.every((id) => item.products.some((product) => product.dropi_id === id)))) {
      pending.push(item.name)
      continue
    }

    const productIds = bundle ? bundle.productIds.map(String) : [item.id]
    if (productIds.some((id) => !Object.hasOwn(dropiVariants, id))) {
      pending.push(item.name)
      continue
    }

    const variants = bundle?.variantId
      ? [{ id: bundle.variantId, shippingProfile: item.id }]
      : productIds.map((id) => dropiVariants[id])
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      quantityLimits.push(item.name)
      continue
    }
    for (const { id, shippingProfile } of variants) {
      const total = (quantities.get(id) ?? 0) + quantity
      if (total > maxCheckoutQuantity) quantityLimits.push(item.name)
      quantities.set(id, total)
      shippingProfiles.add(shippingProfile)
    }
  }

  if (cjMarket && [...quantities.values()].reduce((total, quantity) => total + quantity, 0) > maxCjCheckoutQuantity) {
    quantityLimits.push(...lines.map(({ item }) => item.name))
  }

  // Shopify suma la tarifa de cada perfil de envío, así que un carrito puede mezclar productos.
  const shopifyStore = origin === brandedShopifyStore ? brandedShopifyStore : originalShopifyStore
  const canCheckOut = !pending.length && !quantityLimits.length && quantities.size > 0
  const [line] = lines
  const rate = !cjMarket && canCheckOut && lines.length === 1 && line.quantity === 1 ? fixedEcuadorRates[line.item.id] : undefined
  const items = [...quantities].map(([id, count]) => `${id}:${count}`).join(',')
  const href = cjMarket
    ? `${brandedShopifyStore}/buy/${items}?context%2Faddress_country=${country}`
    : `${shopifyStore}/cart/${items}`
  return {
    href: canCheckOut ? href : null,
    shippingCents: rate?.priceCents === line.item.priceCents ? rate?.shippingCents : undefined,
    pending,
    quantityLimits: [...new Set(quantityLimits)],
    hasLinkedProducts: shippingProfiles.size > 0,
  }
}
