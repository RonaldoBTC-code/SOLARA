import { useState } from 'react'
import { getTestCharge, simulateTestPayment, type TestPaymentMethod, type TestPaymentOutcome } from './lib/checkout-test'
import './TestCheckout.css'

const amountFormat = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export default function TestCheckout({ subtotalCents }: { subtotalCents: number }) {
  const [method, setMethod] = useState<TestPaymentMethod>('usd')
  const [payment, setPayment] = useState<ReturnType<typeof simulateTestPayment> | null>(null)
  const charge = getTestCharge(subtotalCents, method)
  const amount = amountFormat.format(subtotalCents / 100)
  const approved = payment?.outcome === 'approved'

  function changeMethod(next: TestPaymentMethod) {
    setMethod(next)
    setPayment(null)
  }

  function simulate(outcome: TestPaymentOutcome) {
    setPayment((current) => current?.outcome === 'approved'
      ? current
      : simulateTestPayment(subtotalCents, method, outcome))
  }

  return <section className="test-checkout" aria-labelledby="test-checkout-title">
    <header>
      <div className="eyebrow">Modo de pruebas</div>
      <h3 id="test-checkout-title">Simula el pago</h3>
      <p>Usa el subtotal de tu carrito. Esta prueba no cobra, conecta billeteras ni envía pedidos.</p>
    </header>
    <fieldset disabled={approved}>
      <legend>Método de prueba</legend>
      <label><input type="radio" name="test-payment-method" checked={method === 'usd'} onChange={() => changeMethod('usd')} /> Tarjeta en USD</label>
      <label><input type="radio" name="test-payment-method" checked={method === 'usdc'} onChange={() => changeMethod('usdc')} /> Cripto en USDC simulado</label>
    </fieldset>
    {method === 'usdc' && <p>Conversión ficticia de 1 USD a 1 USDC para esta prueba.</p>}
    <div className="test-checkout-total"><span>Importe simulado</span><strong>{amount} {charge.currency}</strong></div>
    <div className="test-checkout-actions">
      {approved ? <button type="button" className="button button-outline" onClick={() => setPayment(null)}>Iniciar otra prueba</button> : <>
        <button type="button" className="button button-dark" onClick={() => simulate('approved')}>Simular aprobación</button>
        <button type="button" className="button button-outline" onClick={() => simulate('declined')}>Simular rechazo</button>
      </>}
    </div>
    <div className="test-checkout-result" role="status">
      {payment && (approved
        ? `Pago de prueba aprobado · ${amount} ${payment.currency}.`
        : `Pago de prueba rechazado · ${payment.currency}. Puedes volver a intentarlo.`)}
    </div>
  </section>
}
