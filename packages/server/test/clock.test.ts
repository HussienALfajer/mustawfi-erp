// A device with a wrong clock is told so, and it cannot put anything on a wrong day or in a wrong order.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import { names, openOffice, type Answer, type Device, type Office } from './office.ts'

const minutes = 60_000
const hours = 60 * minutes
const start = new Date('2026-12-29T06:00:00Z') // 09:00 in Syria

let office: Office
before(async () => { office = await openOffice() })
after(() => office.close())

async function device(ahead: number) {
  office.clock.now = start
  const one = await office.signIn('rami')
  one.ahead = ahead
  return one
}
const rate = (from: Device, value: string) => {
  const { date, madeAt } = from.cancellation('')
  return from.send('POST', '/api/rates', { id: randomUUID(), date, rate: value, madeAt })
}
const outcome = (answer: Answer<object>) => [answer.status, answer.body.problems?.[0]?.code]

test('more than ten minutes ahead or behind gets a warning with both times, on every answer', async () => {
  const { ahmad, item } = names(office)
  for (const [ahead, warned] of [[0, false], [10 * minutes, false], [-10 * minutes, false], [11 * minutes, true], [-11 * minutes, true]] as const) {
    const one = await device(ahead)
    const answers = [
      await one.send('GET', '/api/books'),
      await one.send('POST', '/api/customers', { id: randomUUID(), name: 'زبون', whatsapp: null, madeAt: one.now().toISOString() }),
      await one.sendBill(one.draft({ customerId: ahmad, lines: [[item, '1', '500']] })),
    ]
    for (const { status, warnings } of answers) assert.deepEqual([status, warnings.map((w) => w.code)], [200, warned ? ['wrong-clock'] : []], `${ahead}`)
  }
  const slow = await device(-25 * hours)
  assert.equal((await slow.send('GET', '/api/books')).warnings[0]!.message,
    'ساعة هذا الجهاز غير صحيحة: تُظهر 28/12/2026 08:00 والصحيح 29/12/2026 09:00. اضبط التاريخ والوقت.')
})

test('a bill made offline and sent much later is not taken for a wrong clock', async () => {
  const { ahmad, item } = names(office)
  const one = await device(0)
  const bill = one.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
  office.clock.now = new Date(start.getTime() + 20 * hours)
  const answer = await one.sendBill(bill)
  assert.deepEqual([answer.status, answer.warnings], [200, []])
  office.clock.now = start
})

test('a cancellation, a correction and a rate are refused from a device that has the wrong day', async () => {
  const { ahmad, item } = names(office)
  const good = await device(0)
  const { bill } = await good.save({ customerId: ahmad, date: '2026-12-20', lines: [[item, '1', '500']] })
  for (const ahead of [-24 * hours, 24 * hours]) {
    const wrong = await device(ahead)
    assert.deepEqual(outcome(await wrong.send('POST', '/api/cancellations', wrong.cancellation(bill.id))), [422, 'wrong-clock'])
    assert.deepEqual(outcome(await rate(wrong, '130')), [422, 'wrong-clock'])
    const correction = await wrong.sendBill(wrong.draft({ customerId: ahmad, lines: [[item, '1', '400']], corrects: { billId: bill.id, reason: '' } }))
    assert.equal(correction.status, 422)
    assert.ok(correction.body.problems.some((p) => p.code === 'wrong-clock'))
  }
  const books = await good.books()
  assert.equal(books.bills.find((b) => b.bill.id === bill.id)!.reversal, null)
  assert.ok(books.rates.every((r) => r.rate !== '130'))
  // Once the clock is set, the same work goes through.
  assert.equal((await good.send('POST', '/api/cancellations', good.cancellation(bill.id))).status, 200)
})

test('a bill dated tomorrow by a clock that is ahead is refused, and the clock is named', async () => {
  const { ahmad, item } = names(office)
  const fast = await device(24 * hours)
  const answer = await fast.sendBill(fast.draft({ customerId: ahmad, lines: [[item, '1', '500']] }))
  assert.deepEqual([answer.status, answer.body.problems.map((p) => p.code)], [422, ['future-date', 'wrong-clock']])
})

test('the latest rate is the one that was entered last, whatever the clocks of the devices say', async () => {
  const [slow, right, fast] = [await device(-3 * hours), await device(0), await device(3 * hours)]
  let expected = 200
  for (const one of [fast, right, slow, fast, slow, right]) {
    office.clock.now = new Date(office.clock.now.getTime() + 5 * minutes)
    assert.equal((await rate(one, `${++expected}`)).status, 200)
    const { rates } = await right.books()
    assert.equal(rates[0]!.rate, `${expected}`)
  }
  office.clock.now = start
})

test('a rate cannot be dated after the day on which it was entered', async () => {
  const one = await device(0)
  const send = (date: string, madeAt: string) => one.send('POST', '/api/rates', { id: randomUUID(), date, rate: '130', madeAt })
  assert.deepEqual(outcome(await send('2026-12-30', '2026-12-29T06:00:00Z')), [422, 'bad-date'])
  assert.deepEqual(outcome(await send('2026-12-29', '2026-12-28T06:00:00Z')), [422, 'bad-date'])
})

test('something that was made later than now is refused, also when the clock was set right in between', async () => {
  const { ahmad, item } = names(office)
  const one = await device(0)
  const madeAt = new Date(start.getTime() + 2 * hours).toISOString()
  assert.deepEqual(outcome(await one.sendBill({ ...one.draft({ customerId: ahmad, lines: [[item, '1', '500']] }), madeAt })), [422, 'wrong-clock'])
  assert.deepEqual(outcome(await one.send('POST', '/api/rates', { id: randomUUID(), date: '2026-12-29', rate: '130', madeAt })), [422, 'wrong-clock'])
})

test('a request that does not say the time of the device is refused', async () => {
  const one = await device(0)
  for (const time of [undefined, 'now', '2026-12-29']) {
    const answer = await office.app.inject({ url: '/api/books', headers: { authorization: `Bearer ${one.token}`, ...(time && { 'device-time': time }) } })
    assert.deepEqual([answer.statusCode, answer.json().problems[0].field], [400, 'device-time'])
  }
})
