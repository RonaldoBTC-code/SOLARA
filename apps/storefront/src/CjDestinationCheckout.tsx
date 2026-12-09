import { lazy, Suspense, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { cjMadridQuote, getCjSpainQuote } from './lib/cj-spain-quote'
import type { CheckoutCartLine } from './lib/dropi-test-shipping'

const CjTestCheckout = lazy(() => import('./CjTestCheckout'))
const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })

export default function CjDestinationCheckout({ lines, subtotal }: { lines: readonly CheckoutCartLine[]; subtotal: number }) {
  const [country, setCountry] = useState('US')
  const [zip, setZip] = useState<string>(cjMadridQuote.zip)
  const quote = country === 'ES' ? getCjSpainQuote(lines, zip) : undefined

  return <>
    <div className="trade-controls">
      <label>País de entrega para accesorios CJ
        <select value={country} onChange={(event) => setCountry(event.target.value)}>
          <option value="US">Estados Unidos</option>
          <option value="ES">España</option>
        </select>
      </label>
    </div>
    {country === 'US'
      ? <Suspense fallback={<p role="status">Cargando cotización de CJ…</p>}>
        <CjTestCheckout lines={lines} subtotal={subtotal} />
      </Suspense>
      : <section className="trade-box instrument-frame" aria-labelledby="madrid-quote-title">
        <FrameTrim />
        <header className="trade-head">
          <h3 id="madrid-quote-title">Envío de referencia a España</h3>
          <span>CJdropshipping · USD</span>
        </header>
        <div className="trade-controls">
          <label>Código postal de destino
            <input type="text" inputMode="numeric" maxLength={5} value={zip} onChange={(event) => setZip(event.target.value)} />
          </label>
        </div>
        <div className="trade-quote" role="status">
          <p>Subtotal de productos <strong>{usd.format(subtotal / 100)}</strong></p>
          {quote ? <>
            <p>Envío conjunto · {quote.carrier} <strong>{usd.format(quote.cents / 100)}</strong></p>
            <p className="trade-total">Total de referencia <strong>{usd.format((subtotal + quote.cents) / 100)} USD</strong></p>
            <small>China a Madrid {quote.zip} · {quote.days} estimados · Consulta del {quote.date}. Los impuestos locales pueden variar.</small>
          </> : <p>Esta referencia aplica a una visera y una gorra de CJ juntas, con destino a Madrid 28001.</p>}
        </div>
        <p className="commerce-note">Cotización de prueba. Pago y pedido pendientes de habilitación para España.</p>
      </section>}
  </>
}
