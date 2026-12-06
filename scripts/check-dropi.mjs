const productId = process.argv[2] ?? '40580'
const integrationKey = process.env.DROPI_INTEGRATION_KEY?.trim()

async function checkProduct() {
  if (!/^[1-9]\d{0,14}$/.test(productId)) {
    throw new Error('Usa un identificador numérico de producto Dropi.')
  }
  if (!integrationKey) {
    throw new Error('Configura DROPI_INTEGRATION_KEY en el entorno local.')
  }

  const response = await fetch(`https://api.dropi.ec/integrations/products/v2/${productId}`, {
    headers: { accept: 'application/json', 'dropi-integration-key': integrationKey },
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    throw new Error(`Dropi Ecuador devolvió HTTP ${response.status}.`)
  }

  const result = await response.json()
  if (result?.isSuccess !== true || String(result.objects?.id) !== productId) {
    throw new Error('La API no confirmó el producto solicitado.')
  }

  console.log(`Dropi Ecuador confirmó el producto ${productId}.`)
}

try {
  await checkProduct()
} catch (error) {
  const message = error instanceof SyntaxError ? 'Dropi devolvió una respuesta que no es JSON.'
    : error instanceof TypeError ? 'No se pudo conectar con Dropi Ecuador.'
    : error.name === 'TimeoutError' ? 'Dropi Ecuador agotó el tiempo de espera.'
    : error.message
  console.error(message)
  process.exitCode = 1
}
