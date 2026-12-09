const storefrontUrl = new URL(window.location.href)
export const isCartPage = storefrontUrl.searchParams.get('vista') === 'carrito' || storefrontUrl.hash === '#comprar'

export function storeHref(hash: string) {
  const url = new URL(storefrontUrl)
  url.searchParams.delete('vista')
  url.hash = hash
  return url.pathname + url.search + url.hash
}

export function cartHref() {
  const url = new URL(storefrontUrl)
  url.searchParams.set('vista', 'carrito')
  url.hash = 'comprar'
  return url.pathname + url.search + url.hash
}
