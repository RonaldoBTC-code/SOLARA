import { useEffect, useState } from 'react'
import { isActiveDemoPromoter } from './catalog'
import { activeReferral, promoterCodePattern, type Referral } from './demo-commerce'

const key = 'solara.demo-referral.v1'

function readReferral(): Referral | null {
  try {
    return activeReferral(JSON.parse(localStorage.getItem(key) ?? 'null'), Date.now())
  } catch {
    return null
  }
}

export function useDemoReferral() {
  const [referral, setReferral] = useState(readReferral)
  const [pending, setPending] = useState(() => new URLSearchParams(window.location.search).has('ref'))
  useEffect(() => {
    const url = new URL(window.location.href)
    const code = url.searchParams.get('ref')?.trim().toLowerCase()
    const stored = readReferral()
    const candidate = code && promoterCodePattern.test(code) ? code : stored?.code
    if (!candidate) {
      queueMicrotask(() => setPending(false))
      return
    }
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
    void isActiveDemoPromoter(candidate, signal).then((valid) => {
      if (controller.signal.aborted) return
      if (!valid && candidate !== stored?.code) return
      const next = valid ? (code === candidate ? { code, seenAt: Date.now() } : stored) : null
      setReferral(next)
      try {
        if (next) localStorage.setItem(key, JSON.stringify(next))
        else localStorage.removeItem(key)
      } catch {
        // Attribution remains available in memory during the current visit.
      }
      if (code === candidate) {
        url.searchParams.delete('ref')
        history.replaceState(history.state, '', url)
      }
    }).catch(() => undefined).finally(() => {
      if (!controller.signal.aborted) setPending(false)
    })
    return () => controller.abort()
  }, [])
  return { referral, pending }
}
