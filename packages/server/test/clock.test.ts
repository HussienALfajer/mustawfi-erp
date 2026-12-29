// A device with a wrong clock is told so, and it cannot put anything on a wrong day or in a wrong order.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { calculateBill } from '@mustawfi/books'
import { names, openOffice, password, type Answer, type Device, type Office } from './office.ts'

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
    'ساعة هذا الجهاز (28/12/2026 08:00) لا تطابق ساعة الخادم (29/12/2026 09:00). اضبط الساعة غير الصحيحة منهما.')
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
  // Once the clock is set, the work can be done again.
  assert.equal((await good.send('POST', '/api/cancellations', good.cancellation(bill.id))).status, 200)
})

test('what was refused because of a wrong clock is not accepted later with its wrong day', async () => {
  const { ahmad, item } = names(office)
  for (const ahead of [-24 * hours, 24 * hours]) {
    const one = await device(0)
    const { bill } = await one.save({ customerId: ahmad, date: '2026-12-20', lines: [[item, '1', '500']] })
    one.ahead = ahead
    const { date, madeAt } = one.cancellation('')
    const draft = one.draft({ customerId: ahmad, lines: [[item, '1', '400']], corrects: { billId: bill.id, reason: '' } })
    const [cancellation, card] = [randomUUID(), randomUUID()]
    const requests = [
      () => one.send('POST', '/api/cancellations', { id: cancellation, billId: bill.id, date, reason: '', madeAt }),
      () => one.send('POST', '/api/rates', { id: card, date, rate: '130', madeAt }),
      () => one.sendBill(draft),
    ]
    for (const request of requests) assert.equal((await request()).status, 422)
    // The clock is set, and the device sends the same requests again, two days later.
    one.ahead = 0
    office.clock.now = new Date(start.getTime() + 48 * hours)
    for (const request of requests) assert.deepEqual(outcome(await request()), [409, 'made-with-wrong-clock'])
    assert.equal((await one.books()).bills.find((b) => b.bill.id === bill.id)!.reversal, null)
    // The same bill, confirmed again by the user, has a new time and is saved.
    const again = await one.sendBill({ ...draft, date: one.cancellation('').date, madeAt: one.now().toISOString() })
    assert.equal(again.status, 200)
  }
  office.clock.now = start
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

test('eight minutes of difference are no reason to warn, but do not change the order either', async () => {
  const { ahmad, item } = names(office)
  const [fast, right] = [await device(8 * minutes), await device(0)]
  const noon = office.clock.now = new Date(start.getTime() + 3 * hours) // after the rates of the tests above
  assert.equal((await rate(fast, '1250')).status, 200)
  const first = await fast.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  office.clock.now = new Date(noon.getTime() + 3 * minutes)
  assert.equal((await rate(right, '125')).status, 200)
  const second = await right.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  await fast.send('POST', '/api/cancellations', fast.cancellation(first.bill.id))
  const { rates, bills } = await right.books()
  assert.equal(rates[0]!.rate, '125')
  const order = bills.map((b) => b.bill.id)
  assert.ok(order.indexOf(first.bill.id) < order.indexOf(second.bill.id))
  // What the device wrote stays as it was; the corrected time is kept next to it.
  const owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
  const times = await owner.query(`select made_at, true_time from bills where id = $1 union all select made_at, true_time from reversals where bill_id = $1`, [first.bill.id])
  await owner.end()
  assert.deepEqual(times.rows, [
    { made_at: new Date(noon.getTime() + 8 * minutes), true_time: noon },
    { made_at: new Date(noon.getTime() + 11 * minutes), true_time: office.clock.now },
  ])
  office.clock.now = start
})

test('a device whose clock is wrong by decades is told about the clock', async () => {
  const one = await device(0)
  one.ahead = Date.parse('1970-01-01T00:00:00Z') - start.getTime()
  assert.equal((await one.send('GET', '/api/books')).warnings[0]!.code, 'wrong-clock')
  assert.deepEqual(outcome(await one.send('POST', '/api/cancellations', one.cancellation(randomUUID()))), [400, 'wrong-clock'])
  const signIn = await office.app.inject({ method: 'POST', url: '/api/sign-in', headers: { 'device-time': one.now().toISOString() }, payload: { username: 'rami', password, previousTokens: [] } })
  assert.deepEqual([signIn.statusCode, signIn.json().warnings[0].code], [200, 'wrong-clock'])
})

test('what the program dates itself cannot be made later than it is sent, also when the clock was set right in between', async () => {
  const { ahmad, item } = names(office)
  const one = await device(0)
  const { bill } = await one.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const madeAt = new Date(start.getTime() + 2 * hours).toISOString()
  assert.deepEqual(outcome(await one.sendBill({ ...one.draft({ customerId: ahmad, lines: [[item, '1', '500']], corrects: { billId: bill.id, reason: '' } }), madeAt })), [422, 'wrong-clock'])
  assert.deepEqual(outcome(await one.send('POST', '/api/rates', { id: randomUUID(), date: '2026-12-29', rate: '130', madeAt })), [422, 'wrong-clock'])
})

test('a correct bill is saved also when the clock went wrong before it was sent, and is not put in the future', async () => {
  const { ahmad, item } = names(office)
  const one = await device(0)
  const bill = one.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
  one.ahead = -24 * hours
  const answer = await one.sendBill(bill)
  assert.deepEqual([answer.status, answer.warnings.length, answer.body.bill.date], [200, 1, '2026-12-29'])
  const owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
  const { rows: [row] } = await owner.query('select true_time from bills where id = $1', [bill.id])
  await owner.end()
  assert.deepEqual(row.true_time, office.clock.now)
})

test('a bill refused for a date after today is not accepted unseen when that day comes', async () => {
  const { ahmad, item } = names(office)
  const fast = await device(24 * hours)
  const bill = fast.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
  // The clock is set before the bill is sent, so nothing but the date shows that it was wrong.
  fast.ahead = 0
  assert.deepEqual(outcome(await fast.sendBill(bill)), [422, 'future-date'])
  office.clock.now = new Date(start.getTime() + 30 * hours)
  assert.deepEqual(outcome(await fast.sendBill(bill)), [409, 'made-with-wrong-clock'])
  office.clock.now = start
})

test('a wrong day is remembered whatever else is wrong, and however exactly the time is written', async () => {
  const { ahmad, item } = names(office)
  const rami = await device(0)
  const { bill } = await rami.save({ customerId: ahmad, date: '2026-12-20', lines: [[item, '1', '500']] })
  rami.ahead = -24 * hours
  const cancellation = { ...rami.cancellation(bill.id), madeAt: '2026-12-28T06:00:00.123456Z', userId: rami.userId }
  const correction = rami.draft({ customerId: ahmad, lines: [[item, '1', '400']], corrects: { billId: bill.id, reason: '' }, serial: 99 })
  const sale = { bill: correction, result: calculateBill(correction).result, userId: rami.userId }
  const salma = await office.signIn('salma', rami.token)
  salma.ahead = -24 * hours
  assert.deepEqual(outcome(await salma.send('POST', '/api/cancellations', cancellation)), [422, 'wrong-clock'])
  assert.deepEqual(outcome(await salma.send('POST', '/api/bills', sale)), [422, 'wrong-clock'])
  const again = await office.signIn('rami', salma.token)
  assert.deepEqual(outcome(await again.send('POST', '/api/cancellations', cancellation)), [409, 'made-with-wrong-clock'])
  assert.deepEqual(outcome(await again.send('POST', '/api/bills', sale)), [409, 'made-with-wrong-clock'])

  // An ordinary bill, dated tomorrow by a clock that is ahead.
  again.ahead = 24 * hours
  const early = again.draft({ customerId: ahmad, lines: [[item, '1', '400']] })
  const ordinary = { bill: early, result: calculateBill(early).result, userId: again.userId }
  const other = await office.signIn('salma', again.token)
  assert.deepEqual(outcome(await other.send('POST', '/api/bills', ordinary)), [422, 'future-date'])
  office.clock.now = new Date(start.getTime() + 24 * hours)
  const author = await office.signIn('rami', other.token)
  assert.deepEqual(outcome(await author.send('POST', '/api/bills', ordinary)), [409, 'made-with-wrong-clock'])
  office.clock.now = start
})

test('a request that was long on its way does not change the order of the rates', async () => {
  const one = await device(0)
  const later = start.getTime() + 5 * hours // after the rates of the tests above
  const send = async (value: string, madeAfter: number, underWay: number) => {
    const madeAt = new Date(later + madeAfter * 1000).toISOString()
    office.clock.now = new Date(later + (madeAfter + underWay) * 1000)
    const answer = await office.app.inject({
      method: 'POST', url: '/api/rates', headers: { authorization: `Bearer ${one.token}`, 'device-time': madeAt },
      payload: { userId: one.userId, id: randomUUID(), date: '2026-12-29', rate: value, madeAt },
    })
    assert.equal(answer.statusCode, 200)
  }
  await send('1250', 0, 20)
  await send('125', 5, 0)
  assert.equal((await one.books()).rates[0]!.rate, '125')
  office.clock.now = start
})

test('a request that does not say the time of the device is refused', async () => {
  const one = await device(0)
  for (const time of [undefined, 'now', '2026-12-29']) {
    const answer = await office.app.inject({ url: '/api/books', headers: { authorization: `Bearer ${one.token}`, ...(time && { 'device-time': time }) } })
    assert.deepEqual([answer.statusCode, answer.json().problems[0].field], [400, 'device-time'])
  }
})
