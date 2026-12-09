import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { searchWorldCities, type WorldCity } from './lib/solar-location'

export function WorldCitySearch({ onSelect }: { onSelect: (city: WorldCity) => void }) {
  const fieldId = useId()
  const request = useRef<AbortController | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<WorldCity[]>([])
  const [message, setMessage] = useState('')

  useEffect(() => () => request.current?.abort(), [])

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = query.trim()
    if (name.length < 2) {
      setMessage('Escriba al menos dos caracteres.')
      return
    }

    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    setResults([])
    setMessage('Buscando ciudades…')
    try {
      const cities = await searchWorldCities(name, controller.signal)
      if (controller.signal.aborted) return
      setResults(cities)
      setMessage(cities.length ? 'Elija una ciudad.' : 'Sin resultados. Pruebe con el nombre de la ciudad y el país.')
    } catch {
      if (!controller.signal.aborted) setMessage('No pudimos buscar ciudades. Inténtelo de nuevo.')
    }
  }

  return <div className="world-city-search">
    <form onSubmit={search} role="search" aria-label="Buscar una ciudad para consultar el UV">
      <label htmlFor={fieldId}>Buscar una ciudad del mundo</label>
      <input id={fieldId} type="search" autoComplete="off" maxLength={100} value={query}
        placeholder="Ciudad o ciudad, país" onChange={(event) => {
          request.current?.abort()
          setQuery(event.target.value)
          setResults([])
          setMessage('')
        }} />
      <button type="submit" className="button button-outline">Buscar</button>
    </form>
    {message && <span role="status">{message}</span>}
    {results.length > 0 && <ul aria-label="Ciudades encontradas">
      {results.map((city) => <li key={city.id}>
        <button type="button" className="button button-outline button-small" onClick={() => {
          onSelect(city)
          setResults([])
          setMessage('')
        }}>
          {Array.from(new Set([city.city, city.region, city.country].filter(Boolean))).join(', ')}
        </button>
      </li>)}
    </ul>}
    {results.length > 0 && <span className="location-credit">
      Localidades de <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames</a> vía <a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noreferrer">Open-Meteo</a>
    </span>}
  </div>
}
