import { useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { getSupabase } from './lib/supabase'

type Receipt = {
  signature: string
  postal_code: string
  subtotal_cents: number
  shipping_cents: number
  total_cents: number
  confirmed_at: string
}

const amount = new Intl.NumberFormat('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const date = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' })
const format = (cents: number) => amount.format(cents / 100)

export default function CjDevnetReceipt() {
  const [state, setState] = useState<Receipt | 'loading' | 'unavailable'>('loading')

  useEffect(() => {
    let cancelled = false
    const client = getSupabase()
    async function load() {
      if (!client) return 'unavailable' as const
      const { data, error } = await (await client).from('cj_devnet_receipts')
        .select('signature, postal_code, subtotal_cents, shipping_cents, total_cents, confirmed_at')
        .eq('quote_key', 'visor-cap-us-10001')
        .order('confirmed_at', { ascending: false })
        .order('signature')
        .limit(1)
        .maybeSingle<Receipt>()
      return error || !data ? 'unavailable' as const : data
    }

    void load().catch(() => 'unavailable' as const).then((result) => {
      if (!cancelled) setState(result)
    })
    return () => { cancelled = true }
  }, [])

  return <section className="trade-box instrument-frame" aria-labelledby="cj-receipt-title">
    <FrameTrim />
    <header className="trade-head">
      <h3 id="cj-receipt-title">Comprobante de demostración</h3>
      <span>Solana Devnet</span>
    </header>
    {typeof state === 'string' ? <p role="status">
      {state === 'loading' ? 'Consultando el comprobante…' : 'El comprobante no está disponible en este momento.'}
    </p> : <>
      <p>Transferencia de prueba finalizada el {date.format(new Date(state.confirmed_at))} · Visera y gorra a Nueva York {state.postal_code}.</p>
      <div className="trade-quote">
        <p>Productos <strong>{format(state.subtotal_cents)} USD</strong></p>
        <p>Envío <strong>{format(state.shipping_cents)} USD</strong></p>
        <p className="trade-total">Total transferido <strong>{format(state.total_cents)} USDC de prueba</strong></p>
      </div>
      <a className="button button-outline button-small" href={`https://explorer.solana.com/tx/${encodeURIComponent(state.signature)}?cluster=devnet`}
        target="_blank" rel="noreferrer">Ver comprobante en Solana Explorer</a>
    </>}
  </section>
}
