const dropi = 'https://api.dropi.ec/integrations'
const productId = 148108
const declaredPrice = 20
const destinations = {
  quito: { id: 802, name: 'QUITO', cod_dane: '201001001001' },
  guayaquil: { id: 732, name: 'GUAYAQUIL', cod_dane: '201001002001' },
  cuenca: { id: 876, name: 'CUENCA', cod_dane: '201001003011' },
}

function unavailable(res, stage, httpStatus, reason) {
  console.warn('Dropi quote unavailable', { stage, httpStatus, reason })
  return res.status(502).json({ status: 'unavailable' })
}

async function upstreamError(res, stage, response) {
  let reason
  if (response.status === 401 || response.status === 403) {
    const data = await response.json().catch(() => null)
    // Log the classification without storing the provider response.
    reason = data?.message === 'Access denied' && typeof data.ip === 'string'
      ? 'egress-ip-denied' : 'authorization-rejected'
  }
  return unavailable(res, stage, response.status, reason)
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ status: 'unavailable' })
  }

  const city = req.query.city
  if (typeof city !== 'string' || !Object.hasOwn(destinations, city)) {
    return res.status(400).json({ status: 'unavailable' })
  }

  const key = process.env.DROPI_INTEGRATION_KEY?.trim()
  if (!key) return res.status(503).json({ status: 'unavailable' })

  const headers = { accept: 'application/json', 'dropi-integration-key': key }
  const signal = AbortSignal.timeout(8000)
  try {
    const productResponse = await fetch(`${dropi}/products/v2/${productId}`, {
      headers, signal, redirect: 'error',
    })
    if (!productResponse.ok) return upstreamError(res, 'product', productResponse)
    const { isSuccess, objects: product } = await productResponse.json()
    if (isSuccess !== true || Number(product?.id) !== productId) {
      return unavailable(res, 'product-response')
    }
    const weight = Number(product.weight)
    if (Number(product.stock) === 0 && product.stock != null) {
      return res.status(200).json({ status: 'out-of-stock' })
    }
    if (!Number.isFinite(weight) || weight <= 0) {
      return unavailable(res, 'product-weight')
    }

    const response = await fetch(`${dropi}/orders/cotizaEnvioTransportadoraV2`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      signal,
      redirect: 'error',
      body: JSON.stringify({
        ciudad_destino: destinations[city],
        products: [{ id: productId, price: declaredPrice, quantity: 1, weight, type: 'SIMPLE' }],
        EnvioConCobro: 'false',
        amount: declaredPrice,
        dir: 'Cotización de demostración por ciudad',
        destination_name: 'SOLARA Demo',
        destination_phone: '0000000000',
      }),
    })
    if (!response.ok) return upstreamError(res, 'quote', response)
    const result = await response.json()
    if (result.isSuccess !== true || !Array.isArray(result.objects)) {
      return unavailable(res, 'quote-response')
    }
    const rates = result.objects.flatMap((rate) => {
      const rawPrice = rate?.objects?.precioEnvio
      const price = Number(rawPrice)
      const carrier = rate?.transportadora?.trim()
      if (rate?.error || typeof carrier !== 'string' || !carrier ||
          (typeof rawPrice !== 'number' && (typeof rawPrice !== 'string' || !rawPrice.trim())) ||
          !Number.isFinite(price) || price < 0 || !Number.isSafeInteger(Math.round(price * 100))) return []
      return [{ carrier, cents: Math.round(price * 100) }]
    }).sort((first, second) => first.cents - second.cents)

    if (!rates.length) return res.status(200).json({ status: 'no-quote' })
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=30')
    return res.status(200).json({ status: 'quoted', ...rates[0] })
  } catch {
    return unavailable(res, 'request')
  }
}
