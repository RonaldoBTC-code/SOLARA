import { supabasePublishableKey, supabaseUrl } from './supabase'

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

async function readListedRows<Row>(table: 'store_products' | 'store_combos', select: string, order: string, signal: AbortSignal): Promise<Row[]> {
  if (!supabaseUrl || !supabasePublishableKey) throw new Error('Catalog connection is unavailable')
  const url = new URL(`/rest/v1/${table}`, supabaseUrl)
  url.search = new URLSearchParams({ select, order, is_listed: 'eq.true' }).toString()
  const response = await fetch(url, { headers: { apikey: supabasePublishableKey }, signal })
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
  return response.json()
}

export async function loadCatalog(signal: AbortSignal) {
  const [products, comboRows] = await Promise.all([
    readListedRows<StoreProduct>('store_products',
      'dropi_id,name,spf,package_size,description,reference_price_cents,image_urls', 'dropi_id', signal),
    readListedRows<ComboRow>('store_combos',
      'slug,name,description,reference_price_cents,store_combo_items(product_id,position)', 'sort_order,slug', signal),
  ])
  const byId = new Map(products.map((product) => [product.dropi_id, product]))
  const combos = comboRows.flatMap(({ slug, name, description, reference_price_cents, store_combo_items }) => {
    const items = [...store_combo_items].sort((a, b) => a.position - b.position)
      .map(({ product_id }) => byId.get(product_id))
      .filter((product): product is StoreProduct => product !== undefined)
    if (items.length < 2 || items.length !== store_combo_items.length) return []
    return [{ slug, name, description, priceCents: reference_price_cents, products: items }]
  })
  return { products, combos }
}
