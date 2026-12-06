const sandboxOrigin = 'https://test-api.dropi.co'
const ordersPath = '/integrations/orders/myorders'
const integrationKey = process.env.DROPI_TEST_INTEGRATION_KEY?.trim()

function positiveInteger(value, name) {
  if (!/^[1-9]\d{0,14}$/.test(String(value))) {
    throw new Error(`${name} debe ser un entero positivo.`)
  }
  return Number(value)
}

async function request(path, method = 'GET', payload) {
  const response = await fetch(`${sandboxOrigin}${path}`, {
    method,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'dropi-integration-key': integrationKey,
    },
    body: payload === undefined ? undefined : JSON.stringify(payload),
    redirect: 'error',
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) {
    throw new Error(`Sandbox Dropi: ${method} ${path} devolvió HTTP ${response.status}.`)
  }
  return response.json()
}

async function run() {
  const args = process.argv.slice(2)
  const submit = args.length === 1 && args[0] === '--submit'
  if (args.length && !submit) throw new Error('El único argumento admitido es --submit.')
  if (!integrationKey) throw new Error('Falta DROPI_TEST_INTEGRATION_KEY del sandbox.')

  const productId = positiveInteger(process.env.DROPI_TEST_PRODUCT_ID, 'DROPI_TEST_PRODUCT_ID')
  const cityId = positiveInteger(process.env.DROPI_TEST_CITY_ID, 'DROPI_TEST_CITY_ID')
  const priceCents = positiveInteger(process.env.DROPI_TEST_PRICE_CENTS, 'DROPI_TEST_PRICE_CENTS')
  const phone = process.env.DROPI_TEST_PHONE?.trim()
  if (!phone || !/^\+?\d{7,15}$/.test(phone)) {
    throw new Error('Configura el teléfono de prueba indicado por Dropi en DROPI_TEST_PHONE.')
  }

  const product = await request(`/integrations/products/v2/${productId}`)
  if (product?.isSuccess !== true || String(product.objects?.id) !== String(productId)) {
    throw new Error('El sandbox no confirmó el producto de prueba.')
  }
  if (!submit) {
    console.log(`Sandbox Dropi confirmó el producto ${productId}. Prevalidación concluida.`)
    return
  }

  let orderId
  try {
    const result = await request(ordersPath, 'POST', {
      client_name: 'SOLARA Sandbox',
      client_phone: phone,
      client_address: 'Dirección sintética SOLARA Sandbox',
      city_id: cityId,
      products: [{ product_id: productId, quantity: 1, price: priceCents / 100 }],
      observations: 'PRUEBA SOLARA SANDBOX',
    })
    if (result?.isSuccess !== true) throw new Error('El sandbox no confirmó la creación.')
    orderId = positiveInteger(result.order_id, 'ID de la orden')
  } catch (error) {
    console.error('La creación quedó sin confirmar. Revisa el sandbox antes de volver a enviar el pedido.')
    throw error
  }

  console.log(`Orden de sandbox creada: ${orderId}.`)
  const order = await request(`${ordersPath}/${orderId}`)
  if (String(order?.id) !== String(orderId)) {
    throw new Error(`El sandbox no confirmó la lectura de la orden ${orderId}.`)
  }
  console.log(`Orden de sandbox verificada: ${orderId}.`)
}

try {
  await run()
} catch (error) {
  const message = error instanceof SyntaxError ? 'El sandbox devolvió una respuesta que no es JSON.'
    : error instanceof TypeError ? 'No se pudo conectar con el sandbox Dropi.'
    : error.name === 'TimeoutError' ? 'El sandbox Dropi agotó el tiempo de espera.'
    : error.message
  console.error(message)
  process.exitCode = 1
}
