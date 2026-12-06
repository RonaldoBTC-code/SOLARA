import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { ProductGallery } from './ProductGallery'
import { FrameTrim } from './FrameTrim'
import { loadCatalog, type StoreProduct } from './lib/catalog'
import type { StoreCombo } from './lib/catalog-collection'

type ReadyCatalog = { products: StoreProduct[]; combos: StoreCombo[] }
type CatalogState =
  | { status: 'loading' | 'error' }
  | ({ status: 'ready' } & ReadyCatalog)

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const maxPreviewQuantity = 10
const isTestMode = import.meta.env.DEV && new URLSearchParams(window.location.search).get('checkout') === 'pruebas'
const cartStorageKey = isTestMode ? 'solara.test-cart.v1' : 'solara.preview-cart.v1'
const TestCheckout = isTestMode ? lazy(() => import('./TestCheckout')) : null

async function loadStoreCatalog(signal: AbortSignal): Promise<ReadyCatalog> {
  const { testCatalog, accessoryProducts, storeCombos } = await import('./lib/catalog-collection')
  if (isTestMode) return { products: testCatalog, combos: storeCombos }

  const products = await loadCatalog(signal).catch(() => null)
  const accessoryIds = new Set(accessoryProducts.map(({ dropi_id }) => dropi_id))
  const baseProducts = products ?? testCatalog.filter(({ dropi_id }) => !accessoryIds.has(dropi_id))
  return {
    products: [...baseProducts.filter(({ dropi_id }) => !accessoryIds.has(dropi_id)), ...accessoryProducts],
    combos: storeCombos,
  }
}

function readCart(): Record<number, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}

    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
      /^[1-9]\d{0,9}$/.test(id) &&
      typeof quantity === 'number' && Number.isInteger(quantity) &&
      quantity > 0 && quantity <= maxPreviewQuantity,
    ))
  } catch {
    return {}
  }
}

export function StoreCatalog({ onCountChange, panelDecoration }: {
  onCountChange: (count: number) => void
  panelDecoration: ReactNode
}) {
  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [cart, setCart] = useState(readCart)

  useEffect(() => {
    const controller = new AbortController()
    void loadStoreCatalog(controller.signal).then((result) => {
      if (controller.signal.aborted) return
      setCatalog({ status: 'ready', ...result })
    }).catch(() => {
      if (!controller.signal.aborted) setCatalog({ status: 'error' })
    })

    return () => controller.abort()
  }, [attempt])

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart))
    } catch {
      return
    }
  }, [cart])

  const products = catalog.status === 'ready' ? catalog.products : []
  const combos = catalog.status === 'ready' ? catalog.combos ?? [] : []
  const cartProducts = new Map(products.map((product) => [product.dropi_id, product]))
  for (const combo of combos) {
    for (const product of combo.products) cartProducts.set(product.dropi_id, product)
  }
  const lines = Array.from(cartProducts.values()).flatMap((product) => {
    const quantity = cart[product.dropi_id] ?? 0
    return quantity > 0 ? [{ product, quantity }] : []
  })
  const count = lines.reduce((total, line) => total + line.quantity, 0)
  useEffect(() => onCountChange(count), [count, onCountChange])
  const subtotal = lines.reduce((total, { product, quantity }) => total + product.reference_price_cents * quantity, 0)
  const checkoutLines = lines.map(({ product, quantity }) => ({
    productId: product.dropi_id,
    unitPriceCents: product.reference_price_cents,
    quantity,
  }))

  function changeQuantity(productId: number, change: number) {
    setCart((current) => {
      const quantity = Math.min(maxPreviewQuantity, Math.max(0, (current[productId] ?? 0) + change))
      const next = { ...current }
      if (quantity > 0) next[productId] = quantity
      else delete next[productId]
      return next
    })
  }

  function addCombo(combo: StoreCombo) {
    setCart((current) => {
      if (combo.products.some((product) => current[product.dropi_id] >= maxPreviewQuantity)) return current

      const next = { ...current }
      for (const product of combo.products) {
        next[product.dropi_id] = (next[product.dropi_id] ?? 0) + 1
      }
      return next
    })
  }

  function retryCatalog() {
    setCatalog({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  return <>
    <section className="products-section page-width" id="productos" aria-labelledby="products-title">
      <div className="eyebrow">Protección solar</div>
      <h2 id="products-title" data-reveal>Catálogo.</h2>
      {catalog.status === 'loading' && <p role="status">Cargando catálogo…</p>}
      {catalog.status === 'error' && <div role="status">
        <p>No pudimos cargar el catálogo.</p>
        <button type="button" className="button button-outline button-small" onClick={retryCatalog}>Reintentar</button>
      </div>}
      {catalog.status === 'ready' && products.length === 0 && <p role="status">Por ahora no hay productos publicados.</p>}
      {products.length > 0 && <>
        <div className="sun-panel" data-reveal>
          {panelDecoration}
          <div className="store-product-grid">
            {products.map((product, order) => <article className="product-card store-preview-card instrument-frame" key={product.dropi_id} data-reveal style={{ '--reveal-delay': `${order % 3 * 80}ms` } as React.CSSProperties}>
              <FrameTrim />
              <ProductGallery name={product.name} urls={product.image_urls} cutout={product.spf === null} />
              <div className="product-info">
                <div className="product-meta"><span>{isTestMode ? 'Pruebas' : 'Vista previa'}</span><span>Dropi #{product.dropi_id}</span></div>
                {product.spf !== null && <div className="spf"><span>FPS</span><strong>{product.spf}</strong></div>}
                <h3>{product.name}</h3>
                <p>{product.package_size} · Precio referencial en USD</p>
                {product.description && <p>{product.description}</p>}
                <div className="product-buy">
                  <strong>{usd.format(product.reference_price_cents / 100)}</strong>
                  <button type="button" className="button button-dark button-small"
                    data-sound="cart-add"
                    aria-label={`Agregar ${product.name} al carrito`}
                    onClick={() => changeQuantity(product.dropi_id, 1)}
                    disabled={cart[product.dropi_id] === maxPreviewQuantity}>Agregar al carrito</button>
                </div>
              </div>
            </article>)}
            {combos.map((combo) => <article className="product-card store-preview-card instrument-frame" key={combo.name} data-reveal>
              <FrameTrim />
              <div className="store-combo-gallery">
                {combo.products.map((product) => <ProductGallery key={product.dropi_id} name={product.name} urls={product.image_urls} cutout />)}
              </div>
              <div className="product-info">
                <div className="product-meta"><span>Combo</span></div>
                <h3>{combo.name}</h3>
                <p>{combo.description}</p>
                <div className="product-buy">
                  <div><strong>{usd.format(combo.priceCents / 100)}</strong> <span>más envío</span></div>
                  <button type="button" className="button button-dark button-small"
                    data-sound="cart-add"
                    onClick={() => addCombo(combo)}
                    disabled={combo.products.some((product) => cart[product.dropi_id] >= maxPreviewQuantity)}>
                    Agregar combo
                  </button>
                </div>
              </div>
            </article>)}
          </div>
        </div>
        <a className="store-cart-link" href="#comprar">Ver carrito ({count})</a>
      </>}
    </section>

    <section className="buy-section page-width" id="comprar" aria-labelledby="cart-title">
      <div className="eyebrow">Vista previa</div>
      <h2 id="cart-title" data-reveal>Tu carrito.</h2>
      <div className="buy-list instrument-frame" data-reveal>
        <FrameTrim />
        {lines.map(({ product, quantity }) => <article className="store-cart-row" key={product.dropi_id}>
          <div><strong>{product.name}</strong><span>{usd.format(product.reference_price_cents / 100)} por unidad</span></div>
          <div className="store-quantity" role="group" aria-label={`Cantidad de ${product.name}`}>
            <button type="button" className="button button-outline button-small" data-sound="cart-remove" onClick={() => changeQuantity(product.dropi_id, -1)} aria-label="Quitar una unidad">−</button>
            <strong aria-label={`${quantity} unidades`}>{quantity}</strong>
            <button type="button" className="button button-outline button-small" data-sound="cart-add" onClick={() => changeQuantity(product.dropi_id, 1)} disabled={quantity === maxPreviewQuantity} aria-label="Agregar una unidad">+</button>
          </div>
        </article>)}
        <div className="shipping" role="status">
          {catalog.status === 'ready' ? <>
            <span>{count ? `Subtotal referencial · ${count} ${count === 1 ? 'unidad' : 'unidades'}` : 'Tu carrito está vacío.'}</span>
            <strong>{usd.format(subtotal / 100)}</strong>
          </> : <span>{catalog.status === 'loading' ? 'Comprobando tu carrito…' : 'El carrito depende de un catálogo disponible.'}</span>}
        </div>
      </div>
      <p className="commerce-note">Los pedidos aún están cerrados. El precio final, el stock y el envío se confirmarán antes de habilitar la compra.</p>
      {TestCheckout && subtotal > 0 && <Suspense fallback={<p role="status">Cargando checkout de pruebas…</p>}>
        <TestCheckout key={JSON.stringify(checkoutLines)} lines={checkoutLines} subtotalCents={subtotal} />
      </Suspense>}
    </section>
  </>
}
