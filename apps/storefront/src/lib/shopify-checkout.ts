const shopifyStore = 'https://mvj0yg-qd.myshopify.com'

// Add each Dropi product after checking its variant, stock and shipping profile in Shopify.
const dropiVariants: Readonly<Record<string, { id: string; shippingProfile: string }>> = {
  '148108': { id: '71318904930492', shippingProfile: 'duo' },
  '134506': { id: '71319127130300', shippingProfile: 'bars' },
  '134507': { id: '71319127097532', shippingProfile: 'bars' },
  '40580': { id: '71319127425212', shippingProfile: 'disaar' },
}

type CheckoutLine = { item: { id: string; name: string }; quantity: number }

export function getShopifyCheckout(lines: readonly CheckoutLine[]) {
  if (!lines.length) return null

  const entries: string[] = []
  const pending: string[] = []
  const quantityLimits: string[] = []
  const shippingProfiles = new Set<string>()
  for (const { item, quantity } of lines) {
    const variant = Object.hasOwn(dropiVariants, item.id) ? dropiVariants[item.id] : undefined
    if (!variant) {
      pending.push(item.name)
    } else {
      shippingProfiles.add(variant.shippingProfile)
      if (quantity !== 1) quantityLimits.push(item.name)
      else entries.push(`${variant.id}:${quantity}`)
    }
  }

  const needsSeparateCheckout = shippingProfiles.size > 1
  return {
    href: pending.length || quantityLimits.length || needsSeparateCheckout
      ? null : `${shopifyStore}/cart/${entries.join(',')}`,
    pending,
    quantityLimits,
    needsSeparateCheckout,
    hasLinkedProducts: shippingProfiles.size > 0,
  }
}
