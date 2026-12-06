import { useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { cjNewYorkQuote, getCjTestQuote } from './lib/cj-test-catalog'
import type { CheckoutCartLine } from './lib/dropi-test-shipping'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const format = (cents: number) => usd.format(cents / 100)

export default function CjTestCheckout({ lines, subtotal }: { lines: readonly CheckoutCartLine[]; subtotal: number }) {
  const [zip, setZip] = useState<string>(cjNewYorkQuote.zip)
  const quote = getCjTestQuote(lines, zip)
  const destinationMatches = zip.trim() === cjNewYorkQuote.zip

  return <section className="trade-box instrument-frame" id="envio-cj" aria-labelledby="cj-quote-title">
    <FrameTrim />
    <header className="trade-head">
      <h3 id="cj-quote-title">Envío de prueba · CJdropshipping</h3>
      <span>Estados Unidos · USD</span>
    </header>
    <div className="trade-controls">
      <label>Código postal de destino
        <input type="text" inputMode="numeric" autoComplete="off" maxLength={5} value={zip}
          onChange={(event) => setZip(event.target.value)} />
      </label>
    </div>
    <div className="trade-quote" role="status">
      <p>Subtotal de productos <strong>{format(subtotal)}</strong></p>
      {quote ? <>
        <p>Envío conjunto · {quote.carrier} <strong>{format(quote.cents)}</strong></p>
        <p className="trade-total">Total de referencia <strong>{format(subtotal + quote.cents)} USD</strong></p>
        <small>{quote.origin} a Nueva York {quote.zip} · Tránsito estimado de {quote.days} · Cotización del {quote.date}.</small>
      </> : <p>{destinationMatches
        ? 'Agrega una visera y una gorra para aplicar el flete conjunto.'
        : 'La tarifa de referencia está disponible para Nueva York, ZIP 10001.'}</p>}
    </div>
    <small>Prueba de cotización sin pedidos ni cobros.</small>
  </section>
}
