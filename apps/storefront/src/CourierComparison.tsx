import { useState } from 'react'
import { FrameTrim } from './FrameTrim'
import { EcuadorDeliveryFields } from './EcuadorDeliveryFields'
import { deliveryCities, type EcuadorDelivery } from './lib/ecuador-delivery'
import {
  courierWeights, listCourierOffers,
  type CourierSort, type CourierWeight,
} from './lib/courier-comparison'
import './CourierComparison.css'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const formatPrice = (cents: number) => usd.format(cents / 100)

export function CourierComparison() {
  const [destination, setDestination] = useState<EcuadorDelivery>({ province: 'pichincha', city: 'quito' })
  const [weight, setWeight] = useState<CourierWeight>(1)
  const [sort, setSort] = useState<CourierSort>('price')
  const [selectedId, setSelectedId] = useState<string>()
  const city = deliveryCities(destination.province).find(({ id }) => id === destination.city)?.name ?? 'Otra ciudad'
  const offers = listCourierOffers(city, weight, sort)
  const selected = offers.find((offer) => offer.id === selectedId)

  return <section className="courier-section page-width" id="couriers" aria-labelledby="courier-title">
    <div className="eyebrow">Miami → Ecuador · Demo</div>
    <h2 id="courier-title" data-reveal>Compara couriers.</h2>
    <p>Revisa cuánto podría costar la entrega de un envío consolidado desde Miami y cuánto tardaría en llegar.</p>
    <div className="courier-controls instrument-frame" data-reveal="lower">
      <FrameTrim />
      <EcuadorDeliveryFields value={destination} onChange={(next) => {
        setDestination(next)
        setSelectedId(undefined)
      }} />
      <label>Peso facturable estimado
        <select value={weight} onChange={(event) => {
          setWeight(Number(event.target.value) as CourierWeight)
          setSelectedId(undefined)
        }}>
          {courierWeights.map((value) => <option key={value} value={value}>{value.toLocaleString('es-EC')} lb</option>)}
        </select>
      </label>
      <label>Ordenar por
        <select value={sort} onChange={(event) => setSort(event.target.value as CourierSort)}>
          <option value="price">Menor precio comparable</option>
          <option value="delivery">Menor plazo comparable</option>
        </select>
      </label>
    </div>
    <p className="courier-note" data-reveal="lower">
      Tarifas públicas de referencia para compras personales. Los importes parciales quedan fuera del orden por precio.
      El plazo empieza en Miami. El envío de la tienda al casillero y el valor de los artículos se calculan aparte.
    </p>
    {sort === 'price' && !offers.some(({ priceKind }) => priceKind === 'estimate') &&
      <p className="courier-note">El precio con entrega en este destino requiere cotización.</p>}
    <div className="courier-grid">
      {offers.map((offer) => <article className="courier-card instrument-frame" key={offer.id} data-reveal>
        <FrameTrim />
        <div className="courier-card-content">
          <h3>{offer.name}</h3>
          <dl>
            <div><dt>Envío</dt><dd>{offer.cents === undefined ? 'Por cotizar' : formatPrice(offer.cents)}</dd></div>
            <div><dt>Entrega</dt><dd>{offer.delivery}</dd></div>
          </dl>
          {offer.priceLabel && <p className="courier-price-label">{offer.priceLabel}</p>}
          <p>{offer.detail}</p>
          <div className="courier-actions">
            <button className={`button button-small ${selectedId === offer.id ? 'button-dark' : 'button-outline'}`}
              data-sound="nav" type="button" aria-pressed={selectedId === offer.id}
              aria-label={`Elegir ${offer.name} en la demo`} onClick={() => setSelectedId(offer.id)}>
              {selectedId === offer.id ? 'Seleccionado' : 'Elegir en demo'}
            </button>
            <a href={offer.source} target="_blank" rel="noreferrer" aria-label={`Ver tarifas de ${offer.name}`}>Ver tarifas</a>
          </div>
        </div>
      </article>)}
    </div>
    <div className="courier-selection" role="status">
      {selected && <>
        <strong>{selected.name} · {city}</strong>
        <span>{selected.priceKind === 'estimate' && selected.cents !== undefined
          ? `Envío estimado ${formatPrice(selected.cents)}`
          : 'Total de envío pendiente de confirmar'}</span>
      </>}
    </div>
    <p className="courier-note">Selección de prueba. Para operar con SOLARA se requieren tarifas comerciales y un acuerdo de comisión con cada courier.</p>
  </section>
}
