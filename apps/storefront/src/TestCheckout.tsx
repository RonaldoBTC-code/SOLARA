import { useState } from 'react'
import { getTestCharge, simulateTestPayment, type TestPaymentMethod, type TestPaymentOutcome } from './lib/checkout-test'
import { dropiQuoteDate, getDropiTestQuote, getDropiTestRates, shippingDestinations, type CheckoutCartLine } from './lib/dropi-test-shipping'
import './TestCheckout.css'

const amountFormat = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function TestCheckout({ subtotalCents, lines }: { subtotalCents: number; lines: CheckoutCartLine[] }) {
  const [method, setMethod] = useState<TestPaymentMethod>('usd')
  const [destination, setDestination] = useState('')
  const [carrier, setCarrier] = useState('')
  const [payment, setPayment] = useState<ReturnType<typeof simulateTestPayment> | null>(null)
  const quote = getDropiTestQuote(lines)
  const rates = getDropiTestRates(lines, destination)
  const rate = rates.find((option) => option.carrier === carrier) ?? rates[0]
  const totalCents = rate ? subtotalCents + rate.costCents : null
  const charge = totalCents === null ? null : getTestCharge(totalCents, method)
  const amount = totalCents === null ? null : amountFormat.format(totalCents / 100)
  const approved = payment?.outcome === 'approved'

  function changeMethod(next: TestPaymentMethod) {
    setMethod(next)
    setPayment(null)
  }

  function simulate(outcome: TestPaymentOutcome) {
    if (totalCents === null) return

    setPayment((current) => current?.outcome === 'approved'
      ? current
      : simulateTestPayment(totalCents, method, outcome))
  }

  return <section className="test-checkout" aria-labelledby="test-checkout-title">
    <header>
      <div className="eyebrow">Modo de pruebas</div>
      <h3 id="test-checkout-title">Simula el pago</h3>
      <p>Consulta el flete de referencia y simula el total. No se realizan cobros ni pedidos.</p>
    </header>
    <fieldset className="test-checkout-shipping" disabled={approved}>
      <legend>{quote?.origin ? `Envío desde ${quote.origin}` : 'Envío'}</legend>
      <label>
        Ciudad de destino
        <select value={destination} onChange={(event) => {
          setDestination(event.target.value)
          setCarrier('')
          setPayment(null)
        }}>
          <option value="">Selecciona una ciudad</option>
          {shippingDestinations.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      {rate && <label>
        Transportadora
        <select value={rate.carrier} onChange={(event) => {
          setCarrier(event.target.value)
          setPayment(null)
        }}>
          {rates.map((option) => <option key={option.carrier} value={option.carrier}>
            {option.carrier} · USD {amountFormat.format(option.costCents / 100)}
          </option>)}
        </select>
      </label>}
      <p>Cotización de referencia de Dropi del {dropiQuoteDate} · Servicio normal · Sin cobro contra entrega</p>
      {!quote && <p role="status">Las tarifas de prueba se aplican a una sola unidad. Prueba cada producto por separado.</p>}
    </fieldset>
    <fieldset disabled={approved}>
      <legend>Método de prueba</legend>
      <label><input type="radio" name="test-payment-method" checked={method === 'usd'} onChange={() => changeMethod('usd')} /> Tarjeta en USD</label>
      <label><input type="radio" name="test-payment-method" checked={method === 'usdc'} onChange={() => changeMethod('usdc')} /> Cripto en USDC simulado</label>
    </fieldset>
    {method === 'usdc' && <p>Conversión ficticia de 1 USD a 1 USDC para esta prueba.</p>}
    <dl className="test-checkout-totals" aria-live="polite">
      <div><dt>Subtotal</dt><dd>{amountFormat.format(subtotalCents / 100)} USD</dd></div>
      <div><dt>Envío</dt><dd>{rate ? `${amountFormat.format(rate.costCents / 100)} USD` : 'Pendiente'}</dd></div>
      <div className="test-checkout-total"><dt>Total simulado</dt><dd>{charge ? `${amount} ${charge.currency}` : 'Pendiente'}</dd></div>
    </dl>
    <div className="test-checkout-actions">
      {approved ? <button type="button" className="button button-outline" onClick={() => setPayment(null)}>Iniciar otra prueba</button> : <>
        <button type="button" className="button button-dark" disabled={!charge} onClick={() => simulate('approved')}>Simular aprobación</button>
        <button type="button" className="button button-outline" disabled={!charge} onClick={() => simulate('declined')}>Simular rechazo</button>
      </>}
    </div>
    <div className="test-checkout-result" role="status">
      {payment && (approved
        ? `Pago de prueba aprobado · ${amount} ${payment.currency}.`
        : `Pago de prueba rechazado · ${payment.currency}. Puedes volver a intentarlo.`)}
    </div>
  </section>
}
