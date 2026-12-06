import { useEffect, useState } from 'react'
import { cities, findLocationPhoto, identifyLocation, type CityKey, type SolarLocation } from './solar-location'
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

export function uvAdvice(value: number) {
  if (value <= 2) return 'Riesgo bajo. Usa gafas de sol en días despejados.'
  if (value <= 7) return 'Busca sombra al mediodía. Usa ropa protectora, sombrero, gafas y protector solar.'
  return 'Evita la exposición directa al mediodía. Busca sombra y usa ropa protectora, sombrero, gafas y protector solar.'
}

type Hour = { time: string; value: number }
type UvReading = {
  location: SolarLocation
  source: 'reference' | 'selected' | 'device'
  value: number | null
  elevation?: number
  phase: 'loading' | 'current' | 'maximum' | 'offline'
  hours: Hour[]
  currentHour?: string
}

const initialReading: UvReading = { location: cities.quito, source: 'reference', value: null, phase: 'loading', hours: [] }

async function fetchUv(latitude: number, longitude: number, signal: AbortSignal): Promise<Pick<UvReading, 'value' | 'elevation' | 'phase' | 'hours' | 'currentHour'>> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'uv_index',
    hourly: 'uv_index',
    daily: 'uv_index_max',
    forecast_days: '1',
    timezone: 'auto',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) throw new Error('UV unavailable')
  const data: {
    elevation?: number
    current?: { time?: string; uv_index?: number | null }
    daily?: { uv_index_max?: (number | null)[] }
    hourly?: { time?: string[]; uv_index?: (number | null)[] }
  } = await response.json()
  const current = data.current?.uv_index
  const value = current ?? data.daily?.uv_index_max?.[0]
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('UV unavailable')

  const hours = (data.hourly?.time ?? []).flatMap((time, index) => {
    const hour = Number(time.slice(11, 13))
    const forecast = data.hourly?.uv_index?.[index]
    if (hour < 6 || hour > 18 || typeof forecast !== 'number' || !Number.isFinite(forecast)) return []
    return [{ time, value: Math.max(0, forecast) }]
  })
  return {
    value: Math.max(0, Math.round(value)),
    elevation: typeof data.elevation === 'number' && Number.isFinite(data.elevation) ? Math.round(data.elevation) : undefined,
    phase: current == null ? 'maximum' : 'current',
    currentHour: data.current?.time?.slice(0, 13),
    hours,
  }
}

export type LocationSelection = 'device' | CityKey

export function useUvReading() {
  const [reading, setReading] = useState(initialReading)
  const [selection, setSelection] = useState<LocationSelection>('device')
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const load = async (location: SolarLocation, source: UvReading['source']) => {
      if (signal.aborted) return
      setReading({ ...initialReading, location, source })
      const { latitude, longitude, wikidataId } = location
      if (!location.photo && wikidataId) {
        void findLocationPhoto(wikidataId, signal).then((photo) => {
          if (photo && !signal.aborted) setReading((current) => ({ ...current, location: { ...current.location, photo } }))
        }).catch(() => undefined)
      }
      try {
        const forecast = await fetchUv(latitude, longitude, signal)
        if (!signal.aborted) setReading((current) => ({ ...current, ...forecast }))
      } catch {
        if (!signal.aborted) setReading((current) => ({ ...current, phase: 'offline' }))
      }
    }

    const loadQuito = () => { void load(cities.quito, 'reference') }
    if (selection !== 'device') void load(cities[selection], 'selected')
    else if (!navigator.geolocation) loadQuito()
    else navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (signal.aborted) return
      // A city forecast does not need a visitor's street-level coordinates.
      const latitude = Number(coords.latitude.toFixed(2))
      const longitude = Number(coords.longitude.toFixed(2))
      void identifyLocation(latitude, longitude, signal)
        .catch((): SolarLocation => ({ city: 'Tu ubicación', country: '', latitude, longitude }))
        .then((location) => load(location, 'device'))
    }, loadQuito, { timeout: 5000, maximumAge: 900000 })

    return () => controller.abort()
  }, [selection, refresh])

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
