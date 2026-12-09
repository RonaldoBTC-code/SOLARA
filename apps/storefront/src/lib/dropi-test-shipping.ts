import { referencePrices } from './catalog-prices.ts'
import { shippingDestinations } from './ecuador-delivery.ts'

export type CheckoutCartLine = {
  productId: number
  unitPriceCents: number
  quantity: number
}

export const dropiQuoteDate = '5–7 dic. 2026'
type Destination = (typeof shippingDestinations)[number]['id']

type ShippingRate = { carrier: string; costCents: number }
type ShippingQuote = {
  origin?: string
  rates: Partial<Record<Destination, ShippingRate[]>>
}
type ProductQuote = ShippingQuote & { unitPriceCents: number }

// Dropi Ecuador MCP quotes for normal service, without cash on delivery.
// Rates are ordered by price so checkout initially selects the cheapest carrier.
const commonRates = [
  { carrier: 'GINTRACOM', costCents: 504 },
  { carrier: 'LAARCOURIER', costCents: 512 },
  { carrier: 'SERVIENTREGA', costCents: 515 },
]
// One unit of the packaged TOCOBO duo (BM180), declared at USD 20.
const tocoboDuoRegionalRates = [
  { carrier: 'GINTRACOM', costCents: 506 },
  { carrier: 'LAARCOURIER', costCents: 512 },
  { carrier: 'SERVIENTREGA', costCents: 515 },
]
const quotes: Readonly<Partial<Record<number, ProductQuote>>> = {
  40580: {
    unitPriceCents: referencePrices[40580],
    origin: 'Quito',
    rates: {
      guayaquil: [...commonRates, { carrier: 'VELOCES', costCents: 529 }],
      cuenca: commonRates,
      quito: [
        { carrier: 'GINTRACOM', costCents: 343 },
        { carrier: 'SERVIENTREGA', costCents: 365 },
        { carrier: 'LAARCOURIER', costCents: 380 },
        { carrier: 'VELOCES', costCents: 414 },
      ],
    },
  },
  78455: {
    unitPriceCents: referencePrices[78455],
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
  148108: {
    unitPriceCents: referencePrices[148108],
    rates: {
      quito: [
        { carrier: 'GINTRACOM', costCents: 345 },
        { carrier: 'SERVIENTREGA', costCents: 366 },
        { carrier: 'LAARCOURIER', costCents: 380 },
        { carrier: 'VELOCES', costCents: 414 },
      ],
      guayaquil: [...tocoboDuoRegionalRates, { carrier: 'VELOCES', costCents: 529 }],
      cuenca: tocoboDuoRegionalRates,
    },
  },
  179293: {
    unitPriceCents: referencePrices[179293],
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

// One pair of sleeves and one hat, quoted together by Dropi.
const accessoriesQuote: ShippingQuote = {
  rates: {
    guayaquil: [
      { carrier: 'GINTRACOM', costCents: 351 },
      { carrier: 'SERVIENTREGA', costCents: 370 },
      { carrier: 'VELOCES', costCents: 414 },
      { carrier: 'LAARCOURIER', costCents: 512 },
    ],
    cuenca: [
      { carrier: 'SERVIENTREGA', costCents: 493 },
      { carrier: 'GINTRACOM', costCents: 512 },
      { carrier: 'LAARCOURIER', costCents: 512 },
    ],
  },
}

const hydrationQuote: ShippingQuote = {
  rates: {
    guayaquil: [
      { carrier: 'GINTRACOM', costCents: 353 },
      { carrier: 'SERVIENTREGA', costCents: 370 },
      { carrier: 'VELOCES', costCents: 414 },
      { carrier: 'LAARCOURIER', costCents: 512 },
    ],
    cuenca: [
      { carrier: 'SERVIENTREGA', costCents: 494 },
      { carrier: 'LAARCOURIER', costCents: 512 },
      { carrier: 'GINTRACOM', costCents: 514 },
    ],
  },
}

const retroRates = [
  { carrier: 'LAARCOURIER', costCents: 512 },
  { carrier: 'GINTRACOM', costCents: 514 },
  { carrier: 'SERVIENTREGA', costCents: 520 },
]
const retroQuote: ShippingQuote = {
  rates: { guayaquil: retroRates, cuenca: retroRates },
}

const tocoboQuote: ShippingQuote = {
  rates: Object.fromEntries(shippingDestinations.flatMap(({ id, tocoboGintracomCents }) =>
    tocoboGintracomCents === null ? [] : [[id, [{ carrier: 'GINTRACOM', costCents: tocoboGintracomCents }]]],
  )),
}

function includesQuotedUnit(lines: readonly CheckoutCartLine[], id: keyof typeof referencePrices) {
  return lines.some((line) => line.productId === id && line.quantity === 1 && line.unitPriceCents === referencePrices[id])
}

export function getDropiTestQuote(lines: readonly CheckoutCartLine[]): ShippingQuote | undefined {
  if (lines.length === 2) {
    if (includesQuotedUnit(lines, 78455)) {
      if (includesQuotedUnit(lines, 179293)) return accessoriesQuote
      if (includesQuotedUnit(lines, 144782)) return hydrationQuote
    }
    if (includesQuotedUnit(lines, 134506) && includesQuotedUnit(lines, 134507)) return tocoboQuote
    if (includesQuotedUnit(lines, 151535) && includesQuotedUnit(lines, 151830)) return retroQuote
    return undefined
  }

  const [line] = lines
  if (lines.length !== 1 || line.quantity !== 1) return undefined

  const quote = quotes[line.productId]
  if (quote?.unitPriceCents === line.unitPriceCents) return quote
}

export function getDropiTestRates(lines: readonly CheckoutCartLine[], destination: string) {
  const route = shippingDestinations.find(({ id }) => id === destination)
  return route ? getDropiTestQuote(lines)?.rates[route.id] ?? [] : []
}
