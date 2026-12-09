import { useEffect, useState } from 'react'
import { cities, provinces, resolveLocationPhoto, identifyLocation, type ProvinceKey, type SolarLocation, type WorldCity } from './solar-location'
export const uvBands = [
  { range: '0–2', name: 'Bajo', color: 'var(--uv-1)' },
  { range: '3–5', name: 'Moderado', color: 'var(--uv-2)' },
  { range: '6–7', name: 'Alto', color: 'var(--uv-3)' },
  { range: '8–10', name: 'Muy alto', color: 'var(--uv-4)' },
  { range: '11+', name: 'Extremo', color: 'var(--uv-5)' },
] as const

export function uvBandIndex(value: number) {
  return value <= 2 ? 0 : value <= 5 ? 1 : value <= 7 ? 2 : value <= 10 ? 3 : 4
}

const protection = [
  { id: 151830, reason: 'Sombra portátil' },
  { id: 78455, reason: 'Cubrir brazos y manos' },
  { id: 179293, reason: 'Cubrir el rostro y la nuca' },
  { id: 151535, reason: 'Gafas · verifica el filtro UV' },
  { id: 40580, reason: 'Protector solar' },
] as const

export function uvGuidance(value: number) {
  if (value <= 2) return {
    text: 'Riesgo bajo. Si sale con sol directo, use gafas de sol con protección UV.',
    products: protection.filter(({ id }) => id === 151535),
  }
  return {
    text: value <= 7
      ? 'Busque sombra al mediodía. Cubra brazos y nuca, y use gafas con protección UV y protector solar.'
      : 'Evite el sol directo al mediodía. Busque sombra y combine ropa que cubra la piel, sombrero de ala ancha, gafas con protección UV y protector solar.',
    products: protection,
  }
}

type Hour = { time: string; value: number }
type UvReading = {
  location: SolarLocation
  source: 'reference' | 'province' | 'city' | 'device'
  value: number | null
  phase: 'loading' | 'current' | 'maximum' | 'offline'
  hours: Hour[]
  currentHour?: string
}

const initialReading: UvReading = { location: cities.quito, source: 'reference', value: null, phase: 'loading', hours: [] }

type UvPoint = { time: string; uvi: number }

function readPoint(point: UvPoint | undefined) {
  if (!point || typeof point.time !== 'string' || !Number.isFinite(point.uvi)) return
  const instant = new Date(point.time)
  if (!Number.isFinite(instant.getTime())) return
  return { instant, value: Math.max(0, point.uvi) }
}

async function fetchUv(location: SolarLocation, signal: AbortSignal): Promise<Pick<UvReading, 'value' | 'phase' | 'hours' | 'currentHour'>> {
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
  })
  const response = await fetch(`https://currentuvindex.com/api/v1/uvi?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) throw new Error('UV unavailable')
  const data: {
    ok?: boolean
    now?: UvPoint
    history?: UvPoint[]
    forecast?: UvPoint[]
  } = await response.json()
  if (!data.ok) throw new Error('UV unavailable')
  const clock = new Intl.DateTimeFormat('sv-SE', {
    timeZone: location.timezone,
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  })
  const current = readPoint(data.now)
  const day = clock.format(new Date()).slice(0, 10)
  const timeline = [...(data.history ?? []), ...(data.now ? [data.now] : []), ...(data.forecast ?? [])]
  const dayHours = new Map<string, Hour>()
  for (const entry of timeline) {
    const point = readPoint(entry)
    if (!point) continue
    const time = clock.format(point.instant).replace(' ', 'T')
    if (!time.startsWith(day)) continue
    const hour = Number(time.slice(11, 13))
    if ((hour >= 6 && hour <= 18) || point.value > 0) dayHours.set(time, { time, value: point.value })
  }
  const hours = [...dayHours.values()].sort((a, b) => a.time.localeCompare(b.time))
  const currentTime = current ? clock.format(current.instant).replace(' ', 'T') : undefined
  const hasRecentReading = current && Math.abs(Date.now() - current.instant.getTime()) <= 3 * 60 * 60 * 1000
  const value = hasRecentReading ? current.value : Math.max(-1, ...hours.map((hour) => hour.value))
  if (value < 0) throw new Error('UV unavailable')
  return {
    value: Math.max(0, Math.round(value)),
    phase: hasRecentReading ? 'current' : 'maximum',
    currentHour: hasRecentReading ? currentTime : undefined,
    hours,
  }
}

export type ProvinceSelection = 'device' | ProvinceKey
export type LocationSelection = ProvinceSelection | WorldCity

export function useUvReading(enabled = true) {
  const [reading, setReading] = useState(initialReading)
  const [selection, setSelection] = useState<LocationSelection>('device')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    const load = async (location: SolarLocation, source: UvReading['source']) => {
      if (signal.aborted) return
      setReading({ ...initialReading, location, source })
      if (!location.photo) {
        void resolveLocationPhoto(location, signal, source === 'city').then((photo) => {
          if (photo && !signal.aborted) setReading((current) => ({ ...current, location: { ...current.location, photo } }))
        }).catch(() => undefined)
      }
      try {
        const forecast = await fetchUv(location, signal)
        if (!signal.aborted) setReading((current) => ({ ...current, ...forecast }))
      } catch {
        if (!signal.aborted) setReading((current) => ({ ...current, phase: 'offline' }))
      }
    }

    const loadQuito = () => { void load(cities.quito, 'reference') }
    if (typeof selection !== 'string') void load(selection, 'city')
    else if (selection !== 'device') void load(provinces[selection].capital, 'province')
    else if (!navigator.geolocation) loadQuito()
    else navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (signal.aborted) return
      // A city forecast does not need a visitor's street-level coordinates.
      const latitude = Number(coords.latitude.toFixed(2))
      const longitude = Number(coords.longitude.toFixed(2))
      void identifyLocation(latitude, longitude, signal)
        .catch((): SolarLocation => ({ city: 'Su ubicación', country: '', latitude, longitude }))
        .then((location) => load({
          ...location,
          elevation: typeof coords.altitude === 'number' && Number.isFinite(coords.altitude)
            ? Math.round(coords.altitude)
            : location.elevation,
        }, 'device'))
    }, loadQuito, { timeout: 5000, maximumAge: 900000 })

    return () => controller.abort()
  }, [enabled, selection, refresh])

  return {
    reading,
    selection,
    changeLocation(next: LocationSelection) {
      setSelection(next)
      setRefresh((current) => current + 1)
    },
    reload() {
      setRefresh((current) => current + 1)
    },
  }
}
