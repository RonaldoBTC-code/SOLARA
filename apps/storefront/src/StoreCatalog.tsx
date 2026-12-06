import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { ProductGallery } from './ProductGallery'
import { FrameTrim } from './FrameTrim'
import type { CatalogState, StoreProduct } from './lib/catalog'
import { isTestMode } from './lib/store-catalog'

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const maxPreviewQuantity = 10
const cartStorageKey = isTestMode ? 'solara.test-cart.v1' : 'solara.preview-cart.v1'
const TestCheckout = import.meta.env.DEV && isTestMode ? lazy(() => import('./TestCheckout')) : null

type CartItem = { id: string; name: string; priceCents: number; products: readonly StoreProduct[] }

function readCart(): Record<string, number> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(cartStorageKey) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
      /^(?:[1-9]\d{0,9}|combo:[a-z0-9-]{1,60})$/.test(id) &&
      typeof quantity === 'number' && Number.isInteger(quantity) &&
      quantity > 0 && quantity <= maxPreviewQuantity,
    ))
  } catch {
    return {}
  }
}

export function StoreCatalog({ catalog, retryCatalog, onCountChange, panelDecoration }: {
  catalog: CatalogState
  retryCatalog: () => void
  onCountChange: (count: number) => void
  panelDecoration: ReactNode
}) {
  const [cart, setCart] = useState(readCart)

  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cart))
    } catch {
      // The cart still works for the current visit if the browser blocks storage.
    }
  }, [cart])

  const products = catalog.status === 'ready' ? catalog.products : []
  const combos = catalog.status === 'ready' ? catalog.combos : []
  const items: CartItem[] = [
    ...products.map((product) => ({
      id: String(product.dropi_id), name: product.name, priceCents: product.reference_price_cents, products: [product],
    })),
    ...combos.map((combo) => ({ ...combo, id: `combo:${combo.slug}` })),
  ]
  const lines = items.flatMap((item) => {
    const quantity = cart[item.id] ?? 0
    return quantity > 0 ? [{ item, quantity }] : []
  })
  const count = lines.reduce((total, line) => total + line.quantity, 0)
  useEffect(() => onCountChange(count), [count, onCountChange])
  const subtotal = lines.reduce((total, { item, quantity }) => total + item.priceCents * quantity, 0)
  const checkoutProducts = new Map<number, { productId: number; unitPriceCents: number; quantity: number }>()
  if (import.meta.env.DEV && isTestMode) {
    for (const { item, quantity } of lines) {
      for (const product of item.products) {
        checkoutProducts.set(product.dropi_id, {
          productId: product.dropi_id,
          unitPriceCents: product.reference_price_cents,
          quantity: (checkoutProducts.get(product.dropi_id)?.quantity ?? 0) + quantity,
        })
      }
    }
  }
  const checkoutLines = [...checkoutProducts.values()]

  function changeQuantity(id: string | number, change: number) {
    setCart((current) => {
      const quantity = Math.min(maxPreviewQuantity, Math.max(0, (current[id] ?? 0) + change))
      const next = { ...current }
      if (quantity > 0) next[id] = quantity
      else delete next[id]
      return next
    })
  }

  return <>
    <section className="products-section page-width" id="productos" aria-labelledby="products-title">
      <div className="eyebrow">Protección solar · Demo de hackatón</div>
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
            {products.map((product, order) => <article id={`producto-${product.dropi_id}`} className="product-card store-preview-card instrument-frame" key={product.dropi_id} data-reveal style={{ '--reveal-delay': `${order % 3 * 65}ms` } as React.CSSProperties}>
              <FrameTrim />
              <ProductGallery name={product.name} urls={product.image_urls} cutout={product.spf === null} />
              <div className="product-info">
                <div className="product-meta">
                  <span>{isTestMode ? 'Pruebas' : 'Vista previa'}</span>
                  {product.spf !== null && <span className="product-fps">FPS <strong>{product.spf}</strong></span>}
                  <span>Dropi #{product.dropi_id}</span>
                </div>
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
            {combos.map((combo) => <article className="product-card store-preview-card instrument-frame" key={combo.slug} data-reveal>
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
                    aria-label={`Agregar ${combo.name.toLocaleLowerCase('es')} al carrito`}
                    onClick={() => changeQuantity(`combo:${combo.slug}`, 1)}
                    disabled={cart[`combo:${combo.slug}`] === maxPreviewQuantity}>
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
        {lines.map(({ item, quantity }) => <article className="store-cart-row" key={item.id}>
          <div><strong>{item.name}</strong><span>{usd.format(item.priceCents / 100)} por unidad</span></div>
          <div className="store-quantity" role="group" aria-label={`Cantidad de ${item.name}`}>
            <button type="button" className="button button-outline button-small" data-sound="cart-remove" onClick={() => changeQuantity(item.id, -1)} aria-label="Quitar una unidad">−</button>
            <strong aria-label={`${quantity} unidades`}>{quantity}</strong>
            <button type="button" className="button button-outline button-small" data-sound="cart-add" onClick={() => changeQuantity(item.id, 1)} disabled={quantity === maxPreviewQuantity} aria-label="Agregar una unidad">+</button>
          </div>
        </article>)}
        <div className="shipping" role="status">
          {catalog.status === 'ready' ? <>
            <span>{count ? `Subtotal referencial · ${count} ${count === 1 ? 'unidad' : 'unidades'}` : 'Tu carrito está vacío.'}</span>
            <strong>{usd.format(subtotal / 100)}</strong>
          </> : <span>{catalog.status === 'loading' ? 'Comprobando tu carrito…' : 'El carrito depende de un catálogo disponible.'}</span>}
        </div>
      </div>
      <p className="commerce-note">Carrito de demostración. Agregar productos no crea pedidos ni realiza cobros.</p>
      {TestCheckout && subtotal > 0 && <Suspense fallback={<p role="status">Cargando checkout de pruebas…</p>}>
        <TestCheckout key={JSON.stringify(checkoutLines)} lines={checkoutLines} subtotalCents={subtotal} />
      </Suspense>}
    </section>
  </>
}
