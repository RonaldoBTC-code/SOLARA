import type { StoreProduct } from './catalog'
import { dropiTestPrices } from './dropi-test-shipping'
import sleevesPhoto from '../assets/products/mangas-78455.png'
import hatPhoto from '../assets/products/sombrero-179293.png'

const sleeves: StoreProduct = {
  dropi_id: 78455,
  name: 'Mangas ligeras con cobertura para manos',
  spf: null,
  package_size: '1 par · Talla única',
  description: 'Mangas de poliéster para cubrir los brazos y el dorso de las manos. Color asignado según disponibilidad.',
  reference_price_cents: dropiTestPrices[78455],
  image_urls: [sleevesPhoto],
}

const hat: StoreProduct = {
  dropi_id: 179293,
  name: 'Sombrero plegable con cubrenuca',
  spf: null,
  package_size: '1 sombrero',
  description: 'Ala ancha, solapa posterior y cordón ajustable. La foto muestra el modelo beige, sujeto a disponibilidad.',
  reference_price_cents: dropiTestPrices[179293],
  image_urls: [hatPhoto],
}

export const testCatalog: StoreProduct[] = [
  {
    dropi_id: 40580,
    name: 'Protector solar Disaar FPS 50',
    spf: 50,
    package_size: '50 g',
    reference_price_cents: dropiTestPrices[40580],
    image_urls: ['/products/disaar-fps-50.jpg'],
  },
  sleeves,
  hat,
]

export type TestCatalogCombo = {
  name: string
  products: readonly StoreProduct[]
  priceCents: number
}

export const testCombo: TestCatalogCombo = {
  name: 'Combo de mangas y sombrero',
  products: [sleeves, hat],
  priceCents: sleeves.reference_price_cents + hat.reference_price_cents,
}
