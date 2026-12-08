import { lazy, Suspense, useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { getTestCharge, type TestPaymentMethod } from './lib/checkout-test'
import { dropiQuoteDate } from './lib/dropi-test-shipping'
import { EcuadorDeliveryFields } from './EcuadorDeliveryFields'
import type { EcuadorDelivery } from './lib/ecuador-delivery'
import { activeReferral, applyDemoSaleEvent, demoCommission, quoteDemoShipping, type DemoQuote, type DemoSale, type DemoScenario, type Referral, type SaleEvent, type ShipmentLine } from './lib/demo-commerce'
import { referencePrices } from './lib/catalog-prices'
import { isShopifyStorefront, storefrontAsset } from './lib/storefront-assets'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const decimal = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const format = (cents: number) => usd.format(cents / 100)
const ledgerKey = 'solara.trade-demo.v1'
const DevnetPayment = import.meta.env.MODE === 'shopify' || isShopifyStorefront ? null : lazy(() => import('./DevnetPayment'))
const showDevnetPayment = !isShopifyStorefront && new URLSearchParams(window.location.search).get('solana') === 'devnet'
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

type LiveResult = { city: string; quote: DemoQuote | null }

async function fetchDropiQuote(city: string, signal: AbortSignal): Promise<DemoQuote | null> {
  const response = await fetch(storefrontAsset(`/api/dropi-quote?city=${encodeURIComponent(city)}`), { signal })
  if (!response.ok) return null
  const data: { status?: string; cents?: number; carrier?: string } = await response.json()
  if (data.status === 'no-quote' || data.status === 'out-of-stock') return { status: data.status }
  const { cents, carrier } = data
  if (data.status !== 'quoted' || typeof cents !== 'number' || !Number.isSafeInteger(cents) ||
      cents < 0 || typeof carrier !== 'string' || !carrier) return null
  return { status: 'quoted', cents, shipments: [{ warehouse: 'Envío Dropi', carrier, cents }] }
}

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

export function DemoTrade({ itemsLabel, shipmentLines, subtotal, commissionCents, referral, referralPending, shopifyShippingCents }: {
  itemsLabel: string
  shipmentLines: readonly ShipmentLine[]
  subtotal: number
  commissionCents: number
  referral: Referral | null
  referralPending: boolean
  shopifyShippingCents?: number
}) {
  const [region, setRegion] = useState<'EC' | 'international'>('EC')
  const [destination, setDestination] = useState<EcuadorDelivery>({ province: 'guayas', city: 'guayaquil' })
  const [destinationCountry, setDestinationCountry] = useState('')
  const [scenario, setScenario] = useState<DemoScenario>('reference')
  const [method, setMethod] = useState<TestPaymentMethod>('usd')
  const [sales, setSales] = useState(readLedger)
  const [notice, setNotice] = useState('')
  const [liveResult, setLiveResult] = useState<LiveResult>()
  const [line] = shipmentLines
  const isVerifiedCity = region === 'EC' && ['quito', 'guayaquil', 'cuenca'].includes(destination.city)
  const supportsLiveQuote = !isShopifyStorefront && isVerifiedCity &&
    shipmentLines.length === 1 &&
    line?.productId === 148108 && line.quantity === 1 && line.unitPriceCents === referencePrices[148108] &&
    subtotal === referencePrices[148108]
  const liveCity = supportsLiveQuote && scenario === 'reference' ? destination.city : ''
  const matchingResult = liveCity && liveResult?.city === liveCity ? liveResult : undefined
  const quotePending = Boolean(liveCity && !matchingResult)
  const liveQuote = matchingResult?.quote
  const fixedShopifyQuote: DemoQuote | undefined = isShopifyStorefront && isVerifiedCity && shopifyShippingCents !== undefined
    ? { status: 'quoted', cents: shopifyShippingCents, shipments: [{ warehouse: 'Ecuador', carrier: 'Fulfillment Dropi', cents: shopifyShippingCents }] }
    : undefined
  const quote: DemoQuote = quotePending ? { status: 'no-quote' } :
    fixedShopifyQuote ?? liveQuote ?? quoteDemoShipping(shipmentLines, destination.city, scenario, region)
  const total = quote.status === 'quoted' ? subtotal + quote.cents : null
  const charge = total === null ? null : getTestCharge(total, method)
  const paymentLabel = method === 'usdc' ? 'USDC en Solana (simulado)' : 'USD (simulado)'
  const shopperSale = sales.find(({ channel }) => channel === 'checkout')
  const promoter = referral?.code ?? null

  useEffect(() => {
    if (!liveCity) return
    const controller = new AbortController()
    const finish = (result: DemoQuote | null) => {
      if (!controller.signal.aborted) setLiveResult({ city: liveCity, quote: result })
    }
    void fetchDropiQuote(liveCity, controller.signal).then(finish, () => finish(null))
    return () => controller.abort()
  }, [liveCity])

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

  return <>
    <section className="trade-box instrument-frame" data-reveal="lower" aria-labelledby="trade-quote-title">
      <FrameTrim />
      <header className="trade-head"><h3 id="trade-quote-title">{isShopifyStorefront ? 'Estimación de envío' : 'Envío y pedido simulado'}</h3><span>{isShopifyStorefront ? 'Dropi · Ecuador' : 'Dropi principal · Jetby respaldo'}</span></header>
      {subtotal > 0 ? <>
        <div className="trade-controls">
          {!isShopifyStorefront && <label>Mercado de envío <select value={region} onChange={(event) => setRegion(event.target.value === 'EC' ? 'EC' : 'international')}>
            <option value="EC">Ecuador</option>
            <option value="international">Otro país</option>
          </select></label>}
          {region === 'international' && <label>País de entrega
            <input value={destinationCountry} onChange={(event) => setDestinationCountry(event.target.value)}
              maxLength={75} autoComplete="country-name" placeholder="Escribe el país" />
          </label>}
          {region === 'EC' && <>
          <EcuadorDeliveryFields value={destination} onChange={setDestination} />
          {!isShopifyStorefront && <label>Escenario de prueba <select value={scenario} onChange={(event) => setScenario(event.target.value as DemoScenario)}>
            {scenarios.map((option) => <option value={option.id} key={option.id}>
              {option.id === 'reference' && supportsLiveQuote ? 'Cotización de Dropi' : option.name}
            </option>)}
          </select></label>}</>}
          {!isShopifyStorefront && <label>Moneda de prueba <select value={method} onChange={(event) => setMethod(event.target.value as TestPaymentMethod)}>
            <option value="usd">USD</option>
            <option value="usdc">USDC en Solana</option>
          </select></label>}
        </div>
        {region === 'EC' && <p className="commerce-note">La entrega a domicilio depende de la cobertura de la dirección.</p>}
        <div role="status" className="trade-quote">
          <p>Productos <strong>{format(subtotal)}</strong></p>
          {quote.status === 'quoted' && charge && total !== null ? <>
            <div className="trade-rates">
              {quote.shipments.map((shipment, index) => <p key={shipment.warehouse}>
                {quote.shipments.length > 1 ? `Envío ${index + 1} · ${shipment.warehouse}` : 'Envío'} · {shipment.carrier}
                <strong>{format(shipment.cents)}</strong>
              </p>)}
            </div>
            <p className="trade-total">{isShopifyStorefront ? 'Total estimado' : 'Total simulado'} <strong>{format(total)} USD</strong></p>
            {charge.currency === 'USDC' && <p>Equivalente de prueba en Solana <strong>{decimal.format(Number(charge.minorUnits) / 10 ** charge.decimals)} USDC</strong></p>}
            <small>{fixedShopifyQuote ? 'Tarifa fija de Shopify para este carrito' : liveQuote ? 'Cotización en vivo de Dropi' :
              `${liveCity ? 'Consulta en vivo no disponible. ' : ''}Tarifas de referencia de Dropi del ${dropiQuoteDate}`}
              {' · Sin cobro contra entrega.'}</small>
          </> : <p>{quotePending ? 'Consultando el flete en Dropi…'
            : region === 'international'
            ? `Flete internacional pendiente${destinationCountry.trim() ? ` para ${destinationCountry.trim()}` : ''}. El total y el pedido estarán disponibles cuando haya una tarifa confirmada.`
            : quote.status === 'out-of-stock'
            ? liveQuote ? 'Dropi informa que el dúo está sin stock.' :
              'Dropi está sin stock en este escenario. La cotización de respaldo de Jetby está pendiente de acceso.'
            : liveQuote ? 'Dropi no encontró una transportadora disponible para este envío.'
            : destination.city === 'other' || /^\d{4}$/.test(destination.city)
            ? 'Para este destino hace falta cotizar la dirección antes de mostrar el total.'
            : destination.province === 'galapagos'
            ? <>El flete a Galápagos queda por confirmar con la dirección y el paquete. <a href="https://www.servientrega.com.ec/Cotizador/Nacional" target="_blank" rel="noopener noreferrer">Consultar en Servientrega</a>.</>
            : 'No hay una tarifa de referencia para este carrito y destino.'}</p>}
        </div>
        {method === 'usdc' && <p>Simulación de 1 USD por 1 USDC. La prueba se registra localmente en el navegador.</p>}
        {!isShopifyStorefront && <button type="button" className="button button-dark button-small" onClick={simulateCheckout} disabled={quote.status !== 'quoted' || referralPending}>Registrar pedido simulado</button>}
      </> : <p>{isShopifyStorefront ? 'Agregue un producto o combo para estimar el envío y ver el total.' : 'Agrega un producto o combo para probar el flete y ver el total.'}</p>}
      {!isShopifyStorefront && shopperSale && <div className="trade-sale">
        <strong>{shopperSale.label}</strong>
        <p>{shopperSale.delivered ? 'Entregado' : 'Entrega pendiente'} · {shopperSale.paid ? 'Cobrado' : 'Cobro pendiente'} · Comisión {saleStatus(shopperSale).toLowerCase()}</p>
        {!shopperSale.reversed && <div className="trade-actions">
          {(['delivered', 'paid', 'cancelled', 'returned'] as const).map((event) =>
            <button key={event} type="button" className="button button-outline button-small" onClick={() => update(shopperSale, event)}>{labels[event]}</button>)}
        </div>}
      </div>}
      {!isShopifyStorefront && <p className="trade-promoter">Promotor de la visita: <strong>{referralPending ? 'verificando enlace…' : promoter ?? 'sin atribución'}</strong> · Comisión confirmada: <strong>{format(demoCommission(sales, promoter))}</strong></p>}
      {notice && <span role="status">{notice}</span>}
    </section>
    {showDevnetPayment && DevnetPayment && <Suspense fallback={<p role="status">Cargando la prueba de Solana Devnet…</p>}>
      <DevnetPayment />
    </Suspense>}
  </>
}
