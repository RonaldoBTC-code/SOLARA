import { getSupabase } from './supabase'

export type StoreProduct = {
  dropi_id: number
  name: string
  spf: number | null
  package_size: string
  description?: string | null
  reference_price_cents: number
  image_urls: string[]
}

export type StoreCombo = {
  slug: string
  name: string
  description: string
  products: readonly StoreProduct[]
  priceCents: number
}

export type ReadyCatalog = { products: StoreProduct[]; combos: StoreCombo[] }
export type CatalogState =
  | { status: 'loading' | 'error' }
  | ({ status: 'ready' } & ReadyCatalog)

type ComboRow = {
  slug: string
  name: string
  description: string
  reference_price_cents: number
  store_combo_items: { product_id: number; position: number }[]
}

export async function loadCatalog(signal: AbortSignal) {
  const supabase = await getSupabase()
  if (!supabase) throw new Error('Catalog connection is unavailable')

  const [productResult, comboResult] = await Promise.all([
    supabase.from('store_products')
      .select('dropi_id,name,spf,package_size,description,reference_price_cents,image_urls')
      .eq('is_listed', true).order('dropi_id').abortSignal(signal)
      .overrideTypes<StoreProduct[], { merge: false }>(),
    supabase.from('store_combos')
      .select('slug,name,description,reference_price_cents,store_combo_items(product_id,position)')
      .eq('is_listed', true).order('sort_order').order('slug').abortSignal(signal)
      .overrideTypes<ComboRow[], { merge: false }>(),
  ])

  if (productResult.error) throw productResult.error
  if (comboResult.error) throw comboResult.error
  const products = productResult.data
  const byId = new Map(products.map((product) => [product.dropi_id, product]))
  const combos = comboResult.data.flatMap(({ slug, name, description, reference_price_cents, store_combo_items }) => {
    const items = [...store_combo_items].sort((a, b) => a.position - b.position)
      .map(({ product_id }) => byId.get(product_id))
      .filter((product): product is StoreProduct => product !== undefined)
    if (items.length < 2 || items.length !== store_combo_items.length) return []
    return [{ slug, name, description, priceCents: reference_price_cents, products: items }]
  })
  return { products, combos }
}
