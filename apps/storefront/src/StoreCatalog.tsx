import { useState } from 'react'

const product = {
  dropiId: 40580,
  name: 'Protector solar Disaar FPS 50',
  spf: 50,
  size: '50 g',
  referencePriceCents: 1800,
}

const usd = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' })
const maxPreviewQuantity = 10

export function StoreCatalog() {
  const [quantity, setQuantity] = useState(0)
  const unitPrice = usd.format(product.referencePriceCents / 100)
  const subtotal = usd.format(product.referencePriceCents * quantity / 100)

  function addUnit() {
    setQuantity((current) => Math.min(maxPreviewQuantity, current + 1))
  }

  return <>
    <section className="products-section page-width" id="productos" aria-labelledby="products-title">
      <div className="eyebrow">Protección solar</div>
      <h2 id="products-title">Explora el catálogo.</h2>
      <article className="product-card store-preview-card">
        <div className="product-meta"><span>Vista previa</span><span>Dropi #{product.dropiId}</span></div>
        <div className="spf"><span>FPS</span><strong>{product.spf}</strong></div>
        <h3>{product.name}</h3>
        <p>{product.size} · Precio referencial en USD</p>
        <div className="product-buy">
          <strong>{unitPrice}</strong>
          <button type="button" className="button button-dark button-small" onClick={addUnit} disabled={quantity === maxPreviewQuantity}>Agregar al carrito</button>
        </div>
        <a className="store-cart-link" href="#comprar">Ver carrito ({quantity})</a>
      </article>
    </section>

    <section className="buy-section page-width" id="comprar" aria-labelledby="cart-title">
      <div className="eyebrow">Vista previa</div>
      <h2 id="cart-title">Tu carrito.</h2>
      <div className="buy-list">
        {quantity > 0 ? <article className="store-cart-row">
          <div><strong>{product.name}</strong><span>{unitPrice} por unidad</span></div>
          <div className="store-quantity" role="group" aria-label="Cantidad">
            <button type="button" className="button button-outline button-small" onClick={() => setQuantity((current) => Math.max(0, current - 1))} aria-label="Quitar una unidad">−</button>
            <strong aria-label={`${quantity} unidades`}>{quantity}</strong>
            <button type="button" className="button button-outline button-small" onClick={addUnit} disabled={quantity === maxPreviewQuantity} aria-label="Agregar una unidad">+</button>
          </div>
        </article> : null}
        <div className="shipping" role="status">
          <span>{quantity ? `Subtotal referencial · ${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}` : 'Tu carrito está vacío.'}</span>
          <strong>{subtotal}</strong>
        </div>
      </div>
      <p className="commerce-note">Los pedidos aún están cerrados. El precio final, el stock y el envío se confirmarán antes de habilitar la compra.</p>
    </section>
  </>
}
