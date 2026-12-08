import { useEffect, useState } from 'react'
import { loadCatalog, type CatalogState } from './catalog'
import { cjTestCatalog } from './cj-test-catalog'
import { isShopifyStorefront } from './storefront-assets'

const checkoutMode = new URLSearchParams(window.location.search).get('checkout')
export const isTestMode = import.meta.env.DEV && checkoutMode === 'pruebas'
export const isCjTestMode = !isShopifyStorefront && checkoutMode === 'cj'

export function useStoreCatalog() {
  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
    async function load() {
      if (isCjTestMode) return cjTestCatalog
      if (import.meta.env.DEV && isTestMode) {
        const { testCatalog, storeCombos } = await import('./catalog-collection')
        return { products: testCatalog, combos: storeCombos }
      }
      return loadCatalog(signal)
    }

    void load().then((result) => {
      if (!controller.signal.aborted) setCatalog({ status: 'ready', ...result })
    }).catch(() => {
      if (!controller.signal.aborted) setCatalog({ status: 'error' })
    })
    return () => controller.abort()
  }, [attempt])

  return {
    catalog,
    retryCatalog() {
      setCatalog({ status: 'loading' })
      setAttempt((current) => current + 1)
    },
  }
}
