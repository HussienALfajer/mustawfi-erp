import { isDay, dayInSyria, type Day } from './days.ts'
import { Decimal } from './decimal.ts'
import { spokenAmount } from './text.ts'

// The rules of a bill, in one place for the server and every device. Behaviour and examples:
// docs/specs/S0-walking-skeleton.md.

export type Currency = 'SYP' | 'USD'

export const accounts = {
  'cash-syp': 'صندوق الليرة',
  'cash-usd': 'صندوق الدولار',
  customers: 'الزبائن',
  sales: 'المبيعات',
  rounding: 'فروقات التقريب',
} as const
export type Account = keyof typeof accounts

/** What the user entered. Decimals are text; the screen may hold unfinished ones. */
export interface BillInput {
  id: string
  /** Together the bill's number: see `billNumber`. */
  device: number // not money: a device number
  serial: number // not money: a serial number
  /** The moment of saving by the device's clock. */
  madeAt: string
  date: Day
  /** null is «زبون نقدي», who cannot owe money. */
  customerId: string | null
  currency: Currency
  /** Pounds for one dollar. null when none is known and none is needed. */
  rate: string | null
  lines: { itemId: string; quantity: string; unitPrice: string }[]
  paid: Record<Currency, string>
  /** What the user agreed to close as rounding, in the bill's currency: positive is a discount, negative an addition. */
  rounding: string | null
  /** Which text of the warning about dollars the user saw, and when. */
  dollarWarning: { textFrom: Day; shownAt: string } | null
  /** The bill that this one replaces. */
  corrects: { billId: string; reason: string } | null
}

export interface EntryLine {
  account: Account
  /** Only on the customers account. */
  customerId: string | null
  side: 'debit' | 'credit'
  currency: Currency
  /** The original amount, in `currency`. Always positive: `side` gives the direction. */
  amount: string
  rate: string
  /** The amount in pounds. */
  base: string
}

export interface BillResult {
  lineTotals: string[]
  /** These three are in the bill's currency, and total = paid + rounding + remainder. */
  total: string
  paid: string
  remainder: string
  entry: EntryLine[]
}

export interface Problem {
  code: string
  /** The path of the field to mark, such as `lines.0.quantity`. */
  field: string
  message: string
}

export type BillAnswer =
  /** `bill` is the input, `writtenOneWay`. */
  | { problems: []; bill: BillInput; result: BillResult }
  | { problems: Problem[]; bill: null; result: null }

export function billNumber(bill: { device: number; serial: number }): string { // not money: parts of a number
  return `${bill.device}-${String(bill.serial).padStart(4, '0')}`
}

const roundingLimit: Record<Currency, Decimal> = { SYP: Decimal.of('10'), USD: Decimal.of('0.10') }

/** The item's price in the bill's currency, up to 4 decimals. null when a rate is needed and there is none. */
export function proposeUnitPrice(item: { price: Decimal; currency: Currency }, billCurrency: Currency, rate: Decimal | null): Decimal | null {
  if (item.currency === billCurrency) return item.price
  if (!rate) return null
  return billCurrency === 'SYP' ? item.price.times(rate).rounded(4) : item.price.dividedBy(rate, 4)
}

export function lineTotal(quantity: Decimal, unitPrice: Decimal): Decimal {
  return quantity.times(unitPrice).rounded(2)
}

/**
 * What was paid, in the bill's currency, and what is left: a negative difference was paid in excess.
 * null when a rate is needed and there is none.
 */
export function settle(total: Decimal, currency: Currency, rate: Decimal | null, paid: Record<Currency, Decimal>): { paid: Decimal; difference: Decimal } | null {
  const other = paid[currency === 'SYP' ? 'USD' : 'SYP']
  if (!other.isZero() && !rate) return null
  const converted = other.isZero() ? other : currency === 'SYP' ? other.times(rate!).rounded(2) : other.dividedBy(rate!, 2)
  const all = paid[currency].plus(converted)
  return { paid: all, difference: total.minus(all) }
}

/** The difference if it is small enough to offer closing it, else null. Only the user's yes applies it. */
export function proposedRounding(difference: Decimal, currency: Currency): Decimal | null {
  return !difference.isZero() && difference.absolute().isLessThan(roundingLimit[currency]) ? difference : null
}

/** Checks a bill and calculates its totals and its entry, or says everything that is wrong with it. */
export function calculateBill(input: BillInput): BillAnswer {
  const problems: Problem[] = []
  const problem = (code: string, field: string, message: string) => void problems.push({ code, field, message })

  const read = (text: string, places: number, field: string): Decimal | null => { // not money: count of decimals
    const value = Decimal.read(text.trim())
    if (!value) problem('not-a-number', field, text.trim() ? 'هذه القيمة ليست رقمًا صحيحًا.' : 'أدخل هذه القيمة.')
    else if (value.scale > places) problem('too-many-decimals', field, `أقصى عدد للمنازل العشرية هنا ${places}.`)
    else if (tooLarge(value)) problem('too-large', field, tooLargeMessage)
    else return value
    return null
  }
  const readPositive = (text: string, places: number, field: string): Decimal | null => { // not money: count of decimals
    const value = read(text, places, field)
    if (!value || value.isPositive()) return value
    problem('not-positive', field, 'يجب أن تكون القيمة أكبر من الصفر.')
    return null
  }

  const madeOn = dayInSyria(new Date(input.madeAt))
  if (!isDay(input.date)) problem('no-date', 'date', 'أدخل تاريخًا صحيحًا.')
  else if (input.date > madeOn) problem('future-date', 'date', 'لا يمكن حفظ فاتورة بتاريخ لاحق لتاريخ اليوم.')
  else if (input.corrects && input.date !== madeOn) problem('correction-date', 'date', 'تاريخ التصحيح أو الإلغاء هو يوم إجرائه نفسه.')

  const rate = input.rate === null ? null : readPositive(input.rate, 4, 'rate')

  if (!input.lines.length) problem('no-lines', 'lines', 'أضف مادة واحدة على الأقل.')
  const lines = input.lines.map((line, i) => {
    const quantity = readPositive(line.quantity, 3, `lines.${i}.quantity`)
    const unitPrice = readPositive(line.unitPrice, 4, `lines.${i}.unitPrice`)
    const total = quantity && unitPrice && lineTotal(quantity, unitPrice)
    if (total?.isZero()) problem('zero-line', `lines.${i}.unitPrice`, 'مجموع هذا السطر 0.00. زد الكمية أو السعر.')
    return { itemId: line.itemId, quantity, unitPrice, total }
  })

  const paid = { SYP: read(input.paid.SYP, 2, 'paid.SYP'), USD: read(input.paid.USD, 2, 'paid.USD') }
  for (const currency of ['SYP', 'USD'] as const) {
    if (paid[currency]?.isNegative()) problem('negative-payment', `paid.${currency}`, 'لا يمكن أن يكون المدفوع أقل من الصفر.')
  }

  const usesDollars = input.currency === 'USD' || paid.USD?.isPositive()
  if (usesDollars && input.rate === null) problem('no-rate', 'rate', 'لا يوجد سعر صرف. أدخل سعر الدولار أولًا.')
  if (usesDollars && !input.dollarWarning) problem('no-dollar-warning', 'currency', 'يجب عرض التنبيه الخاص بالبيع بالدولار قبل الحفظ.')

  const rounding = input.rounding === null ? null : read(input.rounding, 2, 'rounding')
  if (problems.length) return { problems, bill: null, result: null }

  // From here on every value is present and well formed.
  const complete = lines as { itemId: string; quantity: Decimal; unitPrice: Decimal; total: Decimal }[]
  const payments = paid as Record<Currency, Decimal>
  const total = sum(complete.map((line) => line.total))
  const settled = settle(total, input.currency, rate, payments)!
  const remainder = settled.difference.minus(rounding ?? Decimal.zero)

  if (rounding && !proposedRounding(settled.difference, input.currency)?.equals(rounding)) {
    problem('rounding-differs', 'rounding', 'مبلغ التقريب لا يطابق الفرق الحالي. راجع المدفوع ثم أعد المحاولة.')
  } else if (remainder.isNegative()) {
    problem('overpaid', 'paid', `المدفوع أكبر من الفاتورة بـ ${spokenAmount(remainder.absolute(), input.currency)}. أدخل المبلغ بعد إعادة الباقي للزبون.`)
  } else if (remainder.isPositive() && input.customerId === null) {
    problem('unnamed-debt', 'customerId', 'الزبون النقدي لا يُسجَّل عليه دين. اختر زبونًا بالاسم أو أكمل الدفع.')
  }
  const { entry, balanced } = buildEntry(input, rate, payments, rounding ?? Decimal.zero, remainder, total)
  if ([total, ...balanced].some(tooLarge)) problem('too-large', 'lines', tooLargeMessage)
  if (problems.length) return { problems, bill: null, result: null }

  return {
    problems: [],
    bill: writtenOneWay(input),
    result: {
      lineTotals: complete.map((l) => l.total.toAmount()),
      total: total.toAmount(),
      paid: settled.paid.toAmount(),
      remainder: remainder.toAmount(),
      entry,
    },
  }
}

/**
 * The same bill with every value written in one way, so that two copies can be compared. It applies
 * no rules, so a bill saved under older rules can still be recognised.
 */
export function writtenOneWay(bill: BillInput): BillInput {
  const short = (text: string) => Decimal.read(text.trim())?.toString() ?? text
  const amount = (text: string) => {
    const value = Decimal.read(text.trim())
    return value && value.scale <= 2 ? value.toAmount() : text
  }
  const moment = (text: string) => new Date(text).toISOString()
  return {
    ...bill,
    madeAt: moment(bill.madeAt),
    rate: bill.rate && short(bill.rate),
    lines: bill.lines.map((l) => ({ itemId: l.itemId, quantity: short(l.quantity), unitPrice: short(l.unitPrice) })),
    paid: { SYP: amount(bill.paid.SYP), USD: amount(bill.paid.USD) },
    rounding: bill.rounding && amount(bill.rounding),
    dollarWarning: bill.dollarWarning && { ...bill.dollarWarning, shownAt: moment(bill.dollarWarning.shownAt) },
  }
}

/** The entry of the bill, and its sum of debits and of credits in pounds. */
function buildEntry(input: BillInput, rate: Decimal | null, paid: Record<Currency, Decimal>, rounding: Decimal, remainder: Decimal, total: Decimal) {
  const entry: EntryLine[] = []
  const one = Decimal.of('1')
  let debits = Decimal.zero
  let credits = Decimal.zero

  const add = (account: Account, side: EntryLine['side'], currency: Currency, amount: Decimal) => {
    if (amount.isZero()) return
    const lineRate = currency === 'SYP' ? one : rate!
    const base = amount.times(lineRate).rounded(2)
    if (side === 'debit') debits = debits.plus(base)
    else credits = credits.plus(base)
    entry.push({
      account,
      customerId: account === 'customers' ? input.customerId : null,
      side,
      currency,
      amount: amount.toAmount(),
      rate: lineRate.toString(),
      base: base.toAmount(),
    })
  }

  add('cash-syp', 'debit', 'SYP', paid.SYP)
  add('cash-usd', 'debit', 'USD', paid.USD)
  if (!remainder.isNegative()) add('customers', 'debit', input.currency, remainder)
  add('rounding', rounding.isNegative() ? 'credit' : 'debit', input.currency, rounding.absolute())
  add('sales', 'credit', input.currency, total)
  // What conversion to pounds left over gets a line of its own and is never hidden in another.
  const difference = debits.minus(credits)
  add('rounding', difference.isNegative() ? 'debit' : 'credit', 'SYP', difference.absolute())
  return { entry, balanced: [debits, credits] }
}

/** The entry that undoes another: the same lines, amounts and rates with the sides exchanged. */
export function reverseEntry(entry: EntryLine[]): EntryLine[] {
  return entry.map((line) => ({ ...line, side: line.side === 'debit' ? 'credit' : 'debit' }))
}

export function sum(values: Decimal[]): Decimal {
  return values.reduce((a, b) => a.plus(b), Decimal.zero)
}

// Twelve digits before the point. Excel keeps 15 in all, and part 4 exports to it.
const limit = Decimal.of('1000000000000')
const tooLargeMessage = 'هذا الرقم أكبر من المسموح.'
export function tooLarge(value: Decimal): boolean {
  return !value.absolute().isLessThan(limit)
}
