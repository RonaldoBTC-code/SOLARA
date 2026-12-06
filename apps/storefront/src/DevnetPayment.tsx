import { useEffect, useRef, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { checkDevnetPayment, isDevnetReceipt, signDevnetPayment, type DevnetReceipt, type DevnetResult } from './lib/solana-devnet'

const receiptKey = 'solara.devnet-payment.v1'
const messages: Record<DevnetResult, string> = {
  pending: 'Esperando confirmación en Solana Devnet.',
  finalized: 'Transferencia confirmada en Devnet · 1 USDC de prueba.',
  failed: 'La transferencia de prueba falló en Devnet.',
  expired: 'La firma venció en Devnet. Puedes iniciar otra prueba.',
}

function loadReceipt() {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(receiptKey) ?? 'null')
    return isDevnetReceipt(value) ? value : null
  } catch {
    return null
  }
}

export default function DevnetPayment() {
  const [receipt, setReceipt] = useState(loadReceipt)
  const [notice, setNotice] = useState('')
  const [result, setResult] = useState<DevnetResult>('pending')
  const [busy, setBusy] = useState(false)
  const inProgress = useRef(false)

  useEffect(() => {
    if (!receipt) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>

    async function poll(current: DevnetReceipt, remaining: number) {
      const next = await checkDevnetPayment(current).catch(() => 'pending' as const)
      if (cancelled) return
      setResult(next)
      if (next === 'pending' && remaining > 0) {
        timer = setTimeout(() => void poll(current, remaining - 1), 2000)
      }
    }

    void poll(receipt, 12)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [receipt])

  async function run() {
    if (inProgress.current) return
    inProgress.current = true
    setBusy(true)
    setNotice('Conecta Phantom y revisa la transferencia en Solana Devnet.')
    let signed = false
    try {
      await signDevnetPayment((next) => {
        sessionStorage.setItem(receiptKey, JSON.stringify(next))
        signed = true
        setResult('pending')
        setReceipt(next)
      })
      setNotice('')
    } catch (error) {
      const rejected = typeof error === 'object' && error !== null && 'code' in error && error.code === 4001
      setNotice(signed
        ? 'La respuesta de la red se interrumpió. Verifica la firma antes de volver a intentar.'
        : rejected ? 'Cancelaste la solicitud en Phantom.'
        : error instanceof Error ? error.message : 'Phantom no pudo iniciar la prueba.')
    } finally {
      inProgress.current = false
      setBusy(false)
    }
  }

  async function refresh(current: DevnetReceipt) {
    if (inProgress.current) return
    inProgress.current = true
    setBusy(true)
    try {
      setResult(await checkDevnetPayment(current))
      setNotice('')
    } catch {
      setNotice('Devnet no respondió. Puedes volver a verificar esta misma firma.')
    } finally {
      inProgress.current = false
      setBusy(false)
    }
  }

  return <section id="solana-devnet" className="trade-box instrument-frame" aria-labelledby="solana-devnet-title">
    <FrameTrim />
    <header className="trade-head">
      <h3 id="solana-devnet-title">Prueba con Phantom</h3>
      <span>Solana Devnet</span>
    </header>
    <p>Transfiere <strong>1 USDC de prueba</strong> a la cuenta de demostración. Esta transferencia se registra en Devnet y queda fuera de los pedidos de SOLARA.</p>
    <p>En Phantom, selecciona Solana Devnet. Necesitas 1 USDC de esa red y SOL de prueba para la comisión.</p>
    <div className="trade-actions">
      {(!receipt || result === 'expired' || result === 'failed') &&
        <button type="button" className="button button-dark button-small" disabled={busy} onClick={run}>
          Probar 1 USDC con Phantom
        </button>}
      {receipt && <>
        {result === 'pending' &&
          <button type="button" className="button button-outline button-small" disabled={busy} onClick={() => void refresh(receipt)}>
            Verificar transferencia
          </button>}
        <a className="button button-outline button-small" href={`https://explorer.solana.com/tx/${receipt.signature}?cluster=devnet`} target="_blank" rel="noreferrer">
          Ver firma en Solana Explorer
        </a>
      </>}
    </div>
    {(receipt || notice) && <div role="status">{receipt && <p>{messages[result]}</p>}{notice && <p>{notice}</p>}</div>}
  </section>
}
