import { cjNewYorkQuote, getCjTestQuote } from './cj-test-catalog.ts'
import type { CheckoutCartLine } from './dropi-test-shipping.ts'

export const cjMadridQuote = {
  zip: '28001',
  cents: 665,
  carrier: 'CJPacket Ordinary I',
  days: '5–12 días',
  date: '6 dic. 2026',
} as const

export function getCjSpainQuote(lines: readonly CheckoutCartLine[], zip: string) {
  if (zip.trim() !== cjMadridQuote.zip || !getCjTestQuote(lines, cjNewYorkQuote.zip)) return undefined
  return cjMadridQuote
}
