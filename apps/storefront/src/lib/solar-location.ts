import countryPhotoData from './country-photos.json' with { type: 'json' }

export type LocationPhoto = {
  src: string
  place?: string
  source?: string
  author?: string
  license?: string
  licenseUrl?: string
}

export type SolarLocation = {
  city: string
  country: string
  countryCode?: string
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

type Province = { name: string; capital: SolarLocation }

function capital(city: string, latitude: number, longitude: number, wikidataId: string, elevation?: number, timezone = 'America/Guayaquil'): SolarLocation {
  return { city, country: 'Ecuador', latitude, longitude, wikidataId, elevation, timezone }
}

// Provincial capitals per SELA; approximate city coordinates and elevation from Wikidata.
export const provinces = {
  azuay: { name: 'Azuay', capital: cities.cuenca },
  bolivar: { name: 'Bolívar', capital: capital('Guaranda', -1.61, -79.00, 'Q264464', 2668) },
  canar: { name: 'Cañar', capital: capital('Azogues', -2.73, -78.83, 'Q786758', 2518) },
  carchi: { name: 'Carchi', capital: capital('Tulcán', 0.81, -77.72, 'Q752113', 2980) },
  chimborazo: { name: 'Chimborazo', capital: capital('Riobamba', -1.67, -78.65, 'Q478675', 2750) },
  cotopaxi: { name: 'Cotopaxi', capital: capital('Latacunga', -0.93, -78.62, 'Q379338', 2770) },
  elOro: { name: 'El Oro', capital: capital('Machala', -3.27, -79.97, 'Q215080', 6) },
  esmeraldas: { name: 'Esmeraldas', capital: capital('Esmeraldas', 0.95, -79.67, 'Q149955', 15) },
  galapagos: { name: 'Galápagos', capital: capital('Puerto Baquerizo Moreno', -0.90, -89.61, 'Q694109', 15, 'America/Galapagos') },
  guayas: { name: 'Guayas', capital: cities.guayaquil },
  imbabura: { name: 'Imbabura', capital: capital('Ibarra', 0.36, -78.13, 'Q946384', 2225) },
  loja: { name: 'Loja', capital: capital('Loja', -3.99, -79.21, 'Q944697', 2060) },
  losRios: { name: 'Los Ríos', capital: capital('Babahoyo', -1.82, -79.52, 'Q797568', 8) },
  manabi: { name: 'Manabí', capital: capital('Portoviejo', -1.05, -80.45, 'Q990716', 53) },
  moronaSantiago: { name: 'Morona Santiago', capital: capital('Macas', -2.30, -78.12, 'Q1014554', 1030) },
  napo: { name: 'Napo', capital: capital('Tena', -0.99, -77.82, 'Q994312', 510) },
  orellana: { name: 'Orellana', capital: capital('Francisco de Orellana', -0.46, -76.98, 'Q1014564') },
  pastaza: { name: 'Pastaza', capital: capital('Puyo', -1.49, -78.00, 'Q676931') },
  pichincha: { name: 'Pichincha', capital: cities.quito },
  santaElena: { name: 'Santa Elena', capital: capital('Santa Elena', -2.23, -80.86, 'Q135864', 40) },
  santoDomingo: { name: 'Santo Domingo de los Tsáchilas', capital: capital('Santo Domingo', -0.25, -79.17, 'Q1015654', 550) },
  sucumbios: { name: 'Sucumbíos', capital: capital('Nueva Loja', 0.08, -76.89, 'Q683938', 297) },
  tungurahua: { name: 'Tungurahua', capital: capital('Ambato', -1.24, -78.63, 'Q210161', 2580) },
  zamoraChinchipe: { name: 'Zamora Chinchipe', capital: capital('Zamora', -4.07, -78.96, 'Q2283736', 920) },
} satisfies Record<string, Province>

export type ProvinceKey = keyof typeof provinces

export type WorldCity = SolarLocation & {
  id: number
  region?: string
  isCountry?: boolean
}

type CitySearchResult = {
  id: number
  name: string
  country?: string
  country_code?: string
  feature_code?: string
  admin1?: string
  latitude: number
  longitude: number
  timezone?: string
  elevation?: number
}

export const formatPlace = ({ city, country }: SolarLocation) =>
  country && city.localeCompare(country, 'es', { sensitivity: 'base' }) !== 0 ? `${city}, ${country}` : city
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

export async function searchWorldCities(query: string, signal: AbortSignal): Promise<WorldCity[]> {
  const name = query.trim()
  if (name.length < 2) return []

  const data: { results?: CitySearchResult[] } = await getJson('https://geocoding-api.open-meteo.com/v1/search', {
    name, count: '8', language: 'es', format: 'json',
  }, signal)

  return (data.results ?? []).filter((result) =>
    Number.isInteger(result.id) && result.name?.trim() && Number.isFinite(result.latitude) &&
    Number.isFinite(result.longitude) && Math.abs(result.latitude) <= 90 && Math.abs(result.longitude) <= 180,
  ).map((result) => {
    const known: SolarLocation | undefined = result.country_code === 'EC'
      ? Object.values(provinces).find(({ capital }) => capital.city.toLocaleLowerCase('es') === result.name.toLocaleLowerCase('es'))?.capital
      : undefined

    return {
      id: result.id,
      city: result.name,
      country: result.country ?? '',
      countryCode: result.country_code,
      isCountry: result.feature_code?.startsWith('PCL'),
      region: result.admin1,
      latitude: result.latitude,
      longitude: result.longitude,
      timezone: result.timezone,
      elevation: result.elevation,
      photo: known?.photo,
      wikidataId: known?.wikidataId,
    }
  })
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
  const city = data.city?.trim() || data.locality?.trim() || 'Su ubicación'
  const cityName = city.toLocaleLowerCase('es')
  const known = data.countryCode === 'EC'
    ? Object.values(provinces).find(({ capital }) => capital.city.toLocaleLowerCase('es') === cityName)?.capital
    : undefined
  if (known) return { ...known, countryCode: 'EC', latitude, longitude }

  const cityEntity = data.localityInfo?.administrative?.find((entry) =>
    entry.name?.trim().toLocaleLowerCase('es') === cityName && /^Q\d+$/.test(entry.wikidataId ?? ''),
  )
  return { city, country: data.countryName?.trim() || '', countryCode: data.countryCode, latitude, longitude, wikidataId: cityEntity?.wikidataId }
}

// Representative photos are only used for the matching country and identified in the caption.
const countryPhotos: Record<string, { city: string; photo: LocationPhoto }> = {
  ...countryPhotoData,
  EC: { city: cities.quito.city, photo: cities.quito.photo },
}

const photosById = new Map<string, LocationPhoto>()

export async function resolveLocationPhoto(location: SolarLocation, signal: AbortSignal, lookUpCity: boolean): Promise<LocationPhoto | undefined> {
  const representative = countryPhotos[location.countryCode ?? '']
  const sameCity = representative?.city.localeCompare(location.city, 'es', { sensitivity: 'base' }) === 0
  if (sameCity) return representative?.photo
  let cityId = location.wikidataId
  if (!cityId && lookUpCity && !('isCountry' in location && location.isCountry)) {
    const nearby = await identifyLocation(location.latitude, location.longitude, signal).catch(() => undefined)
    if (nearby?.city.localeCompare(location.city, 'es', { sensitivity: 'base' }) === 0) cityId = nearby.wikidataId
  }

  if (cityId && !signal.aborted) {
    const cached = photosById.get(cityId)
    if (cached) return cached
    const photo = await findLocationPhoto(cityId, signal).catch(() => undefined)
    if (photo) {
      photosById.set(cityId, photo)
      return photo
    }
  }
  if (representative) return { ...representative.photo, place: formatPlace({ ...location, city: representative.city }) }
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
    !/^(CC0|CC BY(-SA)? [2-4]\.\d)$/.test(license) ||
    !isHttpsFrom(src, ['upload.wikimedia.org', 'thumb.wikimedia.org']) ||
    !isHttpsFrom(source, ['commons.wikimedia.org']) ||
    !isHttpsFrom(licenseUrl, ['creativecommons.org'])) return

  return { src, source, author, license, licenseUrl }
}
