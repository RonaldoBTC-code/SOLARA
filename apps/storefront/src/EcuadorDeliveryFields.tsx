import { shippingDestinations, type EcuadorDelivery } from './lib/ecuador-delivery'
import { provinces } from './lib/solar-location'

const provinceOptions = Object.entries(provinces).sort(([, a], [, b]) => a.name.localeCompare(b.name, 'es-EC'))

export function EcuadorDeliveryFields({ value, onChange }: {
  value: EcuadorDelivery
  onChange: (next: EcuadorDelivery) => void
}) {
  const cities = shippingDestinations.filter(({ province }) => province === value.province)

  return <>
    <label>Provincia de entrega
      <select autoComplete="address-level1" value={value.province} onChange={(event) => {
        const province = event.target.value
        const city = shippingDestinations.find((destination) => destination.province === province)?.id ?? ''
        onChange({ province, city })
      }}>
        <option value="">Selecciona una provincia</option>
        {provinceOptions.map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </label>
    <label>Ciudad de entrega
      <select autoComplete="address-level2" value={value.city} disabled={cities.length === 0}
        onChange={(event) => onChange({ ...value, city: event.target.value })}>
        {cities.length === 0 && <option value="">Selecciona una provincia primero</option>}
        {cities.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
        {cities.length > 0 && <option value="other">Otra ciudad o parroquia</option>}
      </select>
    </label>
  </>
}
