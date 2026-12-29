import * as fc from 'fast-check'
import { Decimal, lineTotal, proposedRounding, settle, sum, type BillInput, type Currency } from '../src/index.ts'

export const d = Decimal.of

type Short = Partial<Omit<BillInput, 'lines'>> & { lines: [quantity: string, unitPrice: string][] }

/** A complete bill from the few things a test cares about. */
export function bill({ lines, ...rest }: Short): BillInput {
  const paid = rest.paid ?? { SYP: '0', USD: '0' }
  const dollars = rest.currency === 'USD' || paid.USD !== '0'
  return {
    id: '00000000-0000-4000-8000-000000000001',
    device: 1,
    serial: 1,
    madeAt: '2026-12-29T07:00:00.000Z',
    date: '2026-12-29',
    customerId: '00000000-0000-4000-8000-0000000000c1',
    currency: 'SYP',
    rate: null,
    rounding: null,
    dollarWarning: dollars ? { textFrom: '2026-12-16', shownAt: '2026-12-29T06:59:00.000Z' } : null,
    corrects: null,
    ...rest,
    paid,
    lines: lines.map(([quantity, unitPrice]) => ({ itemId: '00000000-0000-4000-8000-0000000000a1', quantity, unitPrice })),
  }
}

/** Random decimals as text, with up to `places` decimals. */
export function decimals(max: bigint, places: number, min = 1n) {
  return fc.tuple(fc.bigInt({ min, max }), fc.integer({ min: 0, max: places })).map(([units, scale]) =>
    d(units.toString()).dividedBy(d('1' + '0'.repeat(scale)), scale).toString())
}

/**
 * Bills that can be saved, weighted towards what goes wrong: both currencies, amounts just around the
 * rounding limit, and payments that do not convert evenly.
 */
export const savableBills: fc.Arbitrary<BillInput> = fc
  .record({
    currency: fc.constantFrom<Currency>('SYP', 'USD'),
    rate: decimals(20_000n, 4),
    lines: fc.array(fc.tuple(decimals(500n, 3), decimals(15_000n, 4)), { minLength: 1, maxLength: 6 }),
    dollarsPercent: fc.bigInt({ min: 0n, max: 110n }),
    leave: fc.oneof(fc.constant('0'), decimals(1100n, 2, -1100n), decimals(500_000n, 2)),
    agrees: fc.boolean(),
  })
  .map(({ currency, rate, lines, dollarsPercent, leave, agrees }) => {
    const total = sum(lines.map(([q, p]) => lineTotal(d(q), d(p))))
    // Pay a share in dollars, then the rest in pounds, leaving about `leave` open.
    const inDollars = currency === 'USD' ? total : total.dividedBy(d(rate), 2)
    const usd = inDollars.times(d(dollarsPercent.toString())).dividedBy(d('100'), 2)
    const open = settle(total, currency, d(rate), { SYP: Decimal.zero, USD: usd })!.difference.minus(d(leave))
    const inPounds = (currency === 'USD' ? open.times(d(rate)) : open).rounded(2)
    const syp = inPounds.isNegative() ? Decimal.zero : inPounds
    const { difference } = settle(total, currency, d(rate), { SYP: syp, USD: usd })!
    const offer = proposedRounding(difference, currency)
    const rounding = offer && (agrees || difference.isNegative()) ? offer.toString() : null
    return bill({ currency, rate, lines, paid: { SYP: syp.toString(), USD: usd.toString() }, rounding, dollarWarning: { textFrom: '2026-12-16', shownAt: '2026-12-29T06:59:00.000Z' } })
  })
  .filter((b) => {
    const total = sum(b.lines.map((l) => lineTotal(d(l.quantity), d(l.unitPrice))))
    const { difference } = settle(total, b.currency, d(b.rate!), { SYP: d(b.paid.SYP), USD: d(b.paid.USD) })!
    return b.lines.every((l) => !lineTotal(d(l.quantity), d(l.unitPrice)).isZero()) && (!difference.isNegative() || b.rounding !== null)
  })
