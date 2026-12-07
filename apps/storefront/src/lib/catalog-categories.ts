import type { StoreProduct } from './catalog'

export const catalogCategories = [
  'Protección solar',
  'Gafas',
  'Sombra y accesorios',
  'Hidratación',
  'Cuidado de la piel',
  'Combos',
] as const

export type CatalogCategory = typeof catalogCategories[number]

const individualCategories = catalogCategories.filter((category) => category !== 'Combos')

export function productCategory(product: Pick<StoreProduct, 'name' | 'package_size' | 'spf'>): CatalogCategory {
  const listedCategory = individualCategories.find((category) => category === product.package_size)
  if (listedCategory) return listedCategory

  const name = product.name.toLocaleLowerCase('es')
  if (product.spf !== null || /protector solar|bloqueador solar/.test(name)) return 'Protección solar'
  if (/gafas|lentes de sol/.test(name)) return 'Gafas'
  if (/botella|termo|tomatodo/.test(name)) return 'Hidratación'
  if (/sombrer|sombrill|paraguas|visera|gorra|mangas/.test(name)) return 'Sombra y accesorios'
  return 'Cuidado de la piel'
}
