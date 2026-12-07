export const courierCities = ['Quito', 'Guayaquil', 'Cuenca', 'Ambato', 'Portoviejo', 'Loja', 'Otra ciudad'] as const
export const courierWeights = [1, 1.5, 2] as const

export type CourierCity = typeof courierCities[number]
export type CourierWeight = typeof courierWeights[number]
export type CourierSort = 'price' | 'delivery'

type CourierOffer = {
  id: string
  name: string
  source: string
  cents?: number
  priceKind: 'estimate' | 'partial' | 'pending'
  priceLabel?: string
  delivery: string
  latestDays?: number
  detail: string
}

const standardDelivery = {
  Quito: [7, 12, 650],
  Guayaquil: [6, 11, 650],
  Cuenca: [8, 13, 750],
  Ambato: [8, 13, 800],
  Portoviejo: [8, 13, 800],
  Loja: [9, 14, 850],
} as const

const xpressCalculatorCents = { 1: 999, 1.5: 1298, 2: 1598 } as const

export function listCourierOffers(city: CourierCity, weight: CourierWeight, sort: CourierSort): CourierOffer[] {
  const isQuito = city === 'Quito'
  const localDelivery = city === 'Otra ciudad' ? undefined : standardDelivery[city]
  const offers: CourierOffer[] = [
    {
      id: 'comex',
      name: 'Comex Box',
      source: 'https://app.comexbox.com/terminos',
      cents: Math.round(950 * weight),
      priceKind: isQuito ? 'estimate' : 'partial',
      priceLabel: isQuito ? 'Referencia con entrega en Quito' : 'Base · falta recargo provincial',
      delivery: isQuito ? 'Alrededor de 7 días' : 'Plazo a destino por confirmar',
      latestDays: isQuito ? 7 : undefined,
      detail: isQuito
        ? 'El courier publica impuestos incluidos y un mínimo de 1 lb por consolidado.'
        : 'Base con impuestos según el courier. Confirma recargo y plazo de entrega en tu provincia.',
    },
    {
      id: 'xpress',
      name: 'XPRESS Logistics',
      source: 'https://xpress.ec/courier.html',
      cents: xpressCalculatorCents[weight],
      priceKind: 'partial',
      priceLabel: 'Referencia del cotizador con domicilio',
      delivery: 'Por confirmar',
      detail: 'Verifica el arancel, la cobertura y los recargos del destino antes de enviar a Miami.',
    },
    {
      id: 'micompra',
      name: 'Mi Compra USA',
      source: 'https://www.micomprausa.com/tarifas',
      cents: localDelivery?.[2],
      priceKind: localDelivery ? 'partial' : 'pending',
      priceLabel: localDelivery ? 'Solo entrega local desde' : undefined,
      delivery: localDelivery ? `${localDelivery[0]}–${localDelivery[1]} días · estándar` : 'Por confirmar',
      latestDays: localDelivery?.[1],
      detail: 'Hay que cotizar el flete internacional y confirmar el total con el peso facturable.',
    },
    {
      id: 'logisticbox',
      name: 'LogisticBox',
      source: 'https://logistic-box.com/servicios.html',
      cents: Math.round(499 * weight) + 2000,
      priceKind: 'partial',
      priceLabel: 'Desde · flete base y arancel publicados',
      delivery: '7–14 días hábiles a Ecuador',
      detail: 'Confirma el mínimo facturable, la entrega al destino y los cargos del servicio.',
    },
  ]

  return offers.sort((a, b) => {
    const value = (offer: CourierOffer) => sort === 'price'
      ? (offer.priceKind === 'estimate' ? offer.cents : undefined)
      : offer.latestDays
    const first = value(a) ?? Number.MAX_SAFE_INTEGER
    const second = value(b) ?? Number.MAX_SAFE_INTEGER
    return first - second
  })
}
