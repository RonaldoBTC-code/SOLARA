import { useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { getSupabase } from './lib/supabase'
import { getReferralLink, referralProviders, type ReferralOffer } from './lib/referral-offers'

export default function ReferralOffers() {
  const [offers, setOffers] = useState<ReferralOffer[] | null>(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const client = getSupabase()
      if (!client) {
        if (!cancelled) setOffers([])
        return
      }
      const { data, error } = await (await client).from('store_referral_offers')
        .select('slug, title, provider, market_label, referral_url')
        .eq('is_published', true)
        .order('title')
        .order('slug')
        .returns<ReferralOffer[]>()
      if (error) throw error
      if (!cancelled) setOffers(data)
    }

    void load().catch(() => { if (!cancelled) setUnavailable(true) })
    return () => { cancelled = true }
  }, [])

  const links = offers?.flatMap((offer) => {
    const href = getReferralLink(offer.provider, offer.referral_url)
    return href ? [{ ...offer, href }] : []
  })

  return <section id="referidos" className="trade-box instrument-frame" aria-labelledby="referral-offers-title">
    <FrameTrim />
    <header className="trade-head"><h3 id="referral-offers-title">Compras por referido</h3></header>
    <p>La tienda externa cobra y gestiona el envío y las devoluciones. SOLARA puede recibir una comisión por compras elegibles.</p>
    {unavailable ? <p role="status">Las ofertas por referido no están disponibles en este momento.</p>
      : !links ? <p role="status">Consultando ofertas…</p>
      : links.length === 0 ? <p>Aún no hay ofertas por referido publicadas.</p>
      : links.map(({ slug, title, provider, market_label, href }) => <div className="store-offer" key={slug}>
        <strong>{title}</strong>
        <span>{market_label}</span>
        <a className="button button-outline button-small" href={href} target="_blank" rel="sponsored noopener"
          aria-label={`Ver ${title} en ${referralProviders[provider]}`}>Ver en {referralProviders[provider]}</a>
      </div>)}
  </section>
}
