import { createPortal } from 'react-dom'
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { ProductGallery } from './ProductGallery'
import { accessoryOffers } from './lib/accessory-offers'
import PartnerProducts from './ReferralOffers'
import { KoreanSunCatalog } from './KoreanSunCatalog'
import { cjTestCatalog } from './lib/cj-test-catalog'
import { FrameTrim } from './FrameTrim'
import { CourierComparison } from './CourierComparison'
import { DemoTrade } from './DemoTrade'
import type { CatalogState, StoreOffer, StoreProduct } from './lib/catalog'
import { retainAvailableCartItems } from './lib/shopify-catalog'
import { checkoutForMarket, equalBasket, reconcile, rememberSwitch, restoreMarket } from './lib/native-cart'
import { catalogCategories, productCategory, type CatalogCategory } from './lib/catalog-categories'
import { providerNames, type ShipmentLine } from './lib/demo-commerce'
import { isCjTestMode, isTestMode } from './lib/store-catalog'
import { useDemoReferral } from './lib/use-demo-referral'
import { cartHref, isCartPage, storeHref } from './lib/store-navigation'
import { getShopifyCheckout, isCjShopifyCountry, maxCheckoutQuantity, maxCjCheckoutQuantity } from './lib/shopify-checkout'
import { isShopifyStorefront, shopifyCountries, shopifyCountry, shopifyStock } from './lib/storefront-assets'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const cjShopifyMarket = isCjShopifyCountry(shopifyCountry)
const maxPreviewQuantity = cjShopifyMarket ? maxCjCheckoutQuantity : maxCheckoutQuantity
const productQuantityLimit = (id: string | number) =>
  cjShopifyMarket ? Math.min(shopifyStock[id] ?? 0, maxPreviewQuantity) : maxPreviewQuantity
const cjDeliveryAreas: Record<string, string> = {
  US: 'Nueva York y Florida',
  CA: 'Ontario y Columbia Británica',
  ES: 'Comunidad de Madrid y provincia de Barcelona',
  MX: 'Ciudad de México y Jalisco',
}
// En Ecuador el precio al consumidor debe mostrarse con impuestos; Shopify cobra el mismo valor.
const priceNote = 'Precio final en USD, IVA incluido'
const productsPerPage = 18
const noProducts: StoreProduct[] = []
const normalizeSearch = (value: string) => value.trim().toLocaleLowerCase('es').normalize('NFD').replace(/\p{M}/gu, '')
const storefrontAnchors = new Set(['#referidos', '#tiendas', '#guia-de-compra', '#couriers'])
const cjProducts = isShopifyStorefront ? [] : cjTestCatalog.products
const cjIds = new Set(cjProducts.map(({ dropi_id }) => String(dropi_id)))
const cartStorageKey = cjShopifyMarket ? 'solara.cj-shopify-cart.v1' : isCjTestMode ? 'solara.cj-test-cart.v1' : isTestMode ? 'solara.test-cart.v1' : 'solara.preview-cart.v1'
const TestCheckout = import.meta.env.DEV && isTestMode ? lazy(() => import('./TestCheckout')) : null
// La comparación con MODE se resuelve al compilar, así Vite no emite el módulo en el paquete de Shopify.
const CjDestinationCheckout = import.meta.env.MODE === 'shopify' || isShopifyStorefront ? null : lazy(() => import('./CjDestinationCheckout'))
// Catálogos de terceros, comparador de couriers y ofertas de respaldo: solo en la demo, nunca en la tienda.
const showDemoExtras = !isShopifyStorefront && !isTestMode && !isCjTestMode

type CartItem = { id: string; name: string; priceCents: number; commissionCents: number; products: readonly StoreProduct[] }

function BackupOffers({ offers }: { offers: StoreOffer[] }) {
  return offers.map((offer) => (
    <div className="store-offer" key={offer.slug}>
      <strong>{offer.listing_name}</strong>
      <span>{providerNames[offer.provider]} · {offer.supplier_sku}</span>
      <small>Oferta de respaldo. Cotización pendiente de acceso.</small>
    </div>
  ))
}

function ShippingCountry({ returnTo, busy }: { returnTo: string; busy: boolean }) {
  if (shopifyCountries.length < 2) return null

  return <form action="/localization" method="post" className="catalog-countries" onSubmit={e => {
    try { rememberSwitch(shopifyCountry, String(new FormData(e.currentTarget).get('country_code'))) }
    catch { e.preventDefault(); window.alert('Permite guardar el carrito en este navegador antes de cambiar de país.') }
  }}>
    <input type="hidden" name="form_type" value="localization" />
    <input type="hidden" name="utf8" value="✓" />
    <input type="hidden" name="_method" value="put" />
    <input type="hidden" name="return_to" value={returnTo} />
    <label>País de entrega
      <select name="country_code" defaultValue={shopifyCountry}>
        {shopifyCountries.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
    <button type="submit" disabled={busy} className="button button-outline button-small" data-sound="nav">Cambiar país</button>
    {cjShopifyMarket && <p>Entregamos en {cjDeliveryAreas[shopifyCountry]}. Hasta {maxCjCheckoutQuantity} accesorios por envío.</p>}
    {shopifyCountry === 'EC' && <p>En Galápagos entregamos solo en Puerto Ayora, códigos 200102 y 200350.</p>}
  </form>
}

function readCart(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
    return Object.fromEntries(Object.entries(saved).flatMap(([id, quantity]) => {
      if (!/^(?:[1-9]\d{0,9}|combo:[a-z0-9-]{1,60})$/.test(id) ||
        typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1) return []
      const limit = productQuantityLimit(id)
      if (!limit || (!cjShopifyMarket && quantity > limit)) return []
      return [[id, Math.min(quantity, limit)]]
    }))
  } catch {
    return {}
  }
}

export function StoreCatalog({ catalog, retryCatalog, onCountChange, panelDecoration, cartPreviewTarget }: {
  catalog: CatalogState
  retryCatalog: () => void
  onCountChange: (count: number) => void
  panelDecoration: ReactNode
  cartPreviewTarget: HTMLDivElement | null
}) {
  const [cart, setCart] = useState<Record<string, number>>(() => isShopifyStorefront ? {} : readCart())
  const [sync, setSync] = useState<'ready' | 'loading' | 'error' | 'changed'>(isShopifyStorefront ? 'loading' : 'ready')
  const busy = useRef(false)
  const [revision, refresh] = useState(0)
  const [productSearch, setProductSearch] = useState('')
  const [category, setCategory] = useState<CatalogCategory | ''>('')
  const [productLimit, setProductLimit] = useState(productsPerPage)
  const [productJump, setProductJump] = useState('')
  const { referral, pending: referralPending } = useDemoReferral()
  const initialStorefrontAnchor = useRef(window.location.hash)

  useEffect(() => {
    if (catalog.status === 'loading') return
    const target = initialStorefrontAnchor.current
    initialStorefrontAnchor.current = ''
    if (storefrontAnchors.has(target) && window.location.hash === target) {
      document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [catalog.status])

  useEffect(() => {
    try {
      if (isShopifyStorefront && (catalog.status !== 'ready' || sync !== 'ready')) return
      const savedCart = isShopifyStorefront && catalog.status === 'ready'
        ? retainAvailableCartItems(cart, catalog)
        : cart
      localStorage.setItem(cartStorageKey, JSON.stringify(savedCart))
    } catch {
      // The cart still works for the current visit if the browser blocks storage.
    }
  }, [cart, catalog, sync])

  useEffect(() => {
    let active = true
    async function reload() {
      if (!isShopifyStorefront || busy.current || catalog.status !== 'ready') return
      busy.current = true
      setSync('loading')
      try {
        const next = await restoreMarket(shopifyCountry, () => retainAvailableCartItems(readCart(), catalog))
        if (!active) return
        if (!equalBasket(next, retainAvailableCartItems(next, catalog))) throw Error('market')
        setCart(next)
        setSync('ready')
      } catch {
        if (active) setSync('error')
      } finally {
        if (active) busy.current = false
      }
    }
    function restoreCart(event: PageTransitionEvent) {
      if (!event.persisted) return
      if (isShopifyStorefront) void reload()
      else setCart(readCart())
    }
    function onVisible() { if (!document.hidden) void reload() }
    void reload()
    window.addEventListener('pageshow', restoreCart)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      busy.current = false
      window.removeEventListener('pageshow', restoreCart)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [catalog, revision])

  const products = catalog.status === 'ready' ? catalog.products : noProducts
  useEffect(() => {
    if (catalog.status !== 'ready') return

    function revealLinkedProduct() {
      const id = window.location.hash.match(/^#producto-(\d+)$/)?.[1]
      if (!id) return
      const index = products.findIndex(({ dropi_id }) => String(dropi_id) === id)
      if (index === -1) return
      setProductSearch('')
      setCategory('')
      setProductLimit((limit) => Math.max(limit, (Math.floor(index / productsPerPage) + 1) * productsPerPage))
      setProductJump(`producto-${id}`)
    }

    const frame = requestAnimationFrame(revealLinkedProduct)
    window.addEventListener('hashchange', revealLinkedProduct)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('hashchange', revealLinkedProduct)
    }
  }, [catalog.status, products])

  useEffect(() => {
    if (!productJump) return
    const frame = requestAnimationFrame(() => {
      document.getElementById(productJump)?.scrollIntoView({ behavior: 'instant' })
      setProductJump('')
    })
    return () => cancelAnimationFrame(frame)
  }, [productJump])

  const query = normalizeSearch(productSearch)
  const matchesQuery = (name: string) => normalizeSearch(name).includes(query)
  const matchingProducts = products.filter((product) =>
    (!category || productCategory(product) === category) && matchesQuery(product.name),
  )
  const visibleProducts = matchingProducts.slice(0, productLimit)
  const combos = catalog.status === 'ready' ? catalog.combos : []
  const matchingCombos = !category || category === 'Combos'
    ? combos.filter(({ name }) => matchesQuery(name))
    : []
  const resultCount = matchingProducts.length + matchingCombos.length

  const offers = catalog.status === 'ready' ? catalog.offers : undefined
  const offerKey = (offer: StoreOffer) => offer.product_id === null ? `combo:${offer.combo_slug}` : String(offer.product_id)
  const primary = new Map(offers?.filter((offer) => offer.provider === 'dropi' && offer.channel === 'storefront').map((offer) => [offerKey(offer), offer]))
  const alternatives = (id: string) => offers?.filter((offer) => offer.channel === 'storefront' && offerKey(offer) === id && primary.get(id) !== offer) ?? []
  const available = (id: string) => cjIds.has(id) || offers === undefined || primary.has(id)
  const items: CartItem[] = [
    ...[...products, ...(!isTestMode && !isCjTestMode ? cjProducts : [])].map((product) => ({
      id: String(product.dropi_id), name: product.name, priceCents: product.reference_price_cents, products: [product],
      commissionCents: product.demo_commission_cents ?? 100,
    })),
    ...combos.map((combo) => ({ ...combo, id: `combo:${combo.slug}`, commissionCents: combo.demoCommissionCents ?? 100 })),
  ]
  const lines = items.flatMap((item) => {
    const quantity = cart[item.id] ?? 0
    return quantity > 0 && available(item.id) ? [{ item, quantity }] : []
  })
  const count = lines.reduce((total, line) => total + line.quantity, 0)
  useEffect(() => onCountChange(count), [count, onCountChange])
  const subtotal = lines.reduce((total, { item, quantity }) => total + item.priceCents * quantity, 0)
  const checkoutProducts = new Map<number, ShipmentLine>()
  for (const { item, quantity } of lines) {
    for (const product of item.products) {
      checkoutProducts.set(product.dropi_id, {
        productId: product.dropi_id,
        unitPriceCents: product.reference_price_cents,
        quantity: (checkoutProducts.get(product.dropi_id)?.quantity ?? 0) + quantity,
        warehouse: primary.get(String(product.dropi_id))?.warehouse_label ?? undefined,
      })
    }
  }
  const checkoutLines = [...checkoutProducts.values()]
  const cjLines = checkoutLines.filter(({ productId }) => cjIds.has(String(productId)))
  const localCheckoutLines = checkoutLines.filter(({ productId }) => !cjIds.has(String(productId)))
  const cjSubtotal = cjLines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0)
  const localCartLines = lines.filter(({ item }) => !cjIds.has(item.id))
  const simulatedCommission = localCartLines.reduce((sum, { item, quantity }) => sum + item.commissionCents * quantity, 0)
  const shopifyCheckout = isCartPage && !isTestMode && !isCjTestMode ? getShopifyCheckout(lines, window.location.origin, shopifyCountry) : null

  function canAdd(id: string | number, quantities = cart) {
    const units = quantities[id] ?? 0
    return units < productQuantityLimit(id) &&
      (!cjShopifyMarket || Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0) < maxCjCheckoutQuantity)
  }

  async function changeQuantity(id: string | number, change: number) {
    if (isShopifyStorefront) {
      if (busy.current || sync !== 'ready' || (change > 0 && !canAdd(id))) return
      const next = { ...cart, [id]: (cart[id] ?? 0) + change }
      if (next[id] <= 0) delete next[id]
      busy.current = true
      setSync('loading')
      try {
        setCart(await reconcile(shopifyCountry, cart, next))
        setSync('ready')
      } catch {
        setSync('changed')
      } finally { busy.current = false }
      return
    }
    setCart((current) => {
      if (change > 0 && !canAdd(id, current)) return current
      const quantity = Math.max(0, (current[id] ?? 0) + change)
      const next = { ...current }
      if (quantity > 0) next[id] = quantity
      else delete next[id]
      return next
    })
  }

  const cartStatus = sync === 'ready' ? null : sync === 'loading'
    ? <p role="status">Sincronizando carrito…</p>
    : <div role="alert"><p>{sync === 'changed' ? 'El carrito o el stock cambió. Actualiza antes de continuar.' : 'No se pudo verificar el carrito de Shopify.'}</p>
      <button type="button" className="button button-outline" onClick={() => refresh(n => n + 1)}>Actualizar carrito</button>
      <a className="button button-outline" href="/cart">Revisar en Shopify</a></div>
  return <>
    {!isCartPage && <>
    <section className="products-section page-width" id="productos" aria-labelledby="products-title">
      <div className="eyebrow">{isCjTestMode ? 'CJdropshipping · Catálogo de pruebas' : isShopifyStorefront ? 'Protección solar · SOLARA' : 'Protección solar · Demo de hackatón'}</div>
      <h2 id="products-title" data-reveal>Catálogo.</h2>
      {isShopifyStorefront && <ShippingCountry returnTo="/#productos" busy={sync === 'loading'} />}
      {cartStatus}
      {showDemoExtras && <p><a className="store-cart-link" data-sound="nav" href="#tiendas">Ver accesorios de SHEIN y Temu</a> <a className="store-cart-link" data-sound="nav" href="#protectores-coreanos">Ver protectores solares coreanos</a></p>}
      {catalog.status === 'loading' && <p role="status">Cargando catálogo…</p>}
      {catalog.status === 'error' && <div role="status">
        <p>No pudimos cargar el catálogo.</p>
        <button type="button" className="button button-outline button-small" onClick={retryCatalog}>Reintentar</button>
      </div>}
      {catalog.status === 'ready' && products.length === 0 && <p role="status">Por ahora no hay productos publicados.</p>}
      {products.length > 0 && <div className="catalog-search">
        <label>Buscar en el catálogo
          <input type="search" placeholder="Gafas, sombrero, protector solar…"
            value={productSearch} onChange={(event) => {
              setProductSearch(event.target.value)
              setProductLimit(productsPerPage)
            }} />
        </label>
        <div role="group" aria-label="Categorías del catálogo" className="catalog-categories">
          {(['', ...catalogCategories] as const).map((name) => <button type="button" key={name || 'all'}
            className="catalog-category" aria-pressed={name === category} data-sound="nav"
            onClick={() => {
              setCategory(name)
              setProductLimit(productsPerPage)
            }}>{name || 'Todos'}</button>)}
        </div>
        <span role="status">{resultCount} {resultCount === 1 ? 'resultado' : 'resultados'}</span>
      </div>}
      {(query || category) && resultCount === 0 && <p>No encontramos productos con esos filtros.</p>}
      {(visibleProducts.length > 0 || matchingCombos.length > 0) && <>
        <div className="sun-panel catalog-sun-panel" data-reveal>
          {panelDecoration}
          <div className="store-product-grid">
            {visibleProducts.map((product, order) => <article id={`producto-${product.dropi_id}`} className="product-card store-preview-card instrument-frame" key={product.dropi_id} data-reveal style={{ '--reveal-delay': `${order % 3 * 65}ms` } as React.CSSProperties}>
              <FrameTrim />
              <ProductGallery name={product.name} urls={product.image_urls} cutout={product.spf === null || product.image_urls.some((url) => url.startsWith('/products/') && url.endsWith('.webp'))} />
              <div className="product-info">
                <div className="product-meta">
                  <span>{isTestMode || isCjTestMode ? 'Pruebas' : productCategory(product)}</span>
                  {product.spf !== null && <span className="product-fps">FPS <strong>{product.spf}</strong></span>}
                  {!isShopifyStorefront && <span>{isCjTestMode ? 'CJdropshipping' : offers === undefined || primary.has(String(product.dropi_id))
                    ? `Dropi #${primary.get(String(product.dropi_id))?.supplier_sku ?? product.dropi_id}`
                    : 'Sin oferta directa'}</span>}
                </div>
                <h3>{product.name}</h3>
                <p>{product.package_size} · {isShopifyStorefront ? (cjShopifyMarket ? 'Precio en USD' : priceNote) : 'Precio referencial en USD'}</p>
                {product.description && <p>{product.description}</p>}
                <div className="product-buy">
                  <strong>{usd.format(product.reference_price_cents / 100)}</strong>
                  <button type="button" className="button button-dark button-small"
                    data-sound="cart-add"
                    aria-label={`Agregar ${product.name} al carrito`}
                    onClick={() => changeQuantity(product.dropi_id, 1)}
                    disabled={sync !== 'ready' || !available(String(product.dropi_id)) || !canAdd(product.dropi_id)}>Agregar al carrito</button>
                </div>
                {showDemoExtras && <BackupOffers offers={alternatives(String(product.dropi_id))} />}
              </div>
            </article>)}
            {matchingCombos.map((combo) => <article className="product-card store-preview-card instrument-frame" key={combo.slug} data-reveal>
              <FrameTrim />
              <div className="store-combo-gallery">
                {combo.products.map((product) => <ProductGallery key={product.dropi_id} name={product.name} urls={product.image_urls} cutout />)}
              </div>
              <div className="product-info">
                <div className="product-meta"><span>Combo</span>{!isShopifyStorefront && <span>{available(`combo:${combo.slug}`) ? 'Dropi' : 'Sin oferta directa'}</span>}</div>
                <h3>{combo.name}</h3>
                <p>{combo.description}</p>
                <div className="product-buy">
                  <div><strong>{usd.format(combo.priceCents / 100)}</strong> <span>más envío</span></div>
                  <button type="button" className="button button-dark button-small"
                    data-sound="cart-add"
                    aria-label={`Agregar ${combo.name.toLocaleLowerCase('es')} al carrito`}
                    onClick={() => changeQuantity(`combo:${combo.slug}`, 1)}
                    disabled={sync !== 'ready' || !available(`combo:${combo.slug}`) || !canAdd(`combo:${combo.slug}`)}>
                    Agregar combo
                  </button>
                </div>
                {showDemoExtras && <BackupOffers offers={alternatives(`combo:${combo.slug}`)} />}
              </div>
            </article>)}
          </div>
        </div>
        {visibleProducts.length < matchingProducts.length && <button type="button" className="button button-outline catalog-more" data-sound="nav"
          onClick={() => setProductLimit((limit) => limit + productsPerPage)}>
          Ver más productos <span>({visibleProducts.length} de {matchingProducts.length})</span>
        </button>}
        <a className="store-cart-link" href={cartHref()}>Ver carrito ({count})</a>
      </>}
    </section>

    {showDemoExtras && <KoreanSunCatalog />}

    {showDemoExtras && <section className="products-section page-width" id="referidos" aria-labelledby="international-products-title">
      <h2 id="international-products-title" data-reveal>Accesorios con envío internacional.</h2>
      <p className="commerce-note" data-reveal="lower">{isShopifyStorefront ? 'Consulta el stock y el flete en cada tienda.' : 'Prueba el carrito con una visera y una gorra juntas a Nueva York (10001) o Madrid (28001). Para los demás accesorios, consulta stock y flete por país en la ficha de CJ.'}</p>
      <div className="store-product-grid">
        {cjProducts.map((product) => <article id={`producto-${product.dropi_id}`} className="product-card store-preview-card instrument-frame" key={product.dropi_id} data-reveal>
          <FrameTrim />
          <ProductGallery name={product.name} urls={product.image_urls} cutout />
          <div className="product-info">
            <h3>{product.name}</h3>
            <p>{product.package_size}</p>
            <p>{product.description}</p>
            <div className="product-buy">
              <strong>{usd.format(product.reference_price_cents / 100)}</strong>
              <button type="button" className="button button-dark button-small" data-sound="cart-add"
                aria-label={`Agregar ${product.name} al carrito`} onClick={() => changeQuantity(product.dropi_id, 1)}
                disabled={(cart[product.dropi_id] ?? 0) >= maxPreviewQuantity}>Agregar al carrito</button>
            </div>
          </div>
        </article>)}
        {accessoryOffers.filter(({ provider }) => provider === 'cj').map(({ id, title, description, image, href }) =>
          <article id={id} className="product-card store-preview-card instrument-frame" key={id} data-reveal>
            <FrameTrim />
            {image && <ProductGallery name={title} urls={[image]} cutout />}
            <div className="product-info">
              <h3>{title}</h3>
              <p>{description}</p>
              <p className="commerce-note">Flete por confirmar según destino</p>
              <a className="button button-outline button-small" href={href} target="_blank" rel="noreferrer"
                aria-label={'Ver ' + title + ' en CJdropshipping'}>Ver en CJdropshipping</a>
            </div>
          </article>)}
      </div>
      <a className="store-cart-link" href={cartHref()} data-sound="nav">Ver carrito ({count})</a>
    </section>}

    {showDemoExtras && <PartnerProducts />}

    {showDemoExtras && <CourierComparison />}
    {cartPreviewTarget && createPortal(<div className="mini-cart instrument-frame">
      <FrameTrim />
      <strong>Su carrito</strong>
      {catalog.status === 'loading' ? <p>Consultando su carrito…</p>
        : catalog.status === 'error' ? <p>El catálogo no está disponible.</p>
        : count === 0 ? <p>Su carrito está vacío.</p>
        : <>
          <ul>
            {lines.slice(0, 4).map(({ item, quantity }) => <li key={item.id}>
              <ProductGallery name={item.products[0].name} urls={item.products[0].image_urls.slice(0, 1)} cutout />
              <span>{quantity} × {item.name}</span>
              <strong>{usd.format(item.priceCents * quantity / 100)}</strong>
            </li>)}
          </ul>
          {lines.length > 4 && <p>{lines.length - 4} {lines.length === 5 ? 'ficha más' : 'fichas más'}</p>}
          <p className="mini-cart-total">Subtotal <strong>{usd.format(subtotal / 100)}</strong></p>
        </>}
      <a href={cartHref()} data-sound="nav" className="button button-dark button-small">Ver carrito y pedido</a>
    </div>, cartPreviewTarget)}
    </>}

    {isCartPage && <section className="buy-section page-width cart-page" id="comprar" aria-labelledby="cart-title">
      <a className="store-cart-link" href={storeHref("#productos")} data-sound="nav">Volver a productos</a>
      <h2 id="cart-title" data-reveal>Su carrito.</h2>
      {isShopifyStorefront && <ShippingCountry returnTo="/?vista=carrito#comprar" busy={sync === 'loading'} />}
      {cartStatus}
      <div className="buy-list instrument-frame" data-reveal>
        <FrameTrim />
        {lines.map(({ item, quantity }) => <article className="store-cart-row" key={item.id}>
          <div className="store-cart-item">
            <div className="store-cart-thumbs">
              {item.products.map((product) => <ProductGallery key={product.dropi_id} name={product.name} urls={product.image_urls.slice(0, 1)} cutout />)}
            </div>
            <div className="store-cart-description">
              <strong>{item.name}</strong>
              <span>{usd.format(item.priceCents / 100)} por unidad</span>
            </div>
          </div>
          <div className="store-quantity" role="group" aria-label={`Cantidad de ${item.name}`}>
            <button type="button" className="button button-outline button-small" data-sound="cart-remove" onClick={() => changeQuantity(item.id, -1)} disabled={sync !== 'ready'} aria-label="Quitar una unidad">−</button>
            <strong aria-label={`${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`}>{quantity}</strong>
            <button type="button" className="button button-outline button-small" data-sound="cart-add" onClick={() => changeQuantity(item.id, 1)} disabled={sync !== 'ready' || !canAdd(item.id)} aria-label="Agregar una unidad">+</button>
          </div>
        </article>)}
        <div className="shipping" role="status">
          {catalog.status === 'ready' ? <>
            <span>{count ? `${isShopifyStorefront ? 'Subtotal' : 'Subtotal referencial'} · ${count} ${count === 1 ? 'unidad' : 'unidades'}` : 'Su carrito está vacío.'}</span>
            <strong>{usd.format(subtotal / 100)}</strong>
          </> : <span>{catalog.status === 'loading' ? 'Comprobando su carrito…' : 'El carrito depende de un catálogo disponible.'}</span>}
        </div>
      </div>
      <p className="commerce-note">{isCjTestMode
        ? 'Los precios de los productos son costos de referencia de CJ en USD.'
        : isShopifyStorefront ? 'Shopify verifica las cantidades antes del pago.' : 'El carrito se guarda en este navegador.'}</p>
      {sync === 'ready' && shopifyCheckout?.hasLinkedProducts && <section className="trade-box instrument-frame" data-reveal="lower" aria-labelledby="shopify-checkout-title">
        <FrameTrim />
        <h3 id="shopify-checkout-title">Checkout de Shopify</h3>
        {shopifyCheckout.href ? <>
          <p>Shopify confirma el total y el envío de los productos vinculados.</p>
          <a className="button button-dark button-small" href={isShopifyStorefront ? checkoutForMarket(shopifyCountry, shopifyCheckout.href) : shopifyCheckout.href} data-sound="nav"
            onClick={async e => {
              if (!isShopifyStorefront) return
              e.preventDefault()
              const destination = e.currentTarget.href
              if (busy.current) return
              busy.current = true
              setSync('loading')
              try {
                if (!equalBasket(await reconcile(shopifyCountry), cart)) throw Error('changed')
                window.location.assign(destination)
              } catch { setSync('changed') }
              finally { busy.current = false }
            }}>Continuar al pago</a>
        </> : <div role="status">
          {shopifyCheckout.pending.length > 0 && <p>Para continuar con el pago, retire del carrito los productos que aún no están a la venta: {shopifyCheckout.pending.join(', ')}.</p>}
          {shopifyCheckout.quantityLimits.length > 0 && <p>Puede comprar hasta {cjShopifyMarket ? `${maxCjCheckoutQuantity} accesorios en total por envío` : `${maxCheckoutQuantity} unidades de cada producto, contando las que incluye cada combo`}: {shopifyCheckout.quantityLimits.join(', ')}.</p>}
        </div>}
      </section>}
      {showDemoExtras && <p><a className="button button-outline button-small" data-sound="nav" href={storeHref("#couriers")}>Comparar couriers Miami → Ecuador</a></p>}
      {showDemoExtras && <p><a className="store-cart-link" data-sound="nav" href={storeHref("#referidos")}>Ver accesorios con envío internacional</a></p>}
      {localCartLines.length > 0 && cjLines.length > 0 && <p className="commerce-note">Tu carrito tiene dos envíos. Revisa el subtotal y el flete de cada envío por separado.</p>}
      {CjDestinationCheckout && (isCjTestMode || cjLines.length > 0) && <Suspense fallback={<p role="status">Cargando cotización de CJ…</p>}>
        <CjDestinationCheckout lines={cjLines} subtotal={cjSubtotal} />
      </Suspense>}
      {TestCheckout && subtotal > 0 && <Suspense fallback={<p role="status">Cargando checkout de pruebas…</p>}>
        <TestCheckout key={JSON.stringify(checkoutLines)} lines={checkoutLines} subtotalCents={subtotal} />
      </Suspense>}
      {!cjShopifyMarket && !isTestMode && !isCjTestMode && (localCartLines.length > 0 || cjLines.length === 0) && <DemoTrade itemsLabel={localCartLines.map(({ item, quantity }) => `${quantity} × ${item.name}`).join(' · ')}
        shipmentLines={localCheckoutLines} subtotal={subtotal - cjSubtotal} commissionCents={simulatedCommission}
        shopifyShippingCents={shopifyCheckout?.shippingCents}
        referral={referral} referralPending={referralPending} />}
    </section>}
  </>
}
