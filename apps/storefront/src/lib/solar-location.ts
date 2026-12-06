export type LocationPhoto = {
  src: string
  source?: string
  author?: string
  license?: string
  licenseUrl?: string
}

export type SolarLocation = {
  city: string
  country: string
  latitude: number
  longitude: number
  timezone?: string
  elevation?: number
  wikidataId?: string
  photo?: LocationPhoto
}

export const cities = {
  quito: {
    city: 'Quito',
    country: 'Ecuador',
    latitude: -0.22,
    longitude: -78.51,
    timezone: 'America/Guayaquil',
    elevation: 2811,
    photo: { src: '/reference/quito-sun.jpg' },
  },
  guayaquil: {
    city: 'Guayaquil',
    country: 'Ecuador',
    latitude: -2.19,
    longitude: -79.89,
    timezone: 'America/Guayaquil',
    elevation: 10,
    wikidataId: 'Q43509',
    photo: {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d8/Gye13.jpg/960px-Gye13.jpg',
      source: 'https://commons.wikimedia.org/wiki/File:Gye13.jpg',
      author: 'Yyntl',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
  },
  cuenca: {
    city: 'Cuenca',
    country: 'Ecuador',
    latitude: -2.90,
    longitude: -79.00,
    timezone: 'America/Guayaquil',
    elevation: 2538,
    wikidataId: 'Q54886',
    photo: {
      src: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8c/Ama_la_Vida_-_Flickr_-_AR_PN_ANDES15_CUENCA_TV_022_%2814584742390%29.jpg/960px-Ama_la_Vida_-_Flickr_-_AR_PN_ANDES15_CUENCA_TV_022_%2814584742390%29.jpg',
      source: 'https://commons.wikimedia.org/wiki/File:Ama_la_Vida_-_Flickr_-_AR_PN_ANDES15_CUENCA_TV_022_(14584742390).jpg',
      author: 'amalavida.tv',
      license: 'CC BY-SA 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
    },
  },
} satisfies Record<string, SolarLocation>

export type CityKey = keyof typeof cities

export const formatPlace = ({ city, country }: SolarLocation) => country ? `${city}, ${country}` : city
const coordinateFormat = new Intl.NumberFormat('es-EC', { maximumFractionDigits: 1 })

export function formatLatitude(latitude: number) {
  if (Math.abs(latitude) < 0.05) return '0°'
  return `${coordinateFormat.format(Math.abs(latitude))}° ${latitude < 0 ? 'S' : 'N'}`
}

async function getJson(url: string, params: Record<string, string>, signal: AbortSignal) {
  const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(4500)]),
  })
  if (!response.ok) throw new Error('Location data unavailable')
  return response.json()
}

export async function identifyLocation(latitude: number, longitude: number, signal: AbortSignal): Promise<SolarLocation> {
  const data: {
    city?: string
    locality?: string
    countryName?: string
    countryCode?: string
    localityInfo?: { administrative?: { name?: string; wikidataId?: string }[] }
  } = await getJson('https://api.bigdatacloud.net/data/reverse-geocode-client', {
    latitude: String(latitude),
    longitude: String(longitude),
    localityLanguage: 'es',
  }, signal)
  const city = data.city?.trim() || data.locality?.trim() || 'Tu ubicación'
  const cityName = city.toLocaleLowerCase('es')
  const known = data.countryCode === 'EC'
    ? Object.values(cities).find((entry) => entry.city.toLocaleLowerCase('es') === cityName)
    : undefined
  if (known) return { ...known, latitude, longitude }

  const cityEntity = data.localityInfo?.administrative?.find((entry) =>
    entry.name?.trim().toLocaleLowerCase('es') === cityName && /^Q\d+$/.test(entry.wikidataId ?? ''),
  )
  return { city, country: data.countryName?.trim() || '', latitude, longitude, wikidataId: cityEntity?.wikidataId }
}

function isHttpsFrom(value: string | undefined, hosts: string[]) {
  if (!value) return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && hosts.includes(url.hostname)
  } catch {
    return false
  }
}

export async function findLocationPhoto(wikidataId: string, signal: AbortSignal): Promise<LocationPhoto | undefined> {
  const entity: { claims?: { P18?: { mainsnak?: { datavalue?: { value?: string } } }[] } } =
    await getJson('https://www.wikidata.org/w/api.php', {
      action: 'wbgetclaims', property: 'P18', entity: wikidataId, format: 'json', origin: '*',
    }, signal)
  const filename = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value
  if (typeof filename !== 'string' || !/\.(jpe?g|png|webp)$/i.test(filename)) return

  const commons: {
    query?: { pages?: { imageinfo?: {
      thumburl?: string
      descriptionurl?: string
      extmetadata?: Record<string, { value?: string }>
    }[] }[] }
  } = await getJson('https://commons.wikimedia.org/w/api.php', {
    action: 'query',
    titles: `File:${filename}`,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '960',
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl',
    format: 'json',
    formatversion: '2',
    origin: '*',
  }, signal)
  const info = commons.query?.pages?.[0]?.imageinfo?.[0]
  const src = info?.thumburl
  const source = info?.descriptionurl
  const license = info?.extmetadata?.LicenseShortName?.value
  const licenseUrl = info?.extmetadata?.LicenseUrl?.value
  const artist = info?.extmetadata?.Artist?.value ?? ''
  const author = new DOMParser().parseFromString(artist.replace(/<[^>]*>/g, ''), 'text/html').body.textContent?.trim()
  if (!src || !source || !author || !license || !licenseUrl ||
    !/^CC (BY(-SA)? [2-4]\.\d|0)$/.test(license) ||
    !isHttpsFrom(src, ['upload.wikimedia.org', 'thumb.wikimedia.org']) ||
    !isHttpsFrom(source, ['commons.wikimedia.org']) ||
    !isHttpsFrom(licenseUrl, ['creativecommons.org'])) return

  return { src, source, author, license, licenseUrl }
}
