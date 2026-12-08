import { useEffect, useRef, useState, type FormEvent } from 'react'
import { StoreCatalog } from './StoreCatalog'
import { useScrollReveal } from './lib/scroll-reveal'
import { subscribeToUvUpdates } from './lib/subscriptions'
import './App.css'

type Reading = { value: number | null; place: string; phase: 'loading' | 'live' | 'fallback' | 'offline' }

const colors = ['#3B8C1E', '#C79200', '#EE6C00', '#D8121B', '#6C49CB']
const bands = [
  { range: '1–2', name: 'Bajo', english: 'Low' },
  { range: '3–5', name: 'Moderado', english: 'Moderate' },
  { range: '6–7', name: 'Alto', english: 'High' },
  { range: '8–10', name: 'Muy alto', english: 'Very high' },
  { range: '11+', name: 'Extremo', english: 'Extreme' },
]

function bandIndex(value: number) { return value <= 2 ? 0 : value <= 5 ? 1 : value <= 7 ? 2 : value <= 10 ? 3 : 4 }

function SunMark({ className = '' }: { className?: string }) {
  return <svg className={`sun-mark ${className}`} viewBox="-60 -60 120 120" aria-hidden="true"><g stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none">{Array.from({ length: 12 }, (_, i) => <line key={i} x1="20" y1="0" x2={i % 3 === 0 ? 46 : 34} y2="0" transform={`rotate(${i * 30})`} />)}</g></svg>
}

function Brand({ light = false }: { light?: boolean }) {
  return <span className={`brand${light ? ' brand-light' : ''}`}>S<span className="brand-sun">O<SunMark /></span>LARA</span>
}

function UvSun({ color }: { color: string }) {
  return <div className="uv-sun" style={{ color }} aria-hidden="true"><svg viewBox="0 0 120 120"><g stroke="currentColor" strokeWidth=".8" strokeLinecap="round">{Array.from({ length: 12 }, (_, i) => <line key={i} x1="60" y1="4" x2="60" y2="26" transform={`rotate(${i * 30} 60 60)`} />)}</g></svg></div>
}

function App() {
  const [reading, setReading] = useState<Reading>({ value: null, place: 'Quito, Ecuador', phase: 'loading' })
  const [hero, setHero] = useState(1)
  const [refresh, setRefresh] = useState(0)
  const [email, setEmail] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [subscriptionError, setSubscriptionError] = useState('')
  const [subscriptionBusy, setSubscriptionBusy] = useState(false)
  const quitoSection = useRef<HTMLElement>(null)
  const rays = useRef<HTMLDivElement>(null)
  const footerBrand = useRef<HTMLDivElement>(null)
  const index = reading.value === null ? -1 : bandIndex(reading.value)
  const uvColor = index < 0 ? '#C79200' : colors[index]
  const level = index < 0
    ? { name: reading.phase === 'offline' ? 'Sin datos' : 'Midiendo…', english: reading.phase === 'offline' ? 'No data' : 'Measuring…', range: '—' }
    : bands[index]

  useScrollReveal(quitoSection)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const loadQuito = () => {
      if (signal.aborted) return
      void fetch('https://api.open-meteo.com/v1/forecast?latitude=-0.22&longitude=-78.51&current=uv_index&daily=uv_index_max&timezone=America%2FGuayaquil', { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
        .then((response) => { if (!response.ok) throw new Error('UV unavailable'); return response.json() })
        .then((data: { current?: { uv_index?: number }; daily?: { uv_index_max?: number[] } }) => {
          const value = data.current?.uv_index ?? data.daily?.uv_index_max?.[0]
          if (!signal.aborted && typeof value === 'number' && Number.isFinite(value)) setReading({ value: Math.round(value), place: 'Quito, Ecuador', phase: 'live' })
          else if (!signal.aborted) throw new Error('UV unavailable')
        })
        .catch(() => { if (!signal.aborted) setReading({ value: null, place: 'Quito, Ecuador', phase: 'offline' }) })
    }
    if (!navigator.geolocation) loadQuito()
    else navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (signal.aborted) return
        const latitude = Number(coords.latitude)
        const longitude = Number(coords.longitude)
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) { loadQuito(); return }
        void fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(2)}&longitude=${longitude.toFixed(2)}&current=uv_index&daily=uv_index_max&timezone=auto`, { signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
          .then((response) => { if (!response.ok) throw new Error('UV unavailable'); return response.json() })
          .then((data: { current?: { uv_index?: number }; daily?: { uv_index_max?: number[] } }) => {
            const value = data.current?.uv_index ?? data.daily?.uv_index_max?.[0]
            if (!signal.aborted && typeof value === 'number' && Number.isFinite(value)) setReading({ value: Math.round(value), place: 'Tu ubicación', phase: 'live' })
            else if (!signal.aborted) loadQuito()
          })
          .catch(loadQuito)
      },
      loadQuito,
      { timeout: 5000, maximumAge: 900000 },
    )
    return () => controller.abort()
  }, [refresh])

  useEffect(() => {
    let frame = 0
    let current = 0
    const animate = (now: number) => {
      const brand = footerBrand.current
      const wrap = rays.current
      if (brand && wrap) {
        const rect = brand.getBoundingClientRect()
        const viewport = window.innerHeight
        const rise = Math.min(1, Math.max(0, (viewport - rect.top) / 300))
        current += (rise - current) * 0.09
        const t = now / 1000
        const originX = rect.left + 40
        const originY = rect.top + rect.height * 0.6
        wrap.style.transform = `translate(${originX}px, ${originY}px) scale(${0.5 + current * 0.72}) rotate(${t * 3.5 + Math.sin(t * 0.6) * 2}deg)`
        wrap.style.opacity = String(Math.max(0, current * (0.42 + Math.sin(t * 0.6) * 0.03)))
      }
      frame = requestAnimationFrame(animate)
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [])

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

  return <div className="solara-app" style={{ '--uv-color': uvColor } as React.CSSProperties}>
    <div className="sun-rays" ref={rays} aria-hidden="true"><div className="sun-glow" /><svg viewBox="-390 -390 780 780"><g stroke="currentColor" strokeWidth="3" strokeLinecap="round">{Array.from({ length: 24 }, (_, i) => <line key={i} x1="0" y1="-26" x2="0" y2={i % 2 ? -212 : -158} transform={`rotate(${i * 15})`} />)}</g></svg></div>
    <header className="site-header"><div className="header-inner"><a href="#hero" aria-label="SOLARA, inicio"><Brand /></a><nav><a href="#productos">Productos</a><a href="#comprar">Carrito</a><span className="uv-chip"><i style={{ backgroundColor: uvColor }} />UV {reading.value ?? '—'}</span></nav></div></header>

    <main>
      <section className="hero-section page-width" id="hero">
        <div className="hero-switch"><span>Variación de hero</span>{[1, 2, 3].map((value) => <button key={value} type="button" className={hero === value ? 'selected' : ''} aria-pressed={hero === value} onClick={() => setHero(value)}>{String(value).padStart(2, '0')}</button>)}<span className="switch-caption">{['Instrumento centrado', 'Panel dividido', 'Radiómetro'][hero - 1]}</span></div>
        <div className={`hero-panel hero-${hero}`}>
          {hero === 1 && <div className="hero-centered"><UvSun color={uvColor} /><div className="instrument-label">Índice UV · {reading.place} · Hoy</div><div className="uv-number" style={{ color: reading.value === null ? '#2c2c2c' : uvColor }}>{reading.value ?? '—'}</div><div className="uv-level">{level.name}<span> / {level.english}</span></div><p>Consulta el índice UV de Quito y explora opciones de protección solar para tu rutina.</p><HeroLinks /></div>}
          {hero === 2 && <><div className="split-copy"><div className="instrument-label">SOLARA — Protección solar de altura</div><div><h1>El sol de Quito no es el sol de nadie más.</h1><p>Latitud cero y 2 850 m de altitud. Conoce el índice UV y prepara tu protección antes de salir.</p></div><HeroLinks /></div><div className="split-meter"><div className="meter-card"><div className="instrument-label">Índice UV · Hoy <span>{level.range}</span></div><UvSun color={uvColor} /><div className="uv-number" style={{ color: reading.value === null ? '#2c2c2c' : uvColor }}>{reading.value ?? '—'}</div><div className="uv-level">{level.name} / {level.english}</div></div></div></>}
          {hero === 3 && <><div className="dashboard-head"><span>Radiómetro SOLARA</span><span>{reading.place} · 2 850 m</span></div><div className="dashboard-body"><div className="dashboard-number"><UvSun color={uvColor} /><div className="instrument-label">Índice UV / UV index</div><div className="uv-number" style={{ color: reading.value === null ? '#2c2c2c' : uvColor }}>{reading.value ?? '—'}</div><div className="uv-level">{level.name}<span> / {level.english}</span></div></div><div className="dashboard-readings">{[['Ubicación', reading.place], ['Altitud', '2 850 m'], ['Latitud', '0° · Ecuador'], ['Nivel UV', level.name]].map(([key, value]) => <div key={key}><span>{key}</span><strong>{value}</strong></div>)}<HeroLinks /></div></div></>}
        </div>
        <div className="reading-status"><span>{reading.phase === 'loading' ? 'Midiendo el índice UV…' : reading.phase === 'live' ? `Dato en vivo · Open-Meteo · ${reading.place}` : 'Sin conexión · no hay datos UV actuales'}</span><button type="button" disabled={reading.phase === 'loading'} onClick={() => { setReading({ value: null, place: 'Quito, Ecuador', phase: 'loading' }); setRefresh((current) => current + 1) }} aria-label="Actualizar lectura UV" title="Actualizar lectura UV">↻</button></div>
        <div className="uv-scale"><div className="eyebrow">Escala OMS / WHO scale</div><div className="scale-items">{bands.map((band, i) => <div className="scale-item" key={band.range}><div className="scale-track"><span className={i <= index ? 'active' : ''} style={{ background: colors[i] }} /></div><strong>{band.range}</strong><span>{band.name}</span></div>)}</div></div>
      </section>

      <section className="quito-section" id="quito" ref={quitoSection}><div className="page-width quito-inner"><div className="eyebrow">01 — Por qué Quito / Why Quito</div><h2>La ciudad está más cerca del sol, y su piel también.</h2><div className="quito-grid"><img data-scroll-reveal src="/reference/quito-sun.jpg" alt="La ciudad andina bajo el sol de la tarde" width="736" height="1104" loading="lazy" decoding="async" /><div className="quito-facts">{[{ big: '2 850 m', label: 'Altitud', text: 'Una ciudad andina a gran altura sobre el nivel del mar.', color: colors[2] }, { big: '0°', label: 'Latitud', text: 'La línea ecuatorial atraviesa esta región.', color: colors[1] }, { big: '+10%', label: 'UV por cada 1 000 m', text: 'La radiación ultravioleta aumenta con la altitud.', color: colors[3] }, { big: '11+', label: 'UV al mediodía', text: 'El índice puede llegar al nivel extremo.', color: colors[4] }].map((fact, order) => <article key={fact.label} data-scroll-reveal style={{ '--reveal-delay': `${order * 80}ms` } as React.CSSProperties}><strong style={{ color: fact.color }}><span data-scroll-count aria-hidden="true">{fact.big}</span><span className="visually-hidden">{fact.big}</span></strong><span>{fact.label}</span><p>{fact.text}</p></article>)}</div></div><p className="quito-note">La altitud reduce la atmósfera que filtra la radiación: cerca de +10% de UV por cada 1 000 m. Sumado a la latitud cero, el mediodía quiteño puede alcanzar índices extremos.</p></div></section>

      <StoreCatalog />

      <section className="newsletter-section page-width"><div className="newsletter"><div><div className="eyebrow">Índice UV diario / Daily UV</div><h2>Recibe el índice UV de Quito cada mañana.</h2></div><form onSubmit={subscribe}><div><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.ec" aria-label="Tu correo electrónico"/><button type="submit" disabled={subscriptionBusy || subscribed}>{subscriptionBusy ? 'Guardando…' : subscribed ? 'Listo' : 'Suscribirme'}</button></div><span aria-live="polite">{subscriptionError || (subscribed ? 'Listo. Te avisaremos cuando el envío diario esté activo.' : 'Sin spam. Solo la cifra y el nivel del día.')}</span></form></div></section>
    </main>

    <footer className="site-footer"><div className="page-width footer-inner"><div className="footer-top"><div className="footer-brand" ref={footerBrand}><Brand light /></div><div className="footer-links"><div><span>Marca</span><a href="#productos">Productos</a><a href="#quito">Por qué Quito</a><a href="#comprar">Carrito</a></div><div><span>Contacto</span><a href="mailto:hola@solara.ec">hola@solara.ec</a><a href="#comprar">Distribuidores</a></div></div></div><div className="footer-bottom"><span>© 2026 SOLARA · Quito, Ecuador</span><span>Escala UV según OMS / WHO · Cifras de referencia</span></div></div></footer>
  </div>
}

function HeroLinks() { return <div className="hero-links"><a className="button button-dark" href="#productos">Ver productos</a><a className="button button-outline" href="#quito">Por qué Quito</a></div> }

export default App
