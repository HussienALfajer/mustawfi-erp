// The worked examples E1 to E8 of docs/specs/S0-walking-skeleton.md. The figures are copied from
// the spec, where they were calculated by two other routes. Do not adjust them to fit the code.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateBill, proposeUnitPrice, proposedRounding, settle, type BillInput, type EntryLine } from '../src/index.ts'
import { bill, d } from './bills.ts'

/** Account, original amount and currency, rate, debit, credit: one row of a table in the spec. */
type Row = [EntryLine['account'], string, 'SYP' | 'USD', string, string, string]

function expectEntry(input: BillInput, expected: Row[]) {
  const answer = calculateBill(input)
  assert.deepEqual(answer.problems, [])
  const rows = answer.result!.entry.map((l): Row =>
    [l.account, l.amount, l.currency, l.rate, l.side === 'debit' ? l.base : '', l.side === 'credit' ? l.base : ''])
  const order = (a: Row, b: Row) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)
  assert.deepEqual(rows.sort(order), expected.sort(order))
  return answer.result!
}

test('E1: part cash, part credit', () => {
  const result = expectEntry(bill({ lines: [['10', '500']], paid: { SYP: '2000', USD: '0' } }), [
    ['cash-syp', '2000.00', 'SYP', '1', '2000.00', ''],
    ['customers', '3000.00', 'SYP', '1', '3000.00', ''],
    ['sales', '5000.00', 'SYP', '1', '', '5000.00'],
  ])
  assert.equal(result.total, '5000.00')
  assert.equal(result.remainder, '3000.00')
})

const e2 = { rate: '121.50', lines: [['10', '504.225']] as [string, string][] }

test('E2: dollar price, pound bill, rounding discount', () => {
  assert.equal(proposeUnitPrice({ price: d('4.15'), currency: 'USD' }, 'SYP', d('121.50'))!.toString(), '504.225')
  const result = expectEntry(bill({ ...e2, paid: { SYP: '5040', USD: '0' }, rounding: '2.25' }), [
    ['cash-syp', '5040.00', 'SYP', '1', '5040.00', ''],
    ['rounding', '2.25', 'SYP', '1', '2.25', ''],
    ['sales', '5042.25', 'SYP', '1', '', '5042.25'],
  ])
  assert.equal(result.remainder, '0.00')
})

test('E3: rounding addition', () => {
  expectEntry(bill({ ...e2, paid: { SYP: '5045', USD: '0' }, rounding: '-2.75' }), [
    ['cash-syp', '5045.00', 'SYP', '1', '5045.00', ''],
    ['sales', '5042.25', 'SYP', '1', '', '5042.25'],
    ['rounding', '2.75', 'SYP', '1', '', '2.75'],
  ])
})

test('E4: the limit of the rounding proposal', () => {
  for (const [pays, left, proposed] of [
    ['2000.00', '3042.25', false],
    ['5032.25', '10', false],
    ['5032.26', '9.99', true],
  ] as const) {
    const { difference } = settle(d('5042.25'), 'SYP', d('121.50'), { SYP: d(pays), USD: d('0') })!
    assert.equal(difference.toString(), left)
    assert.equal(proposedRounding(difference, 'SYP') !== null, proposed, pays)
  }
})

test('E5: pound bill paid in both currencies', () => {
  expectEntry(bill({ ...e2, paid: { SYP: '2610', USD: '20' }, rounding: '2.25' }), [
    ['cash-usd', '20.00', 'USD', '121.5', '2430.00', ''],
    ['cash-syp', '2610.00', 'SYP', '1', '2610.00', ''],
    ['rounding', '2.25', 'SYP', '1', '2.25', ''],
    ['sales', '5042.25', 'SYP', '1', '', '5042.25'],
  ])
})

test('E6: dollar bill paid in both currencies', () => {
  const result = expectEntry(bill({ currency: 'USD', rate: '125', lines: [['10', '4']], paid: { SYP: '1250', USD: '10' } }), [
    ['cash-usd', '10.00', 'USD', '125', '1250.00', ''],
    ['cash-syp', '1250.00', 'SYP', '1', '1250.00', ''],
    ['customers', '20.00', 'USD', '125', '2500.00', ''],
    ['sales', '40.00', 'USD', '125', '', '5000.00'],
  ])
  assert.equal(result.remainder, '20.00')
})

test('E7: a conversion that does not divide evenly', () => {
  const result = expectEntry(bill({ currency: 'USD', rate: '121.50', lines: [['10', '4.15']], paid: { SYP: '2000', USD: '0' } }), [
    ['cash-syp', '2000.00', 'SYP', '1', '2000.00', ''],
    ['customers', '25.04', 'USD', '121.5', '3042.36', ''],
    ['sales', '41.50', 'USD', '121.5', '', '5042.25'],
    ['rounding', '0.11', 'SYP', '1', '', '0.11'],
  ])
  assert.equal(result.paid, '16.46')
  assert.equal(result.remainder, '25.04')
})

test('E8: rounding on a dollar bill', () => {
  expectEntry(bill({ currency: 'USD', rate: '121.50', lines: [['10', '4.15']], paid: { SYP: '0', USD: '41.45' }, rounding: '0.05' }), [
    ['cash-usd', '41.45', 'USD', '121.5', '5036.18', ''],
    ['rounding', '0.05', 'USD', '121.5', '6.08', ''],
    ['sales', '41.50', 'USD', '121.5', '', '5042.25'],
    ['rounding', '0.01', 'SYP', '1', '', '0.01'],
  ])
})
