import { supabase } from './supabase'

export type StoreProduct = {
  dropi_id: number
  name: string
  spf: number | null
  package_size: string
  description?: string
  reference_price_cents: number
  image_urls: string[]
}

export async function loadCatalog(signal: AbortSignal) {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('store_products')
    .select('dropi_id,name,spf,package_size,reference_price_cents,image_urls')
    .eq('is_listed', true)
    .order('dropi_id')
    .abortSignal(signal)
    .overrideTypes<StoreProduct[], { merge: false }>()

  if (error) throw error
  return data
}
