import { cantonsByProvince } from './ecuador-cantons.ts'
import type { ProvinceKey } from './solar-location.ts'

type ShippingDestination = {
  id: string
  name: string
  province: ProvinceKey
  tocoboGintracomCents: number | null
}

// Dropi Ecuador, normal service without cash on delivery; one of each TOCOBO stick.
export const shippingDestinations = [
  { id: 'cuenca', name: 'Cuenca', province: 'azuay', tocoboGintracomCents: 511 },
  { id: 'guaranda', name: 'Guaranda', province: 'bolivar', tocoboGintracomCents: 511 },
  { id: 'azogues', name: 'Azogues', province: 'canar', tocoboGintracomCents: 511 },
  { id: 'tulcan', name: 'Tulcán', province: 'carchi', tocoboGintracomCents: 511 },
  { id: 'riobamba', name: 'Riobamba', province: 'chimborazo', tocoboGintracomCents: 511 },
  { id: 'latacunga', name: 'Latacunga', province: 'cotopaxi', tocoboGintracomCents: 511 },
  { id: 'machala', name: 'Machala', province: 'elOro', tocoboGintracomCents: 511 },
  { id: 'esmeraldas', name: 'Esmeraldas', province: 'esmeraldas', tocoboGintracomCents: 511 },
  { id: 'puerto-baquerizo-moreno', name: 'Puerto Baquerizo Moreno', province: 'galapagos', tocoboGintracomCents: null },
  { id: 'guayaquil', name: 'Guayaquil', province: 'guayas', tocoboGintracomCents: 511 },
  { id: 'ibarra', name: 'Ibarra', province: 'imbabura', tocoboGintracomCents: 511 },
  { id: 'loja', name: 'Loja', province: 'loja', tocoboGintracomCents: 511 },
  { id: 'babahoyo', name: 'Babahoyo', province: 'losRios', tocoboGintracomCents: 511 },
  { id: 'portoviejo', name: 'Portoviejo', province: 'manabi', tocoboGintracomCents: 511 },
  { id: 'macas', name: 'Macas', province: 'moronaSantiago', tocoboGintracomCents: 511 },
  { id: 'tena', name: 'Tena', province: 'napo', tocoboGintracomCents: 511 },
  { id: 'francisco-de-orellana', name: 'Francisco de Orellana', province: 'orellana', tocoboGintracomCents: 511 },
  { id: 'puyo', name: 'Puyo', province: 'pastaza', tocoboGintracomCents: 511 },
  { id: 'quito', name: 'Quito', province: 'pichincha', tocoboGintracomCents: 350 },
  { id: 'santa-elena', name: 'Santa Elena', province: 'santaElena', tocoboGintracomCents: 511 },
  { id: 'santo-domingo', name: 'Santo Domingo', province: 'santoDomingo', tocoboGintracomCents: 511 },
  { id: 'nueva-loja', name: 'Nueva Loja', province: 'sucumbios', tocoboGintracomCents: 511 },
  { id: 'ambato', name: 'Ambato', province: 'tungurahua', tocoboGintracomCents: 511 },
  { id: 'zamora', name: 'Zamora', province: 'zamoraChinchipe', tocoboGintracomCents: 511 },
  { id: 'duran', name: 'Durán', province: 'guayas', tocoboGintracomCents: 569 },
  { id: 'milagro', name: 'Milagro', province: 'guayas', tocoboGintracomCents: 511 },
  { id: 'manta', name: 'Manta', province: 'manabi', tocoboGintracomCents: 511 },
  { id: 'quevedo', name: 'Quevedo', province: 'losRios', tocoboGintracomCents: 511 },
  { id: 'salinas', name: 'Salinas', province: 'santaElena', tocoboGintracomCents: 569 },
  { id: 'otavalo', name: 'Otavalo', province: 'imbabura', tocoboGintracomCents: 511 },
  { id: 'santa-cruz', name: 'Santa Cruz', province: 'galapagos', tocoboGintracomCents: null },
  { id: 'san-cristobal', name: 'San Cristóbal', province: 'galapagos', tocoboGintracomCents: null },
  { id: 'samborondon', name: 'Samborondón', province: 'guayas', tocoboGintracomCents: 511 },
  { id: 'sangolqui', name: 'Sangolquí', province: 'pichincha', tocoboGintracomCents: 408 },
] as const satisfies readonly ShippingDestination[]

export type EcuadorDelivery = { province: string; city: string }

export function deliveryCities(province: string): { id: string; name: string }[] {
  if (!Object.hasOwn(cantonsByProvince, province)) return []
  const destinations = shippingDestinations.filter((city) => city.province === province)
  const names = new Set(destinations.map(({ name }) => name.toLocaleLowerCase('es-EC')))
  const additional = cantonsByProvince[province as ProvinceKey]
    .filter(([, name]) => !names.has(name.toLocaleLowerCase('es-EC')))
    .map(([code, name]) => ({ id: code, name }))
  return [...destinations, ...additional]
}
