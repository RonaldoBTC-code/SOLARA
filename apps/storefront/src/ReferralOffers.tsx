import { useEffect, useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { accessoryOffers } from './lib/accessory-offers'
import { ProductGallery } from './ProductGallery'
import './ReferralOffers.css'
import { getSupabase } from './lib/supabase'
import { getReferralLink, referralProviders, type ReferralOffer } from './lib/referral-offers'

const productDetails: Partial<Record<string, { provider: ReferralOffer['provider']; image: string; description: string }>> = {
  'shein-visera-deportiva-eeuu': {
    provider: 'shein',
    image: '/products/solara-shein-visera-cutout.webp',
    description: 'Visera unisex de copa abierta para correr, caminar o entrenar al aire libre.',
  },
  'temu-gorra-malla-eeuu': {
    provider: 'temu',
    image: '/products/solara-temu-gorra-cutout.webp',
    description: 'Gorra ligera con paneles de malla para caminatas y actividades al aire libre.',
  },
}

export default function PartnerProducts() {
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
        .select('slug, title, provider, referral_url')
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

  const directOffers = accessoryOffers.filter(({ provider, id }) =>
    provider !== 'cj' && !links?.some(({ slug }) => slug === id))

  return <section className="products-section page-width" id="tiendas" aria-labelledby="partner-products-title">
    <h2 id="partner-products-title" data-reveal>Accesorios de SHEIN y Temu.</h2>
    <p data-reveal="lower">Abre el producto y elige tu país de entrega en la tienda. Allí se confirman el precio, el stock y la cobertura, y se gestiona el pedido.</p>
    {unavailable && <p role="status">Los enlaces de afiliado no están disponibles en este momento.</p>}
    {!unavailable && !links && <p role="status">Consultando enlaces de afiliado…</p>}
    <div className="referral-grid">
      {links?.map(({ slug, title, provider, href }) => {
        const details = productDetails[slug]
        const product = details?.provider === provider ? details : undefined

        return <article id={slug} className="referral-card instrument-frame" key={slug} data-reveal>
          <FrameTrim />
          {product && <ProductGallery name={title} urls={[product.image]} cutout />}
          <div className="referral-card-info">
            <h3>{title}</h3>
            {product && <p>{product.description}</p>}
            <p className="referral-card-market">{referralProviders[provider]} · Precio y entrega en la tienda</p>
            <a className="referral-link" href={href} target="_blank" rel="sponsored noopener"
              aria-label={`Comprar ${title} en ${referralProviders[provider]}`}>Comprar en {referralProviders[provider]}</a>
            <a className="referral-guide-link" href="#guia-de-compra">Cómo pedir y configurar el courier</a>
          </div>
        </article>
      })}
      {directOffers.map(({ id, title, provider, description, image, href, availabilityNote }) => {
        const storeName = provider === 'shein' ? 'SHEIN' : 'Temu'
        return <article id={id} className="referral-card instrument-frame" key={id} data-reveal>
          <FrameTrim />
          {image && <ProductGallery name={title} urls={[image]} cutout />}
          <div className="referral-card-info">
            <h3>{title}</h3>
            <p>{description}</p>
            {availabilityNote && <p>{availabilityNote}</p>}
            <p className="referral-card-market">{storeName} · Enlace directo</p>
            <a className="referral-link" href={href} target="_blank" rel="noreferrer"
              aria-label={'Ver ' + title + ' en ' + storeName}>Ver en {storeName}</a>
          </div>
        </article>
      })}
    </div>
    {Boolean(links?.length) && <p className="commerce-note" data-reveal="lower">SOLARA puede recibir una comisión por los enlaces de afiliado si la tienda valida la compra y el país es elegible.</p>}
    <section className="trade-box instrument-frame" data-reveal="lower" id="guia-de-compra" aria-labelledby="purchase-guide-title">
      <FrameTrim />
      <h3 id="purchase-guide-title">Cómo pedir y configurar el courier</h3>
      <ol className="referral-guide">
        <li><strong>Comprueba la entrega directa.</strong> Abre la ficha de la tienda y selecciona tu país. Revisa el precio, la entrega y las devoluciones. Si la tienda entrega a tu dirección, puedes pedir y hacer seguimiento allí.</li>
        <li><strong>Si usas casillero en Miami, cotiza primero.</strong> Confirma que la tienda acepte esa dirección y que el courier cubra tu destino y acepte el artículo. Para Ecuador, compara el total de producto, envío a Miami, flete internacional, tributos y entrega local. Abre el casillero a tu nombre y copia la dirección exacta, el código de cliente y el ZIP que te asignen.</li>
        <li><strong>Registra y sigue el paquete.</strong> Compra en la tienda usando los datos del casillero. Cuando te den la guía, registra el paquete y su factura con el courier. Si son dos compras, consulta si ambas pueden consolidarse antes del despacho. Sigue el primer tramo en la tienda y el segundo con el courier.</li>
      </ol>
      <p><a className="referral-guide-link" href="#couriers">Comparar couriers de Miami a Ecuador</a></p>
      <p className="commerce-note">Para otros países, confirma cobertura y condiciones de importación con un courier de tu destino. <a href="https://www.aduana.gob.ec/servicio-al-ciudadano/envios-courier-postal/" target="_blank" rel="noreferrer">Reglas de aduana para Ecuador</a>.</p>
    </section>
  </section>
}
