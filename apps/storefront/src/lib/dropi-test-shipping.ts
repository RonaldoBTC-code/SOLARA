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

type ShippingRate = { carrier: string; costCents: number }
type ProductQuote = {
  unitPriceCents: number
  origin?: string
  rates: Record<Destination, ShippingRate[]>
}

export const dropiTestPrices = { 40580: 1800, 78455: 1490, 179293: 1790 } as const

// Dropi Ecuador MCP quotes for one unit, normal service, without cash on delivery.
// Rates are ordered by price so checkout initially selects the cheapest carrier.
const commonRates = [
  { carrier: 'GINTRACOM', costCents: 504 },
  { carrier: 'LAARCOURIER', costCents: 512 },
  { carrier: 'SERVIENTREGA', costCents: 515 },
]
const quotes: Readonly<Partial<Record<number, ProductQuote>>> = {
  40580: {
    unitPriceCents: dropiTestPrices[40580],
    origin: 'Quito',
    rates: {
      guayaquil: [...commonRates, { carrier: 'VELOCES', costCents: 529 }],
      cuenca: commonRates,
    },
  },
  78455: {
    unitPriceCents: dropiTestPrices[78455],
    rates: {
      guayaquil: [
        { carrier: 'GINTRACOM', costCents: 341 },
        { carrier: 'SERVIENTREGA', costCents: 364 },
        { carrier: 'VELOCES', costCents: 414 },
        { carrier: 'LAARCOURIER', costCents: 512 },
      ],
      cuenca: [
        { carrier: 'SERVIENTREGA', costCents: 487 },
        { carrier: 'GINTRACOM', costCents: 502 },
        { carrier: 'LAARCOURIER', costCents: 512 },
      ],
    },
  },
  179293: {
    unitPriceCents: dropiTestPrices[179293],
    rates: {
      guayaquil: [
        { carrier: 'SERVIENTREGA', costCents: 365 },
        { carrier: 'VELOCES', costCents: 414 },
        { carrier: 'GINTRACOM', costCents: 447 },
        { carrier: 'LAARCOURIER', costCents: 565 },
      ],
      cuenca: [
        { carrier: 'SERVIENTREGA', costCents: 488 },
        { carrier: 'GINTRACOM', costCents: 504 },
        { carrier: 'LAARCOURIER', costCents: 565 },
      ],
    },
  },
}

export function getDropiTestQuote(lines: readonly CheckoutCartLine[]) {
  const [line] = lines
  if (lines.length !== 1 || line.quantity !== 1) return undefined

  const quote = quotes[line.productId]
  if (quote?.unitPriceCents === line.unitPriceCents) return quote
}

export function getDropiTestRates(lines: readonly CheckoutCartLine[], destination: string) {
  const route = shippingDestinations.find(({ id }) => id === destination)
  return route ? getDropiTestQuote(lines)?.rates[route.id] ?? [] : []
}
