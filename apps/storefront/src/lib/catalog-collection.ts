import type { StoreProduct } from './catalog'
import { referencePrices } from './catalog-prices'
import sleevesPhoto from '../assets/products/mangas-78455.webp'
import hatPhoto from '../assets/products/sombrero-179293.webp'
import bottlePhoto from '../assets/products/botella-144782.webp'
import sunglassesPhoto from '../assets/products/gafas-151535.webp'
import umbrellaPhoto from '../assets/products/sombrilla-151830.webp'

const sleeves: StoreProduct = {
  dropi_id: 78455,
  name: 'Mangas ligeras con cobertura para manos',
  spf: null,
  package_size: '1 par · Talla única',
  description: 'Mangas de poliéster para cubrir los brazos y el dorso de las manos. Color asignado según disponibilidad.',
  reference_price_cents: referencePrices[78455],
  image_urls: [sleevesPhoto],
}

const hat: StoreProduct = {
  dropi_id: 179293,
  name: 'Sombrero plegable con cubrenuca',
  spf: null,
  package_size: '1 sombrero',
  description: 'Ala ancha, solapa posterior y cordón ajustable. La foto muestra el modelo beige, sujeto a disponibilidad.',
  reference_price_cents: referencePrices[179293],
  image_urls: [hatPhoto],
}

const bottle: StoreProduct = {
  dropi_id: 144782,
  name: 'Botella plegable de silicona',
  spf: null,
  package_size: '1 botella',
  reference_price_cents: referencePrices[144782],
  image_urls: [bottlePhoto],
}

const sunglasses: StoreProduct = {
  dropi_id: 151535,
  name: 'Gafas de sol ovaladas retro',
  spf: null,
  package_size: '1 par de gafas',
  reference_price_cents: referencePrices[151535],
  image_urls: [sunglassesPhoto],
}

const umbrella: StoreProduct = {
  dropi_id: 151830,
  name: 'Sombrilla de 55 cm',
  spf: null,
  package_size: '1 sombrilla',
  reference_price_cents: referencePrices[151830],
  image_urls: [umbrellaPhoto],
}

export const accessoryProducts = [sleeves, hat, bottle, sunglasses, umbrella]

export const testCatalog: StoreProduct[] = [
  {
    dropi_id: 40580,
    name: 'Protector solar Disaar FPS 50',
    spf: 50,
    package_size: '50 g',
    reference_price_cents: referencePrices[40580],
    image_urls: ['/products/disaar-fps-50.jpg'],
  },
  ...accessoryProducts,
]

export type StoreCombo = {
  name: string
  description: string
  products: readonly StoreProduct[]
  priceCents: number
}

export const storeCombos: StoreCombo[] = [
  {
    name: 'Combo de mangas y sombrero',
    description: 'Un par de mangas y un sombrero con cubrenuca.',
    products: [sleeves, hat],
    priceCents: sleeves.reference_price_cents + hat.reference_price_cents,
  },
  {
    name: 'Combo de botella plegable y mangas',
    description: 'Una botella plegable de silicona y un par de mangas. Colores sujetos a disponibilidad.',
    products: [bottle, sleeves],
    priceCents: bottle.reference_price_cents + sleeves.reference_price_cents,
  },
  {
    name: 'Combo de gafas retro y sombrilla',
    description: 'Un par de gafas ovaladas y una sombrilla de 55 cm. Las fotos muestran colores de referencia.',
    products: [sunglasses, umbrella],
    priceCents: sunglasses.reference_price_cents + umbrella.reference_price_cents,
  },
]
