import { getDropiTestRates, type CheckoutCartLine } from './dropi-test-shipping.ts'

export const providerNames = { dropi: 'Dropi', jetby: 'Jetby', rocket: 'Rocket' } as const
export type DemoScenario = 'reference' | 'out-of-stock' | 'no-quote' | 'split'
export type ShipmentLine = CheckoutCartLine & { warehouse?: string }
export type Shipment = { warehouse: string; carrier: string; cents: number }
export type DemoQuote =
  | { status: 'quoted'; shipments: Shipment[]; cents: number }
  | { status: 'out-of-stock' | 'no-quote' }

export function quoteDemoShipping(lines: readonly ShipmentLine[], destination: string, scenario: DemoScenario = 'reference', market: 'EC' | 'international' = 'EC'): DemoQuote {
  if (market !== 'EC') return { status: 'no-quote' }
  if (scenario === 'out-of-stock') return { status: 'out-of-stock' }
  if (scenario === 'no-quote' || !lines.length) return { status: 'no-quote' }

  const dispatches = new Map<string, ShipmentLine[]>()
  for (const line of lines) {
    const warehouse = scenario === 'split'
      ? `Bodega de prueba · producto ${line.productId}`
      : line.warehouse || 'Envío Dropi'
    const group = dispatches.get(warehouse) ?? []
    group.push(line)
    dispatches.set(warehouse, group)
  }

  const shipments: Shipment[] = []
  for (const [warehouse, group] of dispatches) {
    const rate = getDropiTestRates(group, destination)[0]
    if (!rate) return { status: 'no-quote' }
    shipments.push({ warehouse, carrier: rate.carrier, cents: rate.costCents })
  }
  return { status: 'quoted', shipments, cents: shipments.reduce((total, shipment) => total + shipment.cents, 0) }
}

export type Referral = { code: string; seenAt: number }
export const referralWindowMs = 30 * 24 * 60 * 60 * 1000
export const promoterCodePattern = /^[a-z0-9-]{3,40}$/
export function activeReferral(referral: Referral | null, now: number) {
  if (!referral || !promoterCodePattern.test(referral.code)) return null
  const age = now - referral.seenAt
  return Number.isFinite(age) && age >= 0 && age < referralWindowMs ? referral : null
}

export type DemoSale = {
  id: string
  label: string
  channel: 'checkout' | 'affiliate'
  promoter: string | null
  commissionCents: number
  delivered: boolean
  paid: boolean
  reversed: boolean
}
export type SaleEvent = 'delivered' | 'paid' | 'confirmed-by-store' | 'cancelled' | 'returned'

export function applyDemoSaleEvent(sale: DemoSale, event: SaleEvent): DemoSale {
  if (sale.reversed) return sale
  if (event === 'cancelled' || event === 'returned') return { ...sale, reversed: true }
  if (sale.channel === 'affiliate') {
    return event === 'confirmed-by-store' ? { ...sale, delivered: true, paid: true } : sale
  }
  if (event === 'delivered') return { ...sale, delivered: true }
  if (event === 'paid') return { ...sale, paid: true }
  return sale
}

export function demoCommission(sales: readonly DemoSale[], promoter: string | null) {
  if (!promoter) return 0
  const uniqueSales = new Map(sales.map((sale) => [sale.id, sale]))
  return [...uniqueSales.values()].reduce((total, sale) =>
    sale.promoter === promoter && sale.delivered && sale.paid && !sale.reversed
      ? total + sale.commissionCents
      : total, 0)
}
