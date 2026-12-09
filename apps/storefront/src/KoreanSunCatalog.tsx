import { useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { ProductGallery } from './ProductGallery'

const markets = {
  EC: {
    country: 'Ecuador', destination: 'Quito', store: 'Pibubeauty',
    currency: 'USD', shippingCents: 650,
    delivery: 'Servientrega · opción Ciudades costa y sierra',
    policy: 'https://pibubeautyec.beta.kyte.site/es/c/protectores-solares/1674660740920-kv1xy',
  },
  US: {
    country: 'Estados Unidos', destination: 'Nueva York', store: 'StyleKorean',
    currency: 'USD', shippingCents: 0,
    delivery: 'Delivered Korea · envío gratis por encima de USD 35, sujeto a elegibilidad. Impuestos y cargos adicionales se confirman en la tienda.',
    policy: 'https://www.stylekorean.com/es/cs/shipping-delivery',
  },
  ES: {
    country: 'España', destination: 'Madrid', store: 'Notino',
    currency: 'EUR', shippingCents: 395,
    delivery: 'Correos Express · tarifa para España peninsular',
    policy: 'https://www.notino.es/pago-y-envio/',
  },
} as const

type Market = keyof typeof markets
type Offer = { cents: number; url: string }

const products: ReadonlyArray<{ id: string; name: string; offers: Record<Market, Offer> }> = [
  {
    id: 'joseon',
    name: 'Beauty of Joseon Relief Sun Aqua-Fresh Rice + B5',
    offers: {
      EC: { cents: 2500, url: 'https://pibubeautyec.beta.kyte.site/es/p/beauty-of-joseon---relief-sun-aqua-fresh-rice-b5-spf50-pa/1774044763099-kv1xy' },
      US: { cents: 1300, url: 'https://www.stylekorean.com/product/beauty-of-joseon-relief-sun-aqua-fresh-rice-b5-50ml/1789698206' },
      ES: { cents: 1270, url: 'https://www.notino.es/beauty-of-joseon/relief-sun-aqua-fresh-gel-crema-protector-spf-50/' },
    },
  },
  {
    id: 'skin1004',
    name: 'SKIN1004 Madagascar Centella Hyalu-Cica Water-Fit Sun Serum',
    offers: {
      EC: { cents: 2350, url: 'https://pibubeautyec.beta.kyte.site/es/p/skin1004-madagascar-centella-hyalucica-water-fit-spf50-pa-50ml/1689487124966-kv1xy' },
      US: { cents: 1100, url: 'https://www.stylekorean.com/product/skin1004-timedeal-madagascar-centella-hyalu-cica-water-fit-sun-serum-50ml/1661399353' },
      ES: { cents: 1540, url: 'https://www.notino.es/skin1004/madagascar-centella-hyalu-cica-water-fit-sun-serum-serum-protector-con-efecto-humectante/p-16153574/' },
    },
  },
  {
    id: 'tocobo',
    name: 'TOCOBO Cica Calming Sun Serum',
    offers: {
      EC: { cents: 2250, url: 'https://pibubeautyec.beta.kyte.site/es/p/tocobo-cica-calming-sun-serum-spf50-pa-50ml/1716954581956-kv1xy' },
      US: { cents: 1500, url: 'https://www.stylekorean.com/product/tocobo-cica-calming-sun-serum/1793701189' },
      ES: { cents: 1050, url: 'https://www.notino.es/tocobo/cica-calming-sun-serum-protector-solar-en-barra-con-efectos-calmantes/' },
    },
  },
]

export function KoreanSunCatalog() {
  const [market, setMarket] = useState<Market>('EC')
  const route = markets[market]
  const money = new Intl.NumberFormat('es-EC', { style: 'currency', currency: route.currency, currencyDisplay: 'code' })
  const subtotal = products.reduce((sum, { offers }) => sum + offers[market].cents, 0)

  return <section className="products-section page-width" id="protectores-coreanos" aria-labelledby="korean-sun-title">
    <h2 id="korean-sun-title" data-reveal>Protectores solares coreanos.</h2>
    <p className="commerce-note">Estas fichas abren tiendas externas. Selecciona allí el mismo país para confirmar el stock, el importe y la entrega.</p>
    <div className="trade-controls">
      <label htmlFor="korean-sun-destination">País de entrega</label>
      <select id="korean-sun-destination" value={market} onChange={(event) => setMarket(event.target.value as Market)}>
        {Object.entries(markets).map(([code, { country }]) => <option value={code} key={code}>{country}</option>)}
      </select>
    </div>
    <div className="store-product-grid">
      {products.map(({ id, name, offers }) => <article key={id} className="product-card store-preview-card instrument-frame" data-reveal>
        <FrameTrim />
        <ProductGallery name={name} urls={['/products/solara-korean-' + id + '.webp']} cutout />
        <div className="product-info">
          <div className="product-meta"><span>Protección solar</span><span>50 ml</span></div>
          <h3>{name}</h3>
          <div className="product-buy">
            <strong>{money.format(offers[market].cents / 100)}</strong>
            <a className="button button-outline button-small" href={offers[market].url} target="_blank" rel="noopener noreferrer"
              aria-label={'Ver ' + name + ' en ' + route.store}>Ver en la tienda</a>
          </div>
        </div>
      </article>)}
    </div>
    <section className="trade-box instrument-frame" data-reveal aria-labelledby="korean-shipping-title">
      <FrameTrim />
      <h3 id="korean-shipping-title">Flete de referencia · {route.destination}</h3>
      <div className="trade-quote" aria-live="polite">
        <p>Una unidad de cada protector · {route.store} <strong>{money.format(subtotal / 100)}</strong></p>
        <p>Envío conjunto <strong>{money.format(route.shippingCents / 100)}</strong></p>
        <p className="trade-total">Total estimado <strong>{money.format((subtotal + route.shippingCents) / 100)}</strong></p>
      </div>
      <p className="commerce-note">{route.delivery}. Precios de referencia consultados el 7 dic. 2026. <a href={route.policy} target="_blank" rel="noopener noreferrer">Ver condiciones de {route.store}</a></p>
    </section>
  </section>
}
