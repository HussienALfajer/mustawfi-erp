import { isDay, type BillInput, type BillResult } from '@mustawfi/books'
import { z } from 'zod'

// The form of each request. Every amount is text: a JSON number is refused, because it has already
// passed through a binary fraction. What the values mean is checked by @mustawfi/books.

const id = z.uuid().toLowerCase()
// PostgreSQL cannot store a zero character, and half a surrogate pair would come back changed.
const text = (max: number) => z.string().max(max).regex(/^[^\0\p{Surrogate}]*$/u) // not money: a length
const name = text(200).trim()
const decimal = z.string().max(60)
const day = z.string().refine(isDay)
// Written in one way, to the millisecond, as a browser does and as it is compared later.
const moment = z.iso.datetime().refine((text) => isDay(text.slice(0, 10))).transform((text) => new Date(text).toISOString())
const currency = z.enum(['SYP', 'USD'])
const wholeNumber = z.int32().positive()

export const signInShape = z.strictObject({
  username: text(100),
  password: text(200),
  // Too many are cut off and not refused, or a device could lock itself out.
  previousTokens: z.array(z.string().regex(/^[\w-]{43}$/)).transform((tokens) => tokens.slice(0, 100)),
})

/** In whose name something was made, next to the thing itself. */
export const authorShape = z.looseObject({ userId: id })
/** Any moment: a clock can be wrong by decades. */
export const clockShape = z.iso.datetime()

export const customerShape = z.strictObject({ id, name, whatsapp: text(40).nullable(), madeAt: moment })
export const itemShape = z.strictObject({ id, name, unit: name, price: decimal, currency, madeAt: moment })
export const rateShape = z.strictObject({ id, date: day, rate: decimal, madeAt: moment })

const billShape = z.strictObject({
  id,
  device: wholeNumber,
  serial: wholeNumber,
  madeAt: moment,
  date: day,
  customerId: id.nullable(),
  currency,
  rate: decimal.nullable(),
  lines: z.array(z.strictObject({ itemId: id, quantity: decimal, unitPrice: decimal })).max(500),
  paid: z.strictObject({ SYP: decimal, USD: decimal }),
  rounding: decimal.nullable(),
  dollarWarning: z.strictObject({ textFrom: day, shownAt: moment }).nullable(),
  corrects: z.strictObject({ billId: id, reason: text(500).trim() }).nullable(),
}) satisfies z.ZodType<BillInput>

const resultShape = z.strictObject({
  lineTotals: z.array(decimal).max(500),
  total: decimal,
  paid: decimal,
  remainder: decimal,
  entry: z.array(z.strictObject({
    account: z.enum(['cash-syp', 'cash-usd', 'customers', 'sales', 'rounding']),
    customerId: id.nullable(),
    side: z.enum(['debit', 'credit']),
    currency,
    amount: decimal,
    rate: decimal,
    base: decimal,
  })).max(10),
}) satisfies z.ZodType<BillResult>

/** The bill with what the device calculated, so that a difference is noticed and not overwritten. */
export const savedBillShape = z.strictObject({ bill: billShape, result: resultShape })

export const cancellationShape = z.strictObject({ id, billId: id, date: day, reason: text(500).trim(), madeAt: moment })
