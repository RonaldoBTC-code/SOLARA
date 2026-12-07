export const referralProviders = {
  tiendamia: 'Tiendamia',
  aliexpress: 'AliExpress',
  'amazon-us': 'Amazon',
  shein: 'SHEIN',
  temu: 'Temu',
} as const

export type ReferralOffer = {
  slug: string
  title: string
  provider: keyof typeof referralProviders
  market_label: string
  referral_url: string
}

export function getReferralLink(provider: string, value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    switch (provider) {
      case 'tiendamia':
        return ['tiendamia.com.ec', 'www.tiendamia.com.ec'].includes(url.hostname) ? url.href : null
      case 'aliexpress':
        return url.hostname === 's.click.aliexpress.com' ? url.href : null
      case 'amazon-us':
        return url.hostname === 'amzn.to' || (url.hostname === 'www.amazon.com' && url.searchParams.get('tag'))
          ? url.href : null
      case 'shein':
        return ['onelink.shein.com', 'shein.com', 'www.shein.com', 'm.shein.com', 'us.shein.com', 'es.shein.com'].includes(url.hostname) ? url.href : null
      case 'temu':
        return ['temu.to', 'temu.com', 'www.temu.com', 'share.temu.com'].includes(url.hostname) ? url.href : null
      default:
        return null
    }
  } catch {
    return null
  }
}
