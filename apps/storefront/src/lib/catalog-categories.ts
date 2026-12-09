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

export function productCategory(product: Pick<StoreProduct, 'name' | 'package_size' | 'spf'>): CatalogCategory {
  const name = product.name.trimStart().toLocaleLowerCase('es')
  // Supplier bundles can be listed as ordinary products with a single SKU.
  if (/^(?:combo|d[uú]o)\b/u.test(name)) return 'Combos'
  const listedCategory = catalogCategories.find((category) => category === product.package_size)
  if (listedCategory) return listedCategory

  if (product.spf !== null || /protector solar|bloqueador solar/.test(name)) return 'Protección solar'
  if (/gafas|lentes de sol/.test(name)) return 'Gafas'
  if (/botella|termo|tomatodo/.test(name)) return 'Hidratación'
  if (/sombrer|sombrill|paraguas|visera|gorra|mangas/.test(name)) return 'Sombra y accesorios'
  return 'Cuidado de la piel'
}
