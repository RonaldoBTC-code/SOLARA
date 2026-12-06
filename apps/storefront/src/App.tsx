import { useEffect, useState, type FormEvent } from 'react'
import { StoreCatalog } from './StoreCatalog'
import { subscribeToUvUpdates } from './lib/subscriptions'
import './App.css'

type Reading = { status: 'loading' | 'offline' } | { status: 'ready'; value: number; place: string }

const bands = [
  { range: '0–2', name: 'Bajo', color: '#3b8c1e' },
  { range: '3–5', name: 'Moderado', color: '#c79200' },
  { range: '6–7', name: 'Alto', color: '#ee6c00' },
  { range: '8–10', name: 'Muy alto', color: '#d8121b' },
  { range: '11+', name: 'Extremo', color: '#6c49cb' },
]
const quito = { latitude: -0.22, longitude: -78.51 }
const quitoLocation = { ...quito, place: 'Quito, Ecuador' }

function bandIndex(value: number) {
  return value <= 2 ? 0 : value <= 5 ? 1 : value <= 7 ? 2 : value <= 10 ? 3 : 4
}

async function getUvIndex(latitude: number, longitude: number, signal: AbortSignal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast')
  url.search = new URLSearchParams({ latitude: String(latitude), longitude: String(longitude), current: 'uv_index' }).toString()
  const response = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
  if (!response.ok) throw new Error('No hay datos UV.')
  const data: { current?: { uv_index?: number } } = await response.json()
  const value = data.current?.uv_index
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error('Índice UV inválido.')
  return Math.round(value)
}

function Brand() {
  return <span className="brand">S<span className="brand-sun">O
    <svg viewBox="-40 -40 80 80" aria-hidden="true" focusable="false">
      {Array.from({ length: 12 }, (_, index) =>
        <line key={index} x1="20" y1="0" x2={index % 3 === 0 ? 36 : 30} y2="0" transform={`rotate(${index * 30})`} />,
      )}
    </svg>
  </span>LARA</span>
}

function App() {
  const [reading, setReading] = useState<Reading>({ status: 'loading' })
  const [refresh, setRefresh] = useState(0)
  const [location, setLocation] = useState(quitoLocation)
  const [locationStatus, setLocationStatus] = useState<'idle' | 'pending' | 'unavailable'>('idle')
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [subscriptionError, setSubscriptionError] = useState('')
  const [subscriptionBusy, setSubscriptionBusy] = useState(false)
  const band = reading.status === 'ready' ? bandIndex(reading.value) : -1

  useEffect(() => {
    const controller = new AbortController()

    async function loadReading() {
      try {
        const value = await getUvIndex(location.latitude, location.longitude, controller.signal)
        if (!controller.signal.aborted) setReading({ status: 'ready', value, place: location.place })
      } catch {
        if (!controller.signal.aborted) setReading({ status: 'offline' })
      }
    }

    void loadReading()

    return () => controller.abort()
  }, [location, refresh])

  function refreshReading() {
    setReading({ status: 'loading' })
    setRefresh((current) => current + 1)
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('unavailable')
      return
    }

    setLocationStatus('pending')
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocationStatus('idle')
        setReading({ status: 'loading' })
        setLocation({ latitude: coords.latitude, longitude: coords.longitude, place: 'Tu ubicación' })
      },
      () => setLocationStatus('unavailable'),
      { timeout: 5000, maximumAge: 900000 },
    )
  }

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubscriptionError('')
    setSubscriptionBusy(true)
    try {
      const result = await subscribeToUvUpdates(email)
      if (result === 'unconfigured') {
        setSubscriptionError('El registro de correos aún no está conectado.')
        return
      }
      setSubscribed(true)
    } catch {
      setSubscriptionError('No pudimos guardar tu correo. Inténtalo de nuevo.')
    } finally {
      setSubscriptionBusy(false)
    }
  }

  return <div className="solara-app" id="inicio">
    <a className="skip-link" href="#contenido">Saltar al contenido</a>
    <header className="site-header">
      <div className="header-inner">
        <a href="#inicio" aria-label="SOLARA, inicio"><Brand /></a>
        <nav aria-label="Navegación principal">
          <a href="#productos">Tienda</a>
          <a href="#uv">Índice UV</a>
          <a className="nav-cart" href="#comprar">Carrito</a>
        </nav>
      </div>
    </header>

    <main id="contenido">
      <section className="hero-section page-width" aria-labelledby="hero-title">
        <div className="hero-panel">
          <div className="hero-copy">
            <p className="eyebrow">Protección solar · Quito, Ecuador</p>
            <h1 id="hero-title">El sol de<br /> Quito<span>.</span></h1>
            <p>Consulta el índice UV de Quito y encuentra protección solar para llevar contigo.</p>
            <a className="button button-solar" href="#productos">Explorar la tienda <span aria-hidden="true">↗</span></a>
          </div>

          <figure className="hero-city">
            <img src="/reference/quito-sun.jpg" alt="Paisaje andino bajo el sol de Quito" width="736" height="1104" />
          </figure>

          <div className="uv-panel" id="uv" data-band={band}>
            <div className="uv-top">
              <span className="eyebrow">Índice UV actual</span>
              <button type="button" className="uv-refresh" onClick={refreshReading} disabled={reading.status === 'loading'} aria-label="Actualizar índice UV">↻</button>
            </div>
            <div className="uv-reading" role="status">
              <span className="uv-orbit" aria-hidden="true" />
              <strong className="uv-number">{reading.status === 'ready' ? reading.value : '—'}</strong>
              <span className="uv-level">{band >= 0 ? bands[band].name : reading.status === 'loading' ? 'Consultando' : 'Sin datos'}</span>
            </div>
            <div className="uv-bottom">
              <span>{reading.status === 'ready' ? reading.place : location.place}</span>
              <button type="button" className="uv-location" onClick={useCurrentLocation} disabled={locationStatus === 'pending'}>
                {locationStatus === 'pending' ? 'Buscando…' : 'Usar mi ubicación'}
              </button>
            </div>
            {locationStatus === 'unavailable' && <p role="status" className="uv-location-error">No pudimos acceder a tu ubicación.</p>}
          </div>
        </div>
        <div className="uv-scale" aria-label="Escala del índice UV">
          {bands.map((item, index) => <div key={item.range} className={band === index ? 'is-current' : undefined} aria-current={band === index ? 'true' : undefined}>
            <i style={{ backgroundColor: item.color }} aria-hidden="true" />
            <strong>{item.range}</strong><span>{item.name}</span>
          </div>)}
        </div>
      </section>

      <StoreCatalog />

      <section className="quito-section page-width" id="quito" aria-labelledby="quito-title">
        <div className="quito-inner">
          <div className="quito-copy">
            <p className="eyebrow">En la mitad del mundo</p>
            <h2 id="quito-title">Quito, a otro nivel.</h2>
            <p>A 2 850 metros de altitud y cerca del ecuador, la radiación ultravioleta puede ser intensa. Consulta el índice UV antes de salir.</p>
            <a href="#uv" className="button button-outline">Consultar índice UV</a>
          </div>
          <div className="quito-facts">
            <div><strong>2 850 m</strong><span>Altitud de Quito</span></div>
            <div><strong>0°</strong><span>Latitud de referencia</span></div>
          </div>
        </div>
      </section>

      <section className="newsletter-section page-width" aria-labelledby="newsletter-title">
        <div className="newsletter">
          <div>
            <p className="eyebrow">Avisos UV de Quito</p>
            <h2 id="newsletter-title">El sol en tu correo.</h2>
            <p>Apúntate para recibir el índice UV diario cuando activemos los envíos.</p>
          </div>
          <form onSubmit={subscribe}>
            <label htmlFor="newsletter-email">Correo electrónico</label>
            <div>
              <input id="newsletter-email" type="email" autoComplete="email" required value={email}
                onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.ec" />
              <button type="submit" disabled={subscriptionBusy || subscribed}>{subscriptionBusy ? 'Guardando…' : subscribed ? 'Listo' : 'Suscribirme'}</button>
            </div>
            <span role="status">{subscriptionError || (subscribed ? 'Listo. Te avisaremos cuando el envío diario esté activo.' : '')}</span>
          </form>
        </div>
      </section>
    </main>

    <footer className="site-footer">
      <div className="page-width footer-inner">
        <div className="footer-top">
          <a href="#inicio" aria-label="SOLARA, volver al inicio"><Brand /></a>
          <div className="footer-links">
            <a href="#productos">Tienda</a>
            <a href="#quito">Quito</a>
            <a href="mailto:hola@solara.ec">Contacto</a>
          </div>
        </div>
        <div className="footer-bottom"><span>© 2026 SOLARA · Quito, Ecuador</span><span>Índice UV · Open-Meteo</span></div>
      </div>
    </footer>
  </div>
}

export default App
