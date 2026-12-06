import { useEffect, useState } from 'react'

export const quito = 'Quito, Ecuador'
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
  place: string
  value: number | null
  phase: 'loading' | 'current' | 'maximum' | 'offline'
  hours: Hour[]
  currentHour?: string
}

const initialReading: UvReading = { place: quito, value: null, phase: 'loading', hours: [] }

async function fetchUv(latitude: number, longitude: number, timezone: string, place: string, signal: AbortSignal): Promise<UvReading> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'uv_index',
    hourly: 'uv_index',
    daily: 'uv_index_max',
    forecast_days: '1',
    timezone,
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  })
  if (!response.ok) throw new Error('UV unavailable')
  const data: {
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
    place,
    value: Math.max(0, Math.round(value)),
    phase: current == null ? 'maximum' : 'current',
    currentHour: data.current?.time?.slice(0, 13),
    hours,
  }
}

export function useUvReading() {
  const [reading, setReading] = useState(initialReading)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const show = (result: UvReading) => {
      if (!signal.aborted) setReading(result)
    }
    const loadQuito = () => {
      if (signal.aborted) return
      void fetchUv(-0.22, -78.51, 'America/Guayaquil', quito, signal)
        .then(show, () => show({ ...initialReading, phase: 'offline' }))
    }

    if (!navigator.geolocation) loadQuito()
    else navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (!signal.aborted) {
        void fetchUv(coords.latitude, coords.longitude, 'auto', 'Tu ubicación', signal).then(show, loadQuito)
      }
    }, loadQuito, { timeout: 5000, maximumAge: 900000 })

    return () => controller.abort()
  }, [refresh])

  return {
    reading,
    reload() {
      setReading(initialReading)
      setRefresh((current) => current + 1)
    },
  }
}
