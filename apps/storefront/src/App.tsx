import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent } from "react";
import { StoreCatalog } from "./StoreCatalog";
import { WorldCitySearch } from "./WorldCitySearch";
import { FrameTrim } from "./FrameTrim";
import { useActiveSection } from "./lib/active-section";
import { useFooterRays } from "./lib/footer-rays";
import { useScrollReveal } from "./lib/scroll-reveal";
import { createClickSound, isClickKind } from "./lib/click-sound";
import { provinces, formatLatitude, formatPlace, type SolarLocation } from "./lib/solar-location";
import { uvBands, uvGuidance, uvBandIndex, useUvReading, type ProvinceSelection } from "./lib/uv-reading";
import { useStoreCatalog } from "./lib/store-catalog";
import type { StoreProduct } from "./lib/catalog";
import { subscribeToUvUpdates } from "./lib/subscriptions";
import { hasSupabase } from "./lib/supabase";
import "./App.css";

const HEROES = ["Instrumento centrado", "Panel dividido", "Radiómetro"] as const;
const RAYS = Array.from({ length: 12 }, (_, index) => index * 30);
const SECTIONS = ["hero", "quito", "productos", "comprar", "suscripcion", "pie"] as const;

const altitudeFormat = new Intl.NumberFormat("es-EC");

function SunMark() {
  return (
    <svg className="sun-mark" viewBox="-60 -60 120 120" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" fill="none">
        {RAYS.map((angle, index) => (
          <line
            key={angle}
            x1="20"
            y1="0"
            x2={index % 2 ? 32 : 46}
            y2="0"
            transform={`rotate(${angle})`}
          />
        ))}
      </g>
    </svg>
  );
}

function Brand({ light = false, rays = false }: { light?: boolean; rays?: boolean }) {
  return (
    <span className={`brand${light ? " brand-light" : ""}`}>
      S
      <span className="brand-sun">
        O
        <SunMark />
        {rays && (
          <span className="footer-rays" data-testid="footer-rays" aria-hidden="true">
            <svg viewBox="-260 -260 520 520">
              <g fill="currentColor">
                {RAYS.map((angle, index) => (
                  <rect
                    key={angle}
                    x="-3"
                    y={index % 2 ? -190 : -270}
                    width="6"
                    height={index % 2 ? 124 : 204}
                    transform={`rotate(${angle})`}
                  />
                ))}
              </g>
              <circle
                className="footer-orbit"
                r="112"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>
          </span>
        )}
      </span>
      LARA
    </span>
  );
}

const SUN_BANDS = [
  [-60, 28],
  [-29, 9],
  [-17, 6.5],
  [-8, 4.5],
  [-1.5, 1.5],
] as const;
const SUN_RAYS = Array.from({ length: 13 }, (_, index) => index * 15 - 90);

/** Half sun cut by horizontal bands; its rays pulse outward in a wave (CSS). */
function HalfSun() {
  const clipId = useId();
  return (
    <svg className="half-sun" viewBox="-100 -100 200 100" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <circle r="60" />
        </clipPath>
      </defs>
      <g fill="currentColor">
        <g clipPath={`url(#${clipId})`}>
          {SUN_BANDS.map(([y, height]) => (
            <rect key={y} x="-60" y={y} width="120" height={height} />
          ))}
        </g>
        {SUN_RAYS.map((angle, index) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <rect
              className="sun-ray"
              x="-2"
              y={index % 2 ? -84 : -97}
              width="4"
              height={index % 2 ? 15 : 28}
              style={{ "--ray": index } as CSSProperties}
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * The sun of a panel: first child of a `.sun-panel[data-reveal]` wrapper, so it
 * stays glued to the panel's top edge while the panel assembles and comes apart.
 */
function PanelSun({ at }: { at: string }) {
  return (
    <div
      className="panel-sun"
      data-testid="panel-sun"
      aria-hidden="true"
      style={{ "--sun-at": at } as CSSProperties}
    >
      <HalfSun />
    </div>
  );
}

function UvDial({ settled, value }: { settled: boolean; value: number | null }) {
  return (
    <div className="uv-dial">
      <div
        className={`uv-number${settled ? " is-settled" : ""}${value === null ? " is-unavailable" : ""}`}
        style={{ "--uv-n": value ?? 0 } as CSSProperties}
      >
        <span className="visually-hidden">{value ?? "Sin datos"}</span>
        <span className="dial-sun" data-testid="hero-sun" aria-hidden="true">
          <HalfSun />
        </span>
      </div>
      <svg
        className={`uv-gauge${settled ? " is-settled" : ""}`}
        viewBox="0 0 180 66"
        aria-hidden="true"
      >
        <path className="gauge-arc" d="M22 56 A68 68 0 0 1 158 56" />
        {Array.from({ length: 13 }, (_, index) => (
          <line
            key={index}
            x1="90"
            y1="-12"
            x2="90"
            y2={index % 3 ? "-6" : "0"}
            transform={`rotate(${index * 15 - 90} 90 56)`}
          />
        ))}
        <g className="gauge-needle" style={{ "--needle-angle": `${(Math.min(value ?? 0, 12) / 12) * 165 - 90}deg` } as CSSProperties}>
          <path d="M90 56V4" />
          <circle cx="90" cy="56" r="3" />
        </g>
      </svg>
    </div>
  );
}

const CURVE_STEP_MS = 55;
const CURVE_DELAY_MS = 200;
type Reading = ReturnType<typeof useUvReading>["reading"];

function DayCurve({ reading }: { reading: Reading }) {
  if (reading.hours.length === 0) return null;
  const max = Math.max(1, ...reading.hours.map(({ value }) => value));
  const first = reading.hours[0].time.slice(11, 13);
  const last = reading.hours.at(-1)?.time.slice(11, 13) ?? first;
  const range = first === last ? `${first} h` : `${first} — ${last} h`;
  return (
    <div className="day-curve" role="img" aria-label={`Curva UV local, ${range}. Máximo mostrado ${max}.`}>
      <div className="curve-head">
        <span>Previsión UV por hora</span>
        <span>{range}</span>
      </div>
      <div
        className="curve-bars"
        aria-hidden="true"
        style={{ "--curve-step": CURVE_STEP_MS + "ms", "--curve-delay": CURVE_DELAY_MS + "ms", gridTemplateColumns: "repeat(" + reading.hours.length + ", minmax(0, 1fr))" } as CSSProperties}
      >
        {reading.hours.map(({ time, value }, index) => (
          <i
            key={time}
            className={time.slice(0, 13) === reading.currentHour ? "is-now" : undefined}
            style={{ "--h": value / max, "--i": index, background: uvBands[uvBandIndex(Math.round(value))]?.color } as CSSProperties}
          />
        ))}
        <span className="curve-scan" />
      </div>
    </div>
  );
}

function Advice({ level, value, products }: { level: string; value: number | null; products: readonly StoreProduct[] }) {
  const guidance = value === null ? undefined : uvGuidance(value);
  const links = guidance?.products.flatMap(({ id, reason }) => {
    const product = products.find(({ dropi_id }) => dropi_id === id);
    return product ? [{ product, reason }] : [];
  }) ?? [];
  return (
    <div className="advice">
      <div className="advice-today">
        <span className="advice-key">
          <i className="live-dot" aria-hidden="true" />
          Recomendación UV
        </span>
        <strong>{value === null ? "Lectura no disponible" : `Nivel UV ${level.toLowerCase()}`}</strong>
        {guidance && <p>{guidance.text}</p>}
      </div>
      {links.length > 0 && <ul className="advice-products" aria-label="Productos según el nivel UV">
        {links.map(({ product, reason }) => <li key={product.dropi_id}>
          <a href={`#producto-${product.dropi_id}`} data-sound="nav">
            <span>{reason}</span>
            <strong>{product.name}</strong>
          </a>
        </li>)}
      </ul>}
      <div className="advice-sources">
        <span className="advice-key">Fuentes</span>
        <p>
          <span>Escala y precaución</span>
          <a href="https://www.who.int/news-room/questions-and-answers/item/radiation-the-ultraviolet-(uv)-index" target="_blank" rel="noreferrer">OMS · Índice UV solar mundial</a>
        </p>
        <p>
          <span>Lectura UV</span>
          <a href="https://currentuvindex.com/" target="_blank" rel="noreferrer">Current UV Index</a>
        </p>
      </div>
    </div>
  );
}

function CityImage({ location, className }: { location: SolarLocation; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (location.photo && !failed) return (
    <img className={className} src={location.photo.src} alt={`Vista de ${location.photo.place ?? location.city}`}
      width={960} height={640} loading="lazy" decoding="async" referrerPolicy="no-referrer"
      onError={() => setFailed(true)} />
  );

  return (
    <div className={`${className ?? ""} location-illustration`} aria-hidden="true">
      <HalfSun />
    </div>
  );
}

function HeroLinks({ city }: { city: string }) {
  return (
    <div className="hero-links">
      <a data-sound="nav" className="button button-dark" href="#productos">
        Ver productos
      </a>
      <a data-sound="nav" className="button button-outline" href="#quito">
        Por qué aquí<span className="visually-hidden"> · {city}</span>
      </a>
    </div>
  );
}

export default function App() {
  const [hero, setHero] = useState(0);
  const [switched, setSwitched] = useState(false);
  const [quantity, setQuantity] = useState(0);
  const { reading, selection, changeLocation, reload } = useUvReading();
  const { catalog, retryCatalog } = useStoreCatalog();
  const products = catalog.status === "ready" ? catalog.products : [];
  const [sound, setSound] = useState(false);
  const clickSound = useRef<ReturnType<typeof createClickSound> | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  const footerBrand = useRef<HTMLDivElement>(null);

  // Panels report when they start assembling or coming apart; silent unless sound is on.
  const motionSound = useRef<((kind: "assemble" | "apart") => void) | null>((kind) =>
    clickSound.current?.playMotion(kind),
  );
  useScrollReveal(page, motionSound);
  useFooterRays(footer, footerBrand);
  const active = useActiveSection(SECTIONS);
  useEffect(() => () => clickSound.current?.dispose(), []);

  // Audio is created only here, inside the visitor's own click or key press.
  const toggleSound = () => {
    const next = !sound;
    clickSound.current ??= createClickSound();
    clickSound.current.setEnabled(next);
    if (next) clickSound.current.play();
    setSound(next);
  };
  // `click` fires for pointer and keyboard activation alike, never for hover, focus or scroll.
  const clickFeedback = (event: MouseEvent<HTMLDivElement>) => {
    if (!sound || !(event.target instanceof Element)) return;
    const control = event.target.closest("button, a[href]");
    if (!control || control.hasAttribute("data-sound-toggle") || control.hasAttribute("disabled"))
      return;
    const kind = control.getAttribute("data-sound") ?? undefined;
    clickSound.current?.play(isClickKind(kind) ? kind : "nav");
  };

  const bandPosition = reading.value === null ? -1 : uvBandIndex(reading.value);
  const band = reading.value === null
    ? { name: reading.phase === "loading" ? "Midiendo…" : "Sin datos", color: "var(--uv-2)", range: "—" }
    : uvBands[uvBandIndex(reading.value)];
  const number = <UvDial settled={switched} value={reading.value} />;
  const readingLabel = reading.phase === "maximum" ? "Máximo previsto" : "Índice UV actual";
  const { location } = reading;
  const place = formatPlace(location);
  const city = location.city;
  const locationTitle = city === "Tu ubicación" ? "El sol en tu ubicación." : `El sol de ${city}.`;
  const elevation = location.elevation;
  const altitude = elevation === undefined ? "—" : `${altitudeFormat.format(elevation)} m`;
  const latitude = formatLatitude(location.latitude);
  const peakUv = reading.hours.length ? Math.max(...reading.hours.map(({ value }) => value)) : null;
  const locationFacts = [
    {
      big: altitude,
      label: "Altitud estimada",
      text: elevation === undefined
        ? "La altitud estimada no está disponible."
        : elevation >= 1500
          ? "A esta altitud hay menos atmósfera para filtrar la radiación UV."
          : "Incluso a baja altitud, la exposición UV puede ser alta cerca del mediodía.",
      color: "var(--uv-3)",
    },
    {
      big: latitude,
      label: "Latitud aproximada",
      text: Math.abs(location.latitude) <= 23.5
        ? "En latitudes tropicales, el sol puede quedar muy alto en el cielo."
        : "A esta latitud, la altura del sol cambia más entre estaciones.",
      color: "var(--uv-2)",
    },
    {
      big: peakUv === null ? "—" : String(Math.round(peakUv)),
      label: "Máximo en la curva de hoy",
      text: peakUv === null ? "Aún no hay una previsión por hora para este lugar." : "El UV suele subir al acercarse el mediodía. Consulta la curva local en el radiómetro.",
      color: "var(--uv-4)",
    },
    {
      big: reading.value === null ? "—" : String(reading.value),
      label: readingLabel,
      text: reading.value === null ? "La lectura de esta ubicación no está disponible." : uvGuidance(reading.value).text,
      color: band.color,
    },
  ];

  return (
    <div
      className="solara-app"
      ref={page}
      style={{ "--uv-color": band.color } as CSSProperties}
      onClick={clickFeedback}
    >
      <a data-sound="nav" className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      <header className="site-header">
        <div className="header-inner">
          <a data-sound="nav" href="#hero" aria-label="SOLARA, inicio">
            <Brand />
          </a>
          <nav aria-label="Principal">
            <a
              data-sound="nav"
              href="#productos"
              aria-current={active === "productos" ? "location" : undefined}
            >
              Productos
            </a>
            <a
              data-sound="nav"
              href="#comprar"
              aria-current={active === "comprar" ? "location" : undefined}
            >
              Carrito ({quantity})
            </a>
            <span className="uv-chip" title={readingLabel}>
              <i />
              UV {reading.value ?? "—"}
            </span>
            <button
              type="button"
              className={`sound-toggle${sound ? " is-on" : ""}`}
              aria-pressed={sound}
              data-sound-toggle
              onClick={toggleSound}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
                {sound ? (
                  <path
                    d="M11.5 5.5v5M14 3.5v9"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    fill="none"
                  />
                ) : (
                  <path
                    d="M11 6l4 4M15 6l-4 4"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    fill="none"
                  />
                )}
              </svg>
              <span>Sonido: {sound ? "activado" : "desactivado"}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="contenido">
        <section className="hero-section page-width" id="hero">
          <div className="hero-switch" role="group" aria-label="Variación de portada">
            <span>Variación de portada</span>
            {HEROES.map((name, index) => (
              <button
                key={name}
                type="button"
                className={hero === index ? "selected" : ""}
                aria-pressed={hero === index}
                aria-label={`0${index + 1} ${name}`}
                data-sound="cover"
                onClick={() => {
                  if (index === hero) return;
                  setHero(index);
                  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                    clickSound.current?.playMotion("rise");
                    if (index > 0 && reading.hours.length) {
                      const max = Math.max(1, ...reading.hours.map(({ value }) => value));
                      clickSound.current?.playSteps(reading.hours.map(({ value }) => value / max), CURVE_STEP_MS, CURVE_DELAY_MS);
                    }
                  }
                  setSwitched(true);
                }}
              >
                <span>0{index + 1}</span>
                <span className="switch-name">{name}</span>
              </button>
            ))}
            <span className="switch-caption">{HEROES[hero]}</span>
          </div>

          <div
            className={`hero-panel instrument-frame hero-${hero + 1}`}
            data-testid="hero-panel"
            data-reveal
          >
            <FrameTrim />
            <div className={`hero-stage${switched ? " is-switching" : ""}`} key={hero}>
              {hero === 0 && (
                <div className="hero-centered">
                  <div className="instrument-label">{readingLabel} · {place}</div>
                  {number}
                  <div className="uv-level">{band.name}</div>
                  <h1 className="hero-title">{locationTitle}</h1>
                  <p className="hero-sub">Protección solar de altura</p>
                  <HeroLinks city={city} />
                </div>
              )}
              {hero === 1 && (
                <>
                  <div className="split-copy">
                    <CityImage key={location.photo?.src ?? place} className="split-photo" location={location} />
                    <div className="instrument-label">SOLARA — Protección solar de altura</div>
                    <div>
                      <div className="photo-note">
                        <i className="live-dot" aria-hidden="true" />
                        {place}
                      </div>
                      <h1>{locationTitle}</h1>
                      <p>Latitud {latitude}{elevation === undefined ? "" : ` · ${altitude} de altitud`}.</p>
                    </div>
                    <HeroLinks city={city} />
                  </div>
                  <div className="split-meter">
                    <div className="meter-card instrument-frame">
                      <FrameTrim />
                      <div className="instrument-label">
                        {readingLabel} <span>{band.range}</span>
                      </div>
                      {number}
                      <div className="uv-level">{band.name}</div>
                      <DayCurve reading={reading} />
                    </div>
                    <Advice level={band.name} value={reading.value} products={products} />
                  </div>
                </>
              )}
              {hero === 2 && (
                <>
                  <h1 className="visually-hidden">{locationTitle} Protección solar de altura</h1>
                  <div className="dashboard-head">
                    <span>Radiómetro SOLARA</span>
                    <span>{place}{elevation === undefined ? "" : ` · ${altitude}`}</span>
                  </div>
                  <div className="dashboard-body">
                    <div className="dashboard-number">
                      <div className="instrument-label">
                        <i className="live-dot" aria-hidden="true" />
                        {readingLabel}
                      </div>
                      {number}
                      <div className="uv-level">{band.name}</div>
                      <DayCurve reading={reading} />
                    </div>
                    <div className="dashboard-readings">
                      <div className="readings-grid">
                        {[
                          ["Ubicación", place],
                          ["Altitud estimada", altitude],
                          ["Latitud", latitude],
                          ["Nivel UV", band.name],
                        ].map(([key, value]) => (
                          <div key={key}>
                            <span>{key}</span>
                            <strong>{value}</strong>
                          </div>
                        ))}
                      </div>
                      <Advice level={band.name} value={reading.value} products={products} />
                      <HeroLinks city={city} />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="reading-status">
            <div className="location-reading">
              <span role="status">{reading.phase === "loading" ? "Consultando el índice UV…" : reading.phase === "offline" ? `Lectura no disponible · ${place}` : `${readingLabel} · ${place}`}</span>
              <span className="location-credit">Datos de <a href="https://currentuvindex.com/" target="_blank" rel="noreferrer">Current UV Index</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a> · Lectura redondeada</span>
              {reading.source === "reference" && reading.phase !== "loading" && <span>Quito como referencia. Usa tu ubicación, elige una provincia o busca una ciudad.</span>}
              {reading.source === "province" && typeof selection === "string" && selection !== "device" && <span>{provinces[selection].name} · Referencia en la capital provincial.</span>}
              {reading.source === "city" && <span>{typeof selection !== "string" && selection.isCountry
                ? "Lectura en un punto de referencia del país, con su hora local."
                : "Lectura y pronóstico en la hora local de la ciudad."}</span>}
            </div>
            <div className="location-controls">
              <label>
                Ubicación o provincia
                <select value={typeof selection === "string" ? selection : "world"} onChange={(event) => changeLocation(event.target.value as ProvinceSelection)}>
                  {typeof selection !== "string" && <option value="world" disabled>{formatPlace(selection)}</option>}
                  <option value="device">Mi ubicación</option>
                  <optgroup label="Provincias de Ecuador">
                    {Object.entries(provinces).map(([id, entry]) => <option key={id} value={id}>{entry.name} · {entry.capital.city}</option>)}
                  </optgroup>
                </select>
              </label>
              <button type="button" className="button button-outline" onClick={reload} disabled={reading.phase === "loading"}>Actualizar UV</button>
            </div>
          </div>
          <WorldCitySearch onSelect={changeLocation} />
          {hero === 0 && <div className="centered-advice instrument-frame">
            <FrameTrim />
            <Advice level={band.name} value={reading.value} products={products} />
          </div>}

          <div className="uv-scale instrument-frame" data-testid="uv-scale" data-reveal>
            <FrameTrim />
            <div className="scale-head">
              <span className="eyebrow">Escala OMS</span>
              <span>
                UV {reading.value ?? "—"} · {band.name}
              </span>
            </div>
            <div className="scale-items">
              {uvBands.map((item, index) => (
                <div
                  className={`scale-item${index === bandPosition ? " is-current" : ""}`}
                  key={item.range}
                >
                  <div className="scale-track">
                    {index <= bandPosition && (
                      <span
                        style={
                          {
                            background: item.color,
                            "--fill-delay": `${index * 130}ms`,
                          } as CSSProperties
                        }
                      />
                    )}
                  </div>
                  <strong>{item.range}</strong>
                  <span>{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="quito-section" id="quito" aria-labelledby="quito-title">
          <div className="page-width quito-inner">
            <div className="eyebrow">Por qué cambia el UV</div>
            <h2 id="quito-title" data-reveal>
              ¿Qué influye en el UV aquí?
            </h2>
            <div className="sun-panel" data-reveal>
              <PanelSun at="82%" />
              <div className="quito-grid">
                <figure className="quito-photo instrument-frame" data-reveal>
                  <FrameTrim />
                  <CityImage key={location.photo?.src ?? place} location={location} />
                  <figcaption>
                    {location.photo?.place ? `Imagen de referencia: ${location.photo.place}` : place}
                    {location.photo?.source && <span className="location-credit">
                      <a href={location.photo.source} target="_blank" rel="noreferrer">{location.photo.author} · Wikimedia Commons</a>
                      {" · "}<a href={location.photo.licenseUrl} target="_blank" rel="noreferrer">{location.photo.license}</a>
                    </span>}
                  </figcaption>
                </figure>
                <div className="quito-facts">
                  {locationFacts.map((fact, order) => (
                    <article
                      key={fact.label}
                      className="instrument-frame"
                      data-reveal
                      style={{ "--reveal-delay": `${order * 90}ms` } as CSSProperties}
                    >
                      <FrameTrim code={`0${order + 1}`} />
                      <strong style={{ color: fact.color }}>
                        <span data-count aria-hidden="true">
                          {fact.big}
                        </span>
                        <span className="visually-hidden">{fact.big}</span>
                      </strong>
                      <span>{fact.label}</span>
                      <p>{fact.text}</p>
                      <span className="fact-graduation" aria-hidden="true">
                        <i style={{ "--fact-color": fact.color } as CSSProperties} />
                      </span>
                    </article>
                  ))}
                </div>
              </div>
            </div>
            <p className="quito-note">El índice considera el pronóstico local. La latitud y la altitud ayudan a explicar el contexto; las nubes y la hora también cambian la exposición.</p>
          </div>
        </section>

        <StoreCatalog catalog={catalog} retryCatalog={retryCatalog} onCountChange={setQuantity} panelDecoration={<PanelSun at="72%" />} />

        <section
          className="newsletter-section page-width"
          id="suscripcion"
          aria-labelledby="news-title"
        >
          <div className="sun-panel" data-reveal>
            <div className="newsletter instrument-frame">
              <FrameTrim />
              <div>
                <div className="eyebrow">04 — Índice UV diario</div>
                <h2 id="news-title">El índice UV de Quito, cada mañana.</h2>
              </div>
              {hasSupabase && import.meta.env.VITE_SOLARA_DEMO !== "1"
                ? <NewsletterForm />
                : <p>El registro para alertas UV se habilitará después de la demo.</p>}
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer" id="pie" ref={footer}>
        <div className="page-width footer-inner">
          <div className="footer-top">
            <div className="footer-brand" ref={footerBrand}>
              <Brand light rays />
            </div>
            <nav className="footer-links" aria-label="Marca">
              <span>Marca</span>
              <a data-sound="nav" href="#productos">
                Productos
              </a>
              <a data-sound="nav" href="#quito">
                Por qué aquí
              </a>
              <a data-sound="nav" href="#comprar">
                Carrito
              </a>
            </nav>
          </div>
          <div className="footer-bottom">
            <span>© 2026 SOLARA · Quito, Ecuador</span>
            <span>Escala UV según OMS · Cifras de referencia</span>
          </div>
        </div>
      </footer>
    </div>
  );
}


function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "saved" | "unconfigured" | "error">("idle");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("busy");
    try {
      const result = await subscribeToUvUpdates(email);
      setStatus(result === "unconfigured" ? "unconfigured" : "saved");
    } catch {
      setStatus("error");
    }
  }

  const message = {
    idle: "Te avisaremos cuando el envío diario esté activo.",
    busy: "Guardando tu correo…",
    saved: "Correo guardado. Te avisaremos cuando el envío diario esté activo.",
    unconfigured: "El registro de correos aún no está conectado.",
    error: "No pudimos guardar tu correo. Inténtalo de nuevo.",
  }[status];

  return (
    <form className="newsletter-form newsletter-state" onSubmit={subscribe}>
      <div>
        <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="tu@correo.ec" aria-label="Tu correo electrónico" />
        <button type="submit" className="button button-dark" disabled={status === "busy" || status === "saved"}>{status === "saved" ? "Listo" : "Suscribirme"}</button>
      </div>
      <span role="status">{message}</span>
    </form>
  );
}
