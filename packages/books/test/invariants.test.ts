// The invariants of docs/engineering/verification.md that need no server, on random bills.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as fc from 'fast-check'
import { calculateBill, customerBalance, proposedRounding, reverseEntry, sum, trialBalance, type DatedEntry, type EntryLine } from '../src/index.ts'
import { d, savableBills } from './bills.ts'

const runs = { numRuns: 5000 }
const debits = (entry: EntryLine[]) => sum(entry.filter((l) => l.side === 'debit').map((l) => d(l.base)))
const credits = (entry: EntryLine[]) => sum(entry.filter((l) => l.side === 'credit').map((l) => d(l.base)))

test('I1, I3: every entry balances exactly, and what conversion leaves over is on the rounding account', async () => {
  let withDifference = 0
  await fc.assert(fc.property(savableBills, (input) => {
    const { result, problems } = calculateBill(input)
    assert.deepEqual(problems, [])
    const { entry } = result!
    assert.ok(debits(entry).equals(credits(entry)))

    // Every other line is exactly its amount at its rate, so a difference has nowhere to hide.
    for (const line of entry) assert.equal(line.base, d(line.amount).times(d(line.rate)).rounded(2).toAmount())
    const named = entry.filter((l) => !(l.account === 'rounding' && l.currency === 'SYP'))
    const gap = debits(named).minus(credits(named))
    if (input.currency === 'USD') {
      const line = entry.find((l) => l.account === 'rounding' && l.currency === 'SYP')
      assert.equal(line?.base ?? '0.00', gap.absolute().toAmount())
      if (line) withDifference++
    }
  }), runs)
  assert.ok(withDifference > 100, 'the random bills must include conversions that do not divide evenly')
})

test('the total is exactly what was paid, rounded off and left owing', async () => {
  let rounded = 0
  await fc.assert(fc.property(savableBills, (input) => {
    const { bill, result } = calculateBill(input)
    const rounding = d(bill!.rounding ?? '0')
    assert.equal(sum([d(result!.paid), rounding, d(result!.remainder)]).toAmount(), result!.total)
    assert.equal(sum(result!.lineTotals.map(d)).toAmount(), result!.total)
    assert.ok(!d(result!.remainder).isNegative())
    if (bill!.rounding) {
      rounded++
      assert.ok(proposedRounding(rounding, input.currency), 'S0-e: below the limit')
      assert.equal(result!.remainder, '0.00')
    }
  }), runs)
  assert.ok(rounded > 100)
})

test('S0-e: without a yes, nothing is rounded', async () => {
  await fc.assert(fc.property(savableBills, (input) => {
    const { result, problems } = calculateBill({ ...input, rounding: null })
    if (result) {
      const total = sum([d(result.paid), d(result.remainder)])
      assert.equal(total.toAmount(), result.total)
      assert.ok(!result.entry.some((l) => l.account === 'rounding' && l.currency === 'USD'))
      if (input.currency === 'SYP') assert.ok(!result.entry.some((l) => l.account === 'rounding'))
    } else assert.deepEqual(problems.map((p) => p.code), ['overpaid'])
  }), runs)
})

test('I2: a calculated bill, calculated again from its own text, is identical', async () => {
  await fc.assert(fc.property(savableBills, (input) => {
    const once = calculateBill(input)
    assert.deepEqual(calculateBill(JSON.parse(JSON.stringify(once.bill))), once)
  }), runs)
})

test('I7: a bill and its reversal leave every balance as it was', async () => {
  await fc.assert(fc.property(savableBills, (input) => {
    const { bill, result } = calculateBill(input)
    const books: DatedEntry[] = [{ date: '2026-12-29', lines: result!.entry }, { date: '2026-12-30', lines: reverseEntry(result!.entry) }]
    for (const row of Object.values(trialBalance(books, '2026-12-30'))) assert.ok(row.balance.isZero())
    const owed = customerBalance(books, bill!.customerId!, '2026-12-30')
    assert.ok(owed.SYP.isZero() && owed.USD.isZero())
    // The day before the reversal the bill still counts.
    assert.equal(customerBalance(books, bill!.customerId!, '2026-12-29')[input.currency].toAmount(), result!.remainder)
  }), { numRuns: 1000 })
})
