import { supabasePublishableKey, supabaseUrl } from './supabase'
import { shopifyCatalogUrl, shopifyCountry } from './storefront-assets'
import { cjTestCatalog } from './cj-test-catalog'
import { isCjShopifyCountry } from './shopify-checkout'
import { applyShopifyPrices } from './shopify-catalog'

export type StoreProduct = {
  dropi_id: number
  name: string
  spf: number | null
  package_size: string
  description?: string | null
  reference_price_cents: number
  image_urls: string[]
  demo_commission_cents?: number
}

export type StoreCombo = {
  slug: string
  name: string
  description: string
  products: readonly StoreProduct[]
  priceCents: number
  demoCommissionCents?: number
}

export type StoreOffer = {
  slug: string
  product_id: number | null
  combo_slug: string | null
  provider: 'dropi' | 'jetby' | 'rocket'
  supplier_sku: string
  channel: 'storefront' | 'affiliate'
  warehouse_label: string | null
  listing_name: string | null
}

export type ReadyCatalog = { products: StoreProduct[]; combos: StoreCombo[]; offers?: StoreOffer[] }
export type CatalogState =
  | { status: 'loading' | 'error' }
  | ({ status: 'ready' } & ReadyCatalog)

type ComboRow = {
  slug: string
  name: string
  description: string
  reference_price_cents: number
  demo_commission_cents: number
  store_combo_items: { product_id: number; position: number }[]
}

async function readRows<Row>(table: string, params: Record<string, string>, signal: AbortSignal): Promise<Row[]> {
  if (!supabaseUrl || !supabasePublishableKey) throw new Error('Catalog connection is unavailable')
  const url = new URL(`/rest/v1/${table}`, supabaseUrl)
  url.search = new URLSearchParams(params).toString()
  const response = await fetch(url, { headers: { apikey: supabasePublishableKey }, signal })
  if (!response.ok) throw new Error(`Catalog request failed (${response.status})`)
  return response.json()
}

function readListedRows<Row>(table: string, select: string, order: string, signal: AbortSignal) {
  return readRows<Row>(table, { select, order, is_listed: 'eq.true' }, signal)
}

export async function isActiveDemoPromoter(code: string, signal: AbortSignal) {
  const rows = await readRows<{ code: string }>('store_demo_promoters', {
    select: 'code', code: `eq.${code}`, is_active: 'eq.true',
  }, signal)
  return rows.some((row) => row.code === code)
}

async function loadShopifyCatalog(url: string, signal: AbortSignal): Promise<ReadyCatalog> {
  const prices: Record<string, number | null> = JSON.parse(document.getElementById('solara-shopify-prices')?.textContent || '{}')
  if (isCjShopifyCountry(shopifyCountry)) {
    const [visor, cap] = cjTestCatalog.products
    return applyShopifyPrices({
      products: [
        { ...visor, name: 'Sombrero plegable de ala ancha', description: 'Ala envolvente y diseño plegable para llevar al aire libre.' },
        { ...cap, name: 'Gorra ligera de verano', description: 'Visera frontal y panel de malla para actividades al aire libre.' },
      ],
      combos: [],
    }, prices)
  }

  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Shopify catalog request failed (${response.status})`)
  const catalog: ReadyCatalog = await response.json()
  return applyShopifyPrices(catalog, prices)
}

export async function loadCatalog(signal: AbortSignal) {
  if (shopifyCatalogUrl) return loadShopifyCatalog(shopifyCatalogUrl, signal)
  const [products, comboRows, offers] = await Promise.all([
    readListedRows<StoreProduct>('store_products',
      'dropi_id,name,spf,package_size,description,reference_price_cents,image_urls,demo_commission_cents', 'dropi_id', signal),
    readListedRows<ComboRow>('store_combos',
      'slug,name,description,reference_price_cents,demo_commission_cents,store_combo_items(product_id,position)', 'sort_order,slug', signal),
    readListedRows<StoreOffer>('store_offers',
      'slug,product_id,combo_slug,provider,supplier_sku,channel,warehouse_label,listing_name', 'slug', signal),
  ])
  const byId = new Map(products.map((product) => [product.dropi_id, product]))
  const combos = comboRows.flatMap(({ slug, name, description, reference_price_cents, demo_commission_cents, store_combo_items }) => {
    const items = [...store_combo_items].sort((a, b) => a.position - b.position)
      .map(({ product_id }) => byId.get(product_id))
      .filter((product): product is StoreProduct => product !== undefined)
    if (items.length < 2 || items.length !== store_combo_items.length) return []
    return [{ slug, name, description, priceCents: reference_price_cents, demoCommissionCents: demo_commission_cents, products: items }]
  })
  return { products, combos, offers }
}
