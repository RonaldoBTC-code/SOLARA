const storefront = document.getElementById('root')?.dataset
export const isShopifyStorefront = import.meta.env.MODE === 'shopify' || storefront?.shopifyAssets !== undefined
export const shopifyCatalogUrl = storefront?.shopifyCatalog
export const shopifyCountry = storefront?.shopifyCountry ?? ''
export const shopifyCountries: { code: string; name: string }[] =
  JSON.parse(document.getElementById('solara-shopify-countries')?.textContent || '[]')

export const shopifyStock: Readonly<Record<string, number>> =
  JSON.parse(document.getElementById('solara-shopify-stock')?.textContent || '{}')

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

// Las rutas del catálogo son locales ("/products/x.webp") o https. Cualquier otro esquema
// (data:, javascript:, http:) se descarta para que un dato manipulado no llegue al <img>.
export function storefrontAsset(path: string) {
  if (path.startsWith('//')) return ''
  if (!path.startsWith('/')) return isHttpsUrl(path) ? path : ''
  if (storefront?.shopifyAssets) {
    return new URL(storefront.shopifyAssets + path.split('/').pop(), document.baseURI).href
  }
  return storefront?.assetOrigin ? new URL(path, storefront.assetOrigin).href : path
}
