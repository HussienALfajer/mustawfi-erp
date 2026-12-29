// The invariants over whole books: random companies' days, with bills entered out of order,
// corrections and cancellations, on several devices, through the real server.
import assert from 'node:assert/strict'
import { randomInt, randomUUID } from 'node:crypto'
import { test } from 'node:test'
import * as fc from 'fast-check'
import pg from 'pg'
import { calculateBill, customerBalance, dayInSyria, Decimal, reverseEntry, sum, trialBalance, type BillInput } from '@mustawfi/books'
import { savableBills } from '../../books/test/bills.ts'
import { entriesOf, openOffice } from './office.ts'

const event = fc.record({
  bill: savableBills,
  device: fc.nat(2),
  customer: fc.nat(2),
  daysBack: fc.nat(400), // more than a year, so that dates cross the end of one
  hoursLater: fc.nat(30),
  act: fc.constantFrom('sell', 'sell', 'sell', 'correct', 'cancel', 'rate'),
  pick: fc.nat(),
})

test('I2, I4, I5, I7, I9 over random books', async (t) => {
  const office = await openOffice()
  const owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
  t.after(async () => {
    await owner.end()
    await office.close()
  })
  const { customers, items } = office.companies[0]
  const devices = [await office.signIn('rami'), await office.signIn('salma'), await office.signIn('rami')]
  const sent = new Map<string, BillInput>()
  const open: string[] = []
  let renewed = 0

  const seed = process.env.SEED ? parseInt(process.env.SEED, 10) : randomInt(2 ** 31)
  t.diagnostic(`to repeat this run: SEED=${seed}`)
  const events = await fc.sample(event, { seed, numRuns: 600 })
  for (const { bill, device: d, customer, daysBack, hoursLater, act, pick } of events) {
    office.clock.now = new Date(office.clock.now.getTime() + hoursLater * 3_600_000)
    // The books run over more than a year, and a session ends in between. The device keeps its series.
    if ((await devices[d]!.send('GET', '/api/books')).status === 401) {
      const { number, serial, token } = devices[d]!
      devices[d] = await office.signIn('rami', token)
      assert.equal(devices[d]!.number, number)
      devices[d]!.serial = serial
      renewed++
    }
    const device = devices[d]!
    const target = open[pick % (open.length || 1)]
    if (act === 'rate') {
      const { date, madeAt } = device.cancellation('')
      assert.equal((await device.send('POST', '/api/rates', { id: randomUUID(), date, rate: bill.rate, madeAt })).status, 200)
      continue
    }
    if (act === 'cancel' && target) {
      const answer = await device.send('POST', '/api/cancellations', device.cancellation(target))
      assert.equal(answer.status, 200, JSON.stringify(answer.body))
      open.splice(open.indexOf(target), 1)
      continue
    }
    const corrects = act === 'correct' && target ? { billId: target, reason: 'تصحيح' } : null
    const today = device.draft({ lines: [] })
    const back = new Date(office.clock.now.getTime() - daysBack * 86_400_000).toISOString().slice(0, 10)
    const complete: BillInput = {
      ...bill, id: today.id, device: today.device, serial: today.serial, madeAt: today.madeAt, corrects,
      date: corrects || daysBack % 2 ? today.date : back,
      customerId: customers[customer]!,
      lines: bill.lines.map((line, i) => ({ ...line, itemId: items[i % items.length]! })),
    }
    const answer = await device.sendBill(complete)
    assert.equal(answer.status, 200, JSON.stringify(answer.body))
    sent.set(complete.id, calculateBill(complete).bill!)
    if (corrects) open.splice(open.indexOf(corrects.billId), 1)
    open.push(complete.id)
  }

  assert.ok(renewed > 0)
  devices[0] = await office.signIn('rami', devices[0]!.token)
  devices[1] = await office.signIn('rami', devices[1]!.token)
  const { bills } = await devices[0]!.books()
  assert.ok(bills.length > 300 && bills.some((b) => b.reversal?.replacementId) && bills.some((b) => b.reversal && !b.reversal.replacementId))

  // I2, I9: every bill is still what was sent, after all that happened later. I7: so is its reversal.
  assert.equal(bills.length, sent.size)
  for (const { bill, result, reversal } of bills) {
    assert.deepEqual(bill, sent.get(bill.id))
    assert.deepEqual(result, calculateBill(bill).result)
    if (reversal) assert.deepEqual(reversal.entry, reverseEntry(result.entry))
  }

  // The same figures by a second route: PostgreSQL calculates every bill from what was entered.
  const { rows: wrong } = await owner.query(`
    select b.id from bills b
    cross join lateral (select sum(round(quantity * unit_price, 2)) as total from bill_lines l where l.company_id = b.company_id and l.bill_id = b.id) l
    cross join lateral (select case
      when b.currency = 'SYP' then b.paid_syp + round(b.paid_usd * b.rate, 2)
      -- Exact halves: a quotient cut off by the division cannot move the result.
      else b.paid_usd + div(200 * b.paid_syp + b.rate, 2 * b.rate) / 100 end as paid) p
    where b.total <> l.total or b.paid <> p.paid or b.remainder <> l.total - p.paid - coalesce(b.rounding, 0)
      or abs(b.rounding) >= case b.currency when 'SYP' then 10 else 0.10 end`)
  assert.deepEqual(wrong, [])

  const entries = entriesOf(bills)
  const last = dayInSyria(office.clock.now)
  const dates = [...new Set([...entries.map((e) => e.date).sort().filter((_, i) => i % 40 === 0), last, '2100-01-01', '2000-01-01'])]
  for (const until of dates) {
    // I4: the trial balance is the sum of the entries up to any date, over more than one year.
    const { rows } = await owner.query(`
      select account, sum(base) filter (where side = 'debit') as debit, sum(base) filter (where side = 'credit') as credit
      from entry_lines join entries using (company_id, bill_id, kind) where date <= $1 group by account`, [until])
    const balance = trialBalance(entries, until)
    for (const [account, row] of Object.entries(balance)) {
      const inDatabase = rows.find((r) => r.account === account)
      assert.equal(row.debit.toAmount(), inDatabase?.debit ?? '0.00', `${account} ${until}`)
      assert.equal(row.credit.toAmount(), inDatabase?.credit ?? '0.00', `${account} ${until}`)
    }
    assert.ok(sum(Object.values(balance).map((r) => r.balance)).isZero(), 'I1: the whole book balances')

    // I5: what a customer owes is the sum of their documents in each currency.
    for (const customer of customers) {
      const owed = customerBalance(entries, customer, until)
      for (const currency of ['SYP', 'USD'] as const) {
        const documents = bills.filter((b) => b.bill.customerId === customer && b.bill.currency === currency)
          .filter((b) => b.bill.date <= until && !(b.reversal && b.reversal.date <= until))
        assert.equal(owed[currency].toAmount(), sum(documents.map((b) => Decimal.of(b.result.remainder))).toAmount())
      }
    }
  }

  // I7: when every bill is cancelled, every balance is what it was before the first one.
  for (const id of open) assert.equal((await devices[1]!.send('POST', '/api/cancellations', devices[1]!.cancellation(id))).status, 200)
  const empty = entriesOf((await devices[1]!.books()).bills)
  for (const row of Object.values(trialBalance(empty, last))) assert.ok(row.balance.isZero())
})
