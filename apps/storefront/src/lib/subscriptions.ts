import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null

export async function subscribeToUvUpdates(email: string): Promise<'saved' | 'unconfigured'> {
  if (!supabase) return 'unconfigured'

  const { error } = await supabase
    .from('uv_subscriptions')
    .insert({ email: email.trim().toLowerCase(), source: 'storefront' })

  if (error && error.code !== '23505') throw error
  return 'saved'
}
