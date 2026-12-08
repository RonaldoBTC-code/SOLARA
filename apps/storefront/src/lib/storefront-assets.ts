const storefront = document.getElementById('root')?.dataset
export const isShopifyStorefront = import.meta.env.MODE === 'shopify' || storefront?.shopifyAssets !== undefined
export const shopifyCatalogUrl = storefront?.shopifyCatalog

export function storefrontAsset(path: string) {
  if (!path.startsWith('/') || path.startsWith('//')) return path
  if (storefront?.shopifyAssets) {
    return new URL(storefront.shopifyAssets + path.split('/').pop(), document.baseURI).href
  }
  return storefront?.assetOrigin ? new URL(path, storefront.assetOrigin).href : path
}
