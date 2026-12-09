import type { SupabaseClient } from '@supabase/supabase-js'

export const supabaseUrl = import.meta.env.MODE === 'shopify' ? undefined : import.meta.env.VITE_SUPABASE_URL
export const supabasePublishableKey = import.meta.env.MODE === 'shopify' ? undefined : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const hasSupabase = Boolean(supabaseUrl && supabasePublishableKey)
let client: Promise<SupabaseClient> | undefined

export function getSupabase() {
  if (!supabaseUrl || !supabasePublishableKey) return null
  return client ??= import('@supabase/supabase-js')
    .then(({ createClient }) => createClient(supabaseUrl, supabasePublishableKey))
}
