import { lazy, Suspense, useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import type { StoreOffer } from './lib/catalog'
import { getTestCharge, type TestPaymentMethod } from './lib/checkout-test'
import { dropiQuoteDate, shippingDestinations } from './lib/dropi-test-shipping'
import { activeReferral, applyDemoSaleEvent, demoCommission, providerNames, quoteDemoShipping, type DemoSale, type DemoScenario, type Referral, type SaleEvent, type ShipmentLine } from './lib/demo-commerce'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const decimal = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const format = (cents: number) => usd.format(cents / 100)
const ledgerKey = 'solara.trade-demo.v1'
const DevnetPayment = lazy(() => import('./DevnetPayment'))
const showDevnetPayment = new URLSearchParams(window.location.search).get('solana') === 'devnet'
const scenarios: { id: DemoScenario; name: string }[] = [
  { id: 'reference', name: 'Cotización de referencia' },
  { id: 'out-of-stock', name: 'Dropi sin stock' },
  { id: 'no-quote', name: 'Ruta sin cotización' },
  { id: 'split', name: 'Bodegas separadas' },
]
const labels: Record<SaleEvent, string> = {
  delivered: 'Marcar como entregado',
  paid: 'Marcar como cobrado',
  'confirmed-by-store': 'Simular confirmación de la tienda',
  cancelled: 'Simular cancelación',
  returned: 'Simular devolución',
}

export type AffiliateVisit = { id: string; offer: StoreOffer; commissionCents: number; promoter: string | null; clicks: number }

function readLedger(): DemoSale[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(ledgerKey) ?? '[]')
    return Array.isArray(value) ? value.filter((sale) =>
      sale && typeof sale.id === 'string' && typeof sale.label === 'string' &&
      Number.isSafeInteger(sale.commissionCents) && sale.commissionCents >= 0,
    ).slice(0, 25) : []
  } catch {
    return []
  }
}

function saleStatus(sale: DemoSale) {
  if (sale.reversed) return 'Revertida'
  if (!sale.promoter || !sale.commissionCents) return 'Sin comisión atribuida'
  return sale.paid && sale.delivered ? 'Confirmada' : 'Pendiente'
}

export function DemoTrade({ itemsLabel, shipmentLines, subtotal, commissionCents, referral, referralPending, visit }: {
  itemsLabel: string
  shipmentLines: readonly ShipmentLine[]
  subtotal: number
  commissionCents: number
  referral: Referral | null
  referralPending: boolean
  visit: AffiliateVisit | null
}) {
  const [region, setRegion] = useState<'EC' | 'international'>('EC')
  const [destination, setDestination] = useState('guayaquil')
  const [scenario, setScenario] = useState<DemoScenario>('reference')
  const [method, setMethod] = useState<TestPaymentMethod>('usd')
  const [sales, setSales] = useState(readLedger)
  const [notice, setNotice] = useState('')
  const quote = quoteDemoShipping(shipmentLines, destination, scenario, region)
  const total = quote.status === 'quoted' ? subtotal + quote.cents : null
  const charge = total === null ? null : getTestCharge(total, method)
  const paymentLabel = method === 'usdc' ? 'USDC en Solana (simulado)' : 'USD (simulado)'
  const affiliateSale = sales.find(({ id }) => id === visit?.id)
  const shopperSale = sales.find(({ channel }) => channel === 'checkout')
  const promoter = referral?.code ?? null

  useEffect(() => {
    try {
      localStorage.setItem(ledgerKey, JSON.stringify(sales))
    } catch {
      // The simulation can still be used when browser storage is unavailable.
    }
  }, [sales])

  function record(sale: DemoSale) {
    setSales((current) => current.some(({ id }) => id === sale.id) ? current : [sale, ...current].slice(0, 25))
  }

  function update(sale: DemoSale, event: SaleEvent) {
    setSales((current) => current.map((entry) => entry.id === sale.id ? applyDemoSaleEvent(entry, event) : entry))
    setNotice('Estado de la simulación actualizado.')
  }

  function simulateCheckout() {
    if (quote.status !== 'quoted') return
    const activePromoter = activeReferral(referral, Date.now())?.code ?? null
    record({
      id: crypto.randomUUID(), channel: 'checkout', label: itemsLabel, promoter: activePromoter,
      commissionCents: activePromoter ? commissionCents : 0, delivered: false, paid: false, reversed: false,
    })
    setNotice(`Pedido de prueba registrado en ${paymentLabel} en este navegador.`)
  }

  function confirmAffiliate(current: AffiliateVisit) {
    if (affiliateSale) {
      setNotice('Esta conversión de prueba ya está registrada.')
      return
    }
    const sale: DemoSale = {
      id: current.id, channel: 'affiliate', label: current.offer.listing_name || providerNames[current.offer.provider],
      promoter: current.promoter, commissionCents: current.promoter ? current.commissionCents : 0,
      delivered: false, paid: false, reversed: false,
    }
    record(applyDemoSaleEvent(sale, 'confirmed-by-store'))
    setNotice('Conversión simulada confirmada por la tienda de prueba.')
  }

  return <>
    <section id="tiendas-afiliadas" className="trade-box instrument-frame" aria-labelledby="affiliate-demo-title">
      <FrameTrim />
      <h3 id="affiliate-demo-title">Tiendas afiliadas · demo</h3>
      {visit ? <>
        <p><strong>{visit.offer.listing_name || providerNames[visit.offer.provider]}</strong> · {providerNames[visit.offer.provider]} · {visit.offer.supplier_sku}</p>
        <p>Ficha de prueba · Visitas en esta sesión: {visit.clicks}. La comisión requiere confirmación de la tienda.</p>
        <div className="trade-actions">
          <button type="button" className="button button-outline button-small" onClick={() => confirmAffiliate(visit)}>{labels['confirmed-by-store']}</button>
          {affiliateSale && !affiliateSale.reversed && <button type="button" className="button button-outline button-small" onClick={() => update(affiliateSale, 'returned')}>{labels.returned}</button>}
        </div>
        {affiliateSale && <p>Comisión de afiliado · {saleStatus(affiliateSale)} · {format(affiliateSale.reversed ? 0 : affiliateSale.commissionCents)}</p>}
      </> : <p>Elige «Ver en la tienda» en una ficha con oferta afiliada.</p>}
    </section>

    <section className="trade-box instrument-frame" aria-labelledby="trade-quote-title">
      <FrameTrim />
      <header className="trade-head"><h3 id="trade-quote-title">Envío y pedido simulado</h3><span>Dropi principal · Jetby respaldo</span></header>
      {subtotal > 0 ? <>
        <div className="trade-controls">
          <label>Mercado de envío <select value={region} onChange={(event) => setRegion(event.target.value === 'EC' ? 'EC' : 'international')}>
            <option value="EC">Ecuador</option>
            <option value="international">Fuera de Ecuador</option>
          </select></label>
          {region === 'EC' && <><label>Ciudad de entrega <select value={destination} onChange={(event) => setDestination(event.target.value)}>
            {shippingDestinations.map((city) => <option value={city.id} key={city.id}>{city.name}</option>)}
          </select></label>
          <label>Escenario de prueba <select value={scenario} onChange={(event) => setScenario(event.target.value as DemoScenario)}>
            {scenarios.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
          </select></label></>}
          <label>Moneda de prueba <select value={method} onChange={(event) => setMethod(event.target.value as TestPaymentMethod)}>
            <option value="usd">USD</option>
            <option value="usdc">USDC en Solana</option>
          </select></label>
        </div>
        <div role="status" className="trade-quote">
          <p>Productos <strong>{format(subtotal)}</strong></p>
          {quote.status === 'quoted' && charge && total !== null ? <>
            <div className="trade-rates">
              {quote.shipments.map((shipment, index) => <p key={shipment.warehouse}>
                {quote.shipments.length > 1 ? `Envío ${index + 1} · ${shipment.warehouse}` : 'Envío'} · {shipment.carrier}
                <strong>{format(shipment.cents)}</strong>
              </p>)}
            </div>
            <p className="trade-total">Total simulado <strong>{format(total)} USD</strong></p>
            {charge.currency === 'USDC' && <p>Equivalente de prueba en Solana <strong>{decimal.format(Number(charge.minorUnits) / 10 ** charge.decimals)} USDC</strong></p>}
            <small>Tarifas de referencia de Dropi del {dropiQuoteDate} · Sin cobro contra entrega.</small>
          </> : <p>{region === 'international'
            ? 'Envío internacional en preparación. El total y el pedido estarán disponibles cuando haya una tarifa para el destino.'
            : quote.status === 'out-of-stock'
            ? 'Dropi está sin stock en este escenario. La cotización de respaldo de Jetby está pendiente de acceso.'
            : 'No hay una tarifa de referencia para este carrito y destino.'}</p>}
        </div>
        {method === 'usdc' && <p>Simulación de 1 USD por 1 USDC. La prueba se registra localmente en el navegador.</p>}
        <button type="button" className="button button-dark button-small" onClick={simulateCheckout} disabled={quote.status !== 'quoted' || referralPending}>Registrar pedido simulado</button>
      </> : <p>Agrega un producto o combo para probar el flete y ver el total.</p>}
      {shopperSale && <div className="trade-sale">
        <strong>{shopperSale.label}</strong>
        <p>{shopperSale.delivered ? 'Entregado' : 'Entrega pendiente'} · {shopperSale.paid ? 'Cobrado' : 'Cobro pendiente'} · Comisión {saleStatus(shopperSale).toLowerCase()}</p>
        {!shopperSale.reversed && <div className="trade-actions">
          {(['delivered', 'paid', 'cancelled', 'returned'] as const).map((event) =>
            <button key={event} type="button" className="button button-outline button-small" onClick={() => update(shopperSale, event)}>{labels[event]}</button>)}
        </div>}
      </div>}
      <p className="trade-promoter">Promotor de la visita: <strong>{referralPending ? 'verificando enlace…' : promoter ?? 'sin atribución'}</strong> · Comisión confirmada: <strong>{format(demoCommission(sales, promoter))}</strong></p>
      {notice && <span role="status">{notice}</span>}
    </section>
    {showDevnetPayment && <Suspense fallback={<p role="status">Cargando la prueba de Solana Devnet…</p>}>
      <DevnetPayment />
    </Suspense>}
  </>
}
