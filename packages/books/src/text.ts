import type { Currency } from './bill.ts'
import type { Decimal } from './decimal.ts'

/** An amount inside a sentence: «957.75 ل.س», «2,000 ل.س», «20 دولار». */
export function spokenAmount(amount: Decimal, currency: Currency): string {
  const [whole, fraction] = amount.toAmount().split('.')
  const grouped = whole!.replace(/\B(?=(\d{3})+$)/g, ',')
  return `${grouped}${fraction === '00' ? '' : `.${fraction}`} ${currency === 'SYP' ? 'ل.س' : 'دولار'}`
}

/**
 * A WhatsApp number in international form, or null if it cannot be one. A Syrian mobile number
 * starting with 09 becomes +9639.
 */
export function readWhatsApp(text: string): string | null {
  const compact = text.replace(/[\s\-()]/g, '')
  const number = compact.replace(/^09(?=\d{8}$)/, '+9639').replace(/^00/, '+')
  return /^\+[1-9]\d{7,14}$/.test(number) ? number : null
}
