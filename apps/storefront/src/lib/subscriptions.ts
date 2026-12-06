import { supabase } from './supabase'

export async function subscribeToUvUpdates(email: string): Promise<'saved' | 'unconfigured'> {
  if (!supabase) return 'unconfigured'

  const { error } = await supabase
    .from('uv_subscriptions')
    .insert({ email: email.trim().toLowerCase(), source: 'storefront' })

  if (error && error.code !== '23505') throw error
  return 'saved'
}
