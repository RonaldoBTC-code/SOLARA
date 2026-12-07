import { useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { ProductGallery } from './ProductGallery'
import './ReferralOffers.css'
import { getSupabase } from './lib/supabase'
import { getReferralLink, referralProviders, type ReferralOffer } from './lib/referral-offers'

const productDetails: Partial<Record<string, { provider: ReferralOffer['provider']; image: string; description: string }>> = {
  'shein-visera-deportiva-eeuu': {
    provider: 'shein',
    image: 'https://img.ltwebstatic.com/images3_spmp/2025/01/04/03/1735989907535bf752e71d2c4f74a302441b8c91aa_thumbnail_405x552.jpg',
    description: 'Visera unisex de copa abierta para correr, caminar o entrenar al aire libre.',
  },
  'temu-gorra-malla-eeuu': {
    provider: 'temu',
    image: 'https://img.kwcdn.com/product/fancy/788e891e-efd0-4925-bb7d-cce200da2e48.jpg?imageView2/2/w/360/q/80/format/avif',
    description: 'Gorra ligera con paneles de malla para caminatas y actividades al aire libre.',
  },
}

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
    <p>El precio, la disponibilidad y la entrega se confirman en cada tienda según el país. SOLARA puede recibir una comisión por compras elegibles.</p>
    {unavailable ? <p role="status">Las ofertas por referido no están disponibles en este momento.</p>
      : !links ? <p role="status">Consultando ofertas…</p>
      : links.length === 0 ? <p>Aún no hay ofertas por referido publicadas.</p>
      : <>
        <div className="referral-grid">
          {links.map(({ slug, title, provider, market_label, href }) => {
            const details = productDetails[slug]
            const product = details?.provider === provider ? details : undefined

            return <article id={slug} className="referral-card instrument-frame" key={slug} data-reveal>
              <FrameTrim />
              {product && <ProductGallery name={title} urls={[product.image]} cutout />}
              <div className="referral-card-info">
                <h4>{title}</h4>
                {product && <p>{product.description}</p>}
                <p className="referral-card-market">{market_label}</p>
                <a className="referral-link button button-outline button-small" href={href} target="_blank" rel="sponsored noopener"
                  aria-label={`Ver ${title} en ${referralProviders[provider]}`}>Ver en {referralProviders[provider]}</a>
              </div>
            </article>
          })}
        </div>
        <p>Si compras en Estados Unidos y usas un casillero, cotiza el tramo Miami → Ecuador antes de pagar.</p>
        <a className="button button-outline button-small" href="#couriers" data-sound="nav">Comparar envíos desde Miami</a>
      </>}
  </section>
}
