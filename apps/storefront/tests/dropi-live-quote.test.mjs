import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler from '../api/dropi-quote.js'

async function request(city, method = 'GET') {
  const result = { headers: {} }
  await handler({ method, query: { city } }, {
    setHeader(name, value) { result.headers[name] = value },
    status(code) { result.code = code; return this },
    json(body) { result.body = body },
  })
  return result
}

test('quotes only the fixed duo and exposes the cheapest available rate for each supported city', async (t) => {
  const original = process.env.DROPI_INTEGRATION_KEY
  process.env.DROPI_INTEGRATION_KEY = 'test-credential'
  t.after(() => {
    if (original === undefined) delete process.env.DROPI_INTEGRATION_KEY
    else process.env.DROPI_INTEGRATION_KEY = original
  })
  const cities = { quito: [802, 3.45], guayaquil: [732, 5.06], cuenca: [876, 5.06] }
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers['dropi-integration-key'], 'test-credential')
    if (url === 'https://api.dropi.ec/integrations/products/v2/148108') {
      assert.equal(options.method, undefined)
      return Response.json({ isSuccess: true, objects: { id: 148108, weight: 0.2, stock: 36 } })
    }
    assert.equal(url, 'https://api.dropi.ec/integrations/orders/cotizaEnvioTransportadoraV2')
    assert.equal(options.method, 'POST')
    const body = JSON.parse(options.body)
    assert.deepEqual(body.products, [{ id: 148108, price: 20, quantity: 1, weight: 0.2, type: 'SIMPLE' }])
    assert.equal(body.amount, 20)
    assert.equal(body.EnvioConCobro, 'false')
    const rate = Object.values(cities).find(([id]) => id === body.ciudad_destino.id)?.[1]
    assert.ok(rate)
    return Response.json({ isSuccess: true, objects: [
      { transportadora: 'SERVIENTREGA', objects: { precioEnvio: rate + 0.09 } },
      { transportadora: 'VELOCES', error: 'Sin cobertura', objects: { precioEnvio: null } },
      { transportadora: 'GINTRACOM', objects: { precioEnvio: String(rate) } },
    ] })
  })

  for (const [city, [, value]] of Object.entries(cities)) {
    const result = await request(city)
    assert.equal(result.code, 200)
    assert.deepEqual(result.body, { status: 'quoted', carrier: 'GINTRACOM', cents: Math.round(value * 100) })
  }
  assert.equal((await request('galapagos')).code, 400)
  assert.equal((await request('quito', 'POST')).code, 405)
  assert.equal(fetch.mock.callCount(), 6)
})

test('keeps the demo available without a Vercel credential', async (t) => {
  const original = process.env.DROPI_INTEGRATION_KEY
  delete process.env.DROPI_INTEGRATION_KEY
  t.after(() => {
    if (original !== undefined) process.env.DROPI_INTEGRATION_KEY = original
  })
  const result = await request('quito')
  assert.equal(result.code, 503)
  assert.deepEqual(result.body, { status: 'unavailable' })
})
test('keeps provider authorization details out of the public response and logs only a classification', async (t) => {
  const original = process.env.DROPI_INTEGRATION_KEY
  process.env.DROPI_INTEGRATION_KEY = 'test-credential'
  t.after(() => {
    if (original === undefined) delete process.env.DROPI_INTEGRATION_KEY
    else process.env.DROPI_INTEGRATION_KEY = original
  })
  const warning = t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    message: 'Access denied',
    ip: '192.0.2.10',
    detail: 'private provider detail',
  }, { status: 401 }))

  const result = await request('quito')
  assert.equal(result.code, 502)
  assert.deepEqual(result.body, { status: 'unavailable' })
  assert.deepEqual(warning.mock.calls[0].arguments, [
    'Dropi quote unavailable',
    { stage: 'product', httpStatus: 401, reason: 'egress-ip-denied' },
  ])
})
