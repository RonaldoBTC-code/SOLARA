export type TestPaymentMethod = 'usd' | 'usdc'
export type TestPaymentOutcome = 'approved' | 'declined'

export function getTestCharge(amountCents: number, method: TestPaymentMethod) {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
    throw new RangeError('El total de prueba debe ser un entero positivo en centavos.')
  }

  const isUsd = method === 'usd'
  return {
    currency: isUsd ? 'USD' : 'USDC',
    decimals: isUsd ? 2 : 6,
    minorUnits: BigInt(amountCents) * (isUsd ? 1n : 10_000n),
  } as const
}

export function simulateTestPayment(
  amountCents: number,
  method: TestPaymentMethod,
  outcome: TestPaymentOutcome,
) {
  return { ...getTestCharge(amountCents, method), outcome }
}
