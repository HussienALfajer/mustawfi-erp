import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateBill, dayInSyria, Decimal, isDay, proposeUnitPrice, readWhatsApp, spokenAmount, type BillInput } from '../src/index.ts'
import { bill, d } from './bills.ts'

const e2 = { rate: '121.50', lines: [['10', '504.225']] as [string, string][] }

function refused(input: BillInput, code: string, field: string, message?: string) {
  const { problems, result } = calculateBill(input)
  assert.equal(result, null)
  const found = problems.find((p) => p.code === code && p.field === field)
  assert.ok(found, `expected ${code} on ${field}, got ${JSON.stringify(problems)}`)
  if (message) assert.equal(found.message, message)
}

test('paid more than the bill is refused with the amount to give back', () => {
  refused(bill({ ...e2, paid: { SYP: '6000', USD: '0' } }), 'overpaid', 'paid',
    'المدفوع أكبر من الفاتورة بـ 957.75 ل.س. أدخل المبلغ بعد إعادة الباقي للزبون.')
  refused(bill({ ...e2, paid: { SYP: '5045', USD: '0' } }), 'overpaid', 'paid') // a small excess that nobody agreed to close
})

test('the unnamed customer cannot owe money but can pay in full or close a rounding', () => {
  refused(bill({ ...e2, customerId: null }), 'unnamed-debt', 'customerId',
    'الزبون النقدي لا يُسجَّل عليه دين. اختر زبونًا بالاسم أو أكمل الدفع.')
  refused(bill({ ...e2, customerId: null, paid: { SYP: '5040', USD: '0' } }), 'unnamed-debt', 'customerId')
  assert.ok(calculateBill(bill({ ...e2, customerId: null, paid: { SYP: '5040', USD: '0' }, rounding: '2.25' })).result)
  assert.ok(calculateBill(bill({ ...e2, customerId: null, paid: { SYP: '5042.25', USD: '0' } })).result)
})

test('a small remainder that is declined stays as a debt', () => {
  assert.equal(calculateBill(bill({ ...e2, paid: { SYP: '5040', USD: '0' } })).result!.remainder, '2.25')
})

test('S0-e: rounding is applied only for the exact difference and only below the limit', () => {
  refused(bill({ ...e2, paid: { SYP: '5032.25', USD: '0' }, rounding: '10' }), 'rounding-differs', 'rounding')
  refused(bill({ ...e2, paid: { SYP: '5040', USD: '0' }, rounding: '2.24' }), 'rounding-differs', 'rounding')
  refused(bill({ ...e2, paid: { SYP: '5042.25', USD: '0' }, rounding: '0' }), 'rounding-differs', 'rounding')
  refused(bill({ ...e2, paid: { SYP: '5045', USD: '0' }, rounding: '2.75' }), 'rounding-differs', 'rounding')
  const dollars = { currency: 'USD', rate: '121.50', lines: [['10', '4.15']] as [string, string][] } as const
  refused(bill({ ...dollars, paid: { SYP: '0', USD: '41.40' }, rounding: '0.10' }), 'rounding-differs', 'rounding')
  assert.ok(calculateBill(bill({ ...dollars, paid: { SYP: '0', USD: '41.41' }, rounding: '0.09' })).result)
})

test('a conversion without a rate is refused; a bill wholly in pounds needs none', () => {
  refused(bill({ currency: 'USD', lines: [['1', '4']] }), 'no-rate', 'rate', 'لا يوجد سعر صرف. أدخل سعر الدولار أولًا.')
  refused(bill({ lines: [['1', '500']], paid: { SYP: '0', USD: '1' } }), 'no-rate', 'rate')
  assert.ok(calculateBill(bill({ lines: [['1', '500']] })).result)
  assert.equal(proposeUnitPrice({ price: d('4.15'), currency: 'USD' }, 'SYP', null), null)
})

test('an item priced in pounds gets a dollar price on a dollar bill, up to 4 decimals', () => {
  assert.equal(proposeUnitPrice({ price: d('500'), currency: 'SYP' }, 'USD', d('121.50'))!.toString(), '4.1152') // 4.11522...
  assert.equal(proposeUnitPrice({ price: d('500'), currency: 'SYP' }, 'USD', d('125'))!.toString(), '4')
  assert.equal(proposeUnitPrice({ price: d('4.15'), currency: 'USD' }, 'USD', null)!.toString(), '4.15')
})

test('dollars need the warning, on the bill or in the payment (D17)', () => {
  refused(bill({ currency: 'USD', rate: '125', lines: [['1', '4']], dollarWarning: null }), 'no-dollar-warning', 'currency')
  refused(bill({ ...e2, paid: { SYP: '0', USD: '1' }, dollarWarning: null }), 'no-dollar-warning', 'currency')
})

test('missing and impossible values are refused on their own field', () => {
  refused(bill({ lines: [] }), 'no-lines', 'lines')
  refused(bill({ lines: [['1', '5'], ['', '5']] }), 'not-a-number', 'lines.1.quantity')
  refused(bill({ lines: [['0', '5']] }), 'not-positive', 'lines.0.quantity')
  refused(bill({ lines: [['1', '-5']] }), 'not-positive', 'lines.0.unitPrice')
  refused(bill({ lines: [['0.001', '1']] }), 'zero-line', 'lines.0.unitPrice')
  refused(bill({ lines: [['1.0001', '1']] }), 'too-many-decimals', 'lines.0.quantity')
  refused(bill({ lines: [['1', '1.00001']] }), 'too-many-decimals', 'lines.0.unitPrice')
  refused(bill({ lines: [['1', '5']], paid: { SYP: '-1', USD: '0' } }), 'negative-payment', 'paid.SYP')
  refused(bill({ lines: [['1', '5']], rate: '0' }), 'not-positive', 'rate')
  refused(bill({ lines: [['1000000000000', '1']] }), 'too-large', 'lines.0.quantity')
  refused(bill({ lines: [['999999999999', '2']] }), 'too-large', 'lines')
  refused(bill({ currency: 'USD', rate: '1000', lines: [['999999999999', '1']] }), 'too-large', 'lines') // only in pounds
})

test('an earlier date is allowed, a later one is not, and a correction is dated on its own day', () => {
  const lines: [string, string][] = [['1', '5']]
  assert.ok(calculateBill(bill({ lines, date: '2026-01-31' })).result)
  refused(bill({ lines, date: '2026-12-30' }), 'future-date', 'date')
  refused(bill({ lines, date: '2026-02-30' }), 'no-date', 'date')
  refused(bill({ lines, date: '2026-12-28', corrects: { billId: 'x', reason: '' } }), 'correction-date', 'date')
})

test('the day changes at midnight in Syria, all year', () => {
  assert.equal(dayInSyria(new Date('2026-12-29T20:59:59Z')), '2026-12-29')
  assert.equal(dayInSyria(new Date('2026-12-29T21:00:00Z')), '2026-12-30')
  // If Syria brings summer time back, the time zone data will say so here.
  const zone = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', dateStyle: 'short' })
  for (let day = 0; day < 1100; day++) {
    const late = new Date(Date.UTC(2026, 0, 1 + day, 20, 59))
    const early = new Date(Date.UTC(2026, 0, 1 + day, 21, 1))
    assert.equal(dayInSyria(late), zone.format(late))
    assert.equal(dayInSyria(early), zone.format(early))
  }
  assert.deepEqual(['2026-02-28', '2026-02-29', '2024-02-29', '0206-01-01', '2026-1-1', ''].map(isDay), [true, false, true, false, false, false])
})

test('decimals are read strictly, written in one way, and never used with operators', () => {
  for (const text of ['', ' 1', '1e3', '1,000', '.5', '5.', '+1', '--1', '٥', 'NaN', '1'.repeat(61)]) assert.equal(Decimal.read(text), null, text)
  assert.equal(d('007.500').toString(), '7.5')
  assert.equal(d('-0.00').toString(), '0')
  assert.equal(d('-0.05').toAmount(), '-0.05')
  assert.equal(d('0.005').rounded(2).toString(), '0.01')
  assert.equal(d('-0.005').rounded(2).toString(), '-0.01')
  assert.equal(d('2000').dividedBy(d('121.50'), 2).toString(), '16.46')
  assert.throws(() => d('0.001').toAmount())
  assert.throws(() => d('1').dividedBy(d('0'), 2))
  // @ts-expect-error adding with an operator is a type error, and fails if the types are bypassed
  assert.throws(() => d('1') + d('2'))
  assert.throws(() => JSON.stringify({ amount: d('1') }))
})

test('amounts in sentences, and WhatsApp numbers', () => {
  assert.equal(spokenAmount(d('2000'), 'SYP'), '2,000 ل.س')
  assert.equal(spokenAmount(d('1234567.5'), 'SYP'), '1,234,567.50 ل.س')
  assert.equal(spokenAmount(d('20'), 'USD'), '20 دولار')
  assert.equal(readWhatsApp('0900 000 000'), '+963900000000')
  assert.equal(readWhatsApp('00963900000000'), '+963900000000')
  assert.equal(readWhatsApp('+15550100000'), '+15550100000')
  // Copied out of Arabic text, a number carries invisible direction marks.
  assert.equal(readWhatsApp('\u202a+963 900 000 000\u202c'), '+963900000000')
  assert.equal(readWhatsApp('+963 0900 000 000'), '+963900000000')
  assert.equal(readWhatsApp('009630900000000'), '+963900000000')
  for (const wrong of ['', '0900', '900000000', 'رقم', '+9630110000000']) assert.equal(readWhatsApp(wrong), null, wrong)
})
