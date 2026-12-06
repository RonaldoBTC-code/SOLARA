export type CheckoutCartLine = {
  productId: number
  unitPriceCents: number
  quantity: number
}

export const dropiQuoteDate = '5 dic. 2026'
export const shippingDestinations = [
  { id: 'guayaquil', name: 'Guayaquil' },
  { id: 'cuenca', name: 'Cuenca' },
] as const

type Destination = (typeof shippingDestinations)[number]['id']

// Read-only quotes from Dropi Ecuador's MCP for one Disaar 40580 at USD 18,
// originating in Quito, with normal service and no cash on delivery.
const commonRates = [
  { carrier: 'GINTRACOM', costCents: 504 },
  { carrier: 'LAARCOURIER', costCents: 512 },
  { carrier: 'SERVIENTREGA', costCents: 515 },
]
const shippingRates = {
  guayaquil: [...commonRates, { carrier: 'VELOCES', costCents: 529 }],
  cuenca: commonRates,
} satisfies Record<Destination, typeof commonRates>

export function getDropiTestRates(lines: readonly CheckoutCartLine[], destination: string) {
  const [line] = lines
  const route = shippingDestinations.find(({ id }) => id === destination)
  if (!route || lines.length !== 1 || line.productId !== 40580 ||
    line.unitPriceCents !== 1800 || line.quantity !== 1) return []

  return shippingRates[route.id]
}
