import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { billNumber, calculateBill, customerBalance, trialBalance, type Account } from '@mustawfi/books'
import { inCompany } from '../src/database.ts'
import { entriesOf, names, openOffice, type Books, type Device, type Office } from './office.ts'

let office: Office
before(async () => { office = await openOffice() })
after(() => office.close())

const at = (time: string) => { office.clock.now = new Date(`2026-12-29T${time}:00+03:00`) }

/** Balances now, as in the tables of the spec: debit, credit and balance per account. */
function table({ bills }: Books) {
  const rows = trialBalance(entriesOf(bills), '2026-12-29')
  return Object.fromEntries(Object.entries(rows).map(([account, r]) => [account, [r.debit, r.credit, r.balance].map((v) => v.toAmount())])) as Record<Account, string[]>
}

test('E9: a small complete book, entered online on two devices', async () => {
  const { ahmad, nour, item } = names(office)
  const one = await office.signIn('rami')
  const two = await office.signIn('salma')
  assert.deepEqual([one.number, two.number], [1, 2])

  at('09:00')
  const first = await one.save({ customerId: ahmad, lines: [[item, '10', '500']], paid: { SYP: '2000', USD: '0' } })
  at('09:10')
  await one.save({ customerId: nour, lines: [[item, '10', '504.225']], paid: { SYP: '2610', USD: '20' }, rounding: '2.25' })
  at('09:30')
  await two.save({ customerId: nour, currency: 'USD', lines: [[item, '10', '4.15']], paid: { SYP: '2000', USD: '0' } })

  at('12:00')
  const untouched = (await one.books()).bills
  const rate = { id: randomUUID(), date: '2026-12-29', rate: '125', madeAt: office.clock.now.toISOString() }
  assert.equal((await one.send('POST', '/api/rates', rate)).status, 200)
  const afterRate = await two.books()
  assert.deepEqual(afterRate.bills, untouched, 'I9: a new rate changes no saved bill')
  assert.equal(afterRate.rates[0]!.rate, '125')

  at('12:30')
  await two.save({ customerId: ahmad, currency: 'USD', rate: '125', lines: [[item, '10', '4']], paid: { SYP: '1250', USD: '10' } })
  assert.deepEqual(table(await one.books()), {
    'cash-syp': ['7860.00', '0.00', '7860.00'],
    'cash-usd': ['3680.00', '0.00', '3680.00'],
    customers: ['8542.36', '0.00', '8542.36'],
    sales: ['0.00', '20084.50', '-20084.50'],
    rounding: ['2.25', '0.11', '2.14'],
  })

  at('13:00')
  const third = await one.save({ customerId: ahmad, lines: [[item, '8', '500']], paid: { SYP: '2000', USD: '0' }, corrects: { billId: first.bill.id, reason: 'الكمية 8' } })
  const books = await two.books()
  assert.deepEqual(table(books), {
    'cash-syp': ['9860.00', '2000.00', '7860.00'],
    'cash-usd': ['3680.00', '0.00', '3680.00'],
    customers: ['10542.36', '3000.00', '7542.36'],
    sales: ['5000.00', '24084.50', '-19084.50'],
    rounding: ['2.25', '0.11', '2.14'],
  })
  assert.deepEqual(books.bills.map((b) => billNumber(b.bill)), ['1-0001', '1-0002', '2-0001', '2-0002', '1-0003'])

  const owed = (id: string) => {
    const { SYP, USD } = customerBalance(entriesOf(books.bills), id, '2026-12-29')
    return [SYP.toAmount(), USD.toAmount()]
  }
  assert.deepEqual(owed(ahmad), ['2000.00', '20.00'])
  assert.deepEqual(owed(nour), ['0.00', '25.04'])

  const cancelled = books.bills[0]!
  assert.equal(cancelled.reversal!.replacementId, third.bill.id)
  assert.equal(cancelled.reversal!.reason, 'الكمية 8')
  assert.deepEqual(third.bill.corrects, { billId: first.bill.id, reason: 'الكمية 8' })
  assert.deepEqual({ ...cancelled, reversal: null }, first, 'the first bill itself is unchanged')
})

test('E1 to E8 come back from the server as they were calculated on the device', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const pounds = { customerId: ahmad, lines: [[item, '10', '504.225']] as [string, string, string][] }
  const dollars = { customerId: ahmad, currency: 'USD', lines: [[item, '10', '4.15']] as [string, string, string][] } as const
  for (const draft of [
    { customerId: ahmad, lines: [[item, '10', '500']] as [string, string, string][], paid: { SYP: '2000', USD: '0' } },
    { ...pounds, paid: { SYP: '5040', USD: '0' }, rounding: '2.25' },
    { ...pounds, paid: { SYP: '5045', USD: '0' }, rounding: '-2.75' },
    { ...pounds, paid: { SYP: '5032.26', USD: '0' } },
    { ...pounds, paid: { SYP: '2610', USD: '20' }, rounding: '2.25' },
    { ...dollars, rate: '125', lines: [[item, '10', '4']] as [string, string, string][], paid: { SYP: '1250', USD: '10' } },
    { ...dollars, paid: { SYP: '2000', USD: '0' } },
    { ...dollars, paid: { SYP: '0', USD: '41.45' }, rounding: '0.05' },
  ]) {
    const calculated = calculateBill(device.draft(draft))
    const posted = await device.save(draft)
    assert.deepEqual(posted.result, calculated.result)
    assert.deepEqual({ ...posted.bill, id: '' }, { ...calculated.bill!, id: '' })
  }
})

test('I11: sending the same request again changes nothing and gets the same answer', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const before = await device.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const bill = device.draft({ customerId: ahmad, lines: [[item, '2.50', '500.0']], corrects: { billId: before.bill.id, reason: '' } })

  // Several copies at the same moment, as after lost replies, then one more much later.
  const answers = await Promise.all(Array.from({ length: 6 }, () => device.sendBill(bill)))
  office.clock.now = new Date('2026-12-31T06:00:00Z')
  answers.push(await device.sendBill(bill))
  for (const answer of answers) assert.deepEqual(answer, answers[0])
  assert.equal(answers[0]!.status, 200)

  const cancellation = device.cancellation(bill.id)
  const cancels = await Promise.all(Array.from({ length: 6 }, () => device.send('POST', '/api/cancellations', cancellation)))
  for (const answer of cancels) assert.deepEqual(answer, cancels[0])
  assert.equal(cancels[0]!.status, 200)
  office.clock.now = new Date('2026-12-29T06:00:00Z')

  for (const [url, card] of [
    ['/api/customers', { id: randomUUID(), name: ' زبون جديد ', whatsapp: '0900 000 000', madeAt: '2026-12-29T06:00:00Z' }],
    ['/api/items', { id: randomUUID().toUpperCase(), name: 'مادة', unit: 'كيلو', price: '12.50', currency: 'USD', madeAt: '2026-12-29T06:00:00Z' }],
    ['/api/rates', { id: randomUUID(), date: '2026-12-28', rate: '121.50', madeAt: '2026-12-29T06:00:00Z' }],
  ] as const) {
    const [one, two] = [await device.send('POST', url, card), await device.send('POST', url, card)]
    assert.equal(one.status, 200, JSON.stringify(one.body))
    assert.deepEqual(two, one)
    const changed = await device.send('POST', url, { ...card, madeAt: '2026-12-29T06:00:01Z' })
    assert.equal(changed.status, 409)
  }

  const { bills, customers } = await device.books()
  assert.equal(bills.filter((b) => b.bill.id === bill.id).length, 1)
  assert.equal(customers.filter((c) => c.name === 'زبون جديد' && c.whatsapp === '+963900000000').length, 1)

  const different = await device.sendBill({ ...bill, paid: { SYP: '1', USD: '0' } })
  assert.deepEqual([different.status, different.body.problems[0]!.code], [409, 'id-reused'])
})

test('S0-b: many devices cancel and correct one bill at the same moment, and one succeeds', async () => {
  const { ahmad, item } = names(office)
  const devices = await Promise.all(Array.from({ length: 8 }, (_, i) => office.signIn(i % 2 ? 'rami' : 'salma')))
  assert.equal(new Set(devices.map((d) => d.number)).size, 8, 'devices that sign in together get different numbers')
  const { bill } = await devices[0]!.save({ customerId: ahmad, lines: [[item, '1', '700']] })
  const answers = await Promise.all(devices.map((device, i) => i % 2
    ? device.send('POST', '/api/cancellations', device.cancellation(bill.id))
    : device.sendBill(device.draft({ customerId: ahmad, lines: [[item, '1', '600']], corrects: { billId: bill.id, reason: '' } }))))
  assert.equal(answers.filter((a) => a.status === 200).length, 1)
  for (const { status, body } of answers.filter((a) => a.status !== 200)) {
    assert.deepEqual([status, body.problems[0]!.code, body.problems[0]!.message], [409, 'already-cancelled', `الفاتورة ${billNumber(bill)} ملغاة من قبل.`])
  }
  // A refused correction leaves nothing behind: not its bill, not its number.
  const { bills } = await devices[0]!.books()
  const replacements = bills.filter((b) => b.bill.corrects?.billId === bill.id)
  assert.ok(replacements.length <= 1)
  assert.equal(bills.find((b) => b.bill.id === bill.id)!.reversal!.replacementId, replacements[0]?.bill.id ?? null)
})

test('S0-a: the numbers of a device have no gaps and are never used twice', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const lines: [string, string, string][] = [[item, '1', '500']]
  // Two bills with the same number at the same moment.
  const two = await Promise.all([device.sendBill(device.draft({ customerId: ahmad, lines })), device.sendBill(device.draft({ customerId: ahmad, lines }))])
  assert.deepEqual(two.map((a) => a.status).sort(), [200, 409])
  for (const serial of [1, 3]) {
    const answer = await device.sendBill({ ...device.draft({ customerId: ahmad, lines }), serial })
    assert.deepEqual([answer.status, answer.body.problems[0]!.code], [409, 'serial'])
    device.serial = 1
  }
  const other = await office.signIn('salma')
  const foreign = await other.sendBill({ ...device.draft({ customerId: ahmad, lines }) })
  assert.deepEqual([foreign.status, foreign.body.problems[0]!.code], [409, 'other-device'])
  assert.equal((await device.books()).device.nextSerial, 2)
})

test('the rates come latest day first, so a back-dated rate typed today does not outrank today', async () => {
  const device = await office.signIn('rami')
  const today = (await device.books()).rates[0]!
  const backDated = { id: randomUUID(), date: '2026-12-01', rate: '99', madeAt: '2026-12-29T06:05:00Z' }
  assert.equal((await device.send('POST', '/api/rates', backDated)).status, 200)
  const { rates } = await device.books()
  assert.deepEqual(rates[0], today)
  assert.deepEqual(rates.map((r) => r.date), rates.map((r) => r.date).sort().reverse())
})

test('a copy of the books is of one moment, also when a bill is saved while it is read', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const count = async (db: pg.PoolClient) => (await db.query('select count(*)::int as n from bills')).rows[0].n
  await inCompany(office.pool, office.companies[0].id, 'read', async (db) => {
    const before = await count(db)
    await device.save({ customerId: ahmad, lines: [[item, '1', '500']] })
    assert.equal(await count(db), before)
  })
})

test('the server believes nothing that a device calculated', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const bill = device.draft({ customerId: ahmad, lines: [[item, '10', '500']], paid: { SYP: '2000', USD: '0' } })
  const { result } = calculateBill(bill)
  const send = (changed: object) => device.send('POST', '/api/bills', { bill, result, ...changed })

  // S0-d: every part of the device's result is compared, not only its totals.
  const [first, ...others] = result!.entry
  for (const changed of [{ lineTotals: ['4999.99'] }, { total: '5000.01' }, { paid: '1999.99' }, { entry: others }, { entry: [{ ...first!, account: 'cash-usd' }, ...others] }]) {
    const answer = await send({ result: { ...result, ...changed } })
    assert.deepEqual([answer.status, answer.body.problems[0]!.code], [409, 'result-differs'], JSON.stringify(changed))
  }
  const cheaper = await send({ result: { ...result, remainder: '2999.99' } })
  assert.deepEqual([cheaper.status, cheaper.body.problems[0]!.code], [409, 'result-differs'])
  assert.match(cheaper.body.reference, /^[2-9A-Z]{8}$/)
  assert.ok(office.log.some((line) => line.includes(cheaper.body.reference) && line.includes('result-differs')))

  for (const wrong of [
    { bill: { ...bill, paid: { SYP: 2000, USD: '0' } } }, // an amount as a JSON number
    { bill: { ...bill, discount: '5' } },
    { bill: { ...bill, date: '2026-02-30' } },
    { bill: { ...bill, madeAt: '0000-01-01T00:00:00Z' } },
    { bill: { ...bill, corrects: { billId: bill.id, reason: 'a\0b' } } },
    { result: undefined },
  ]) assert.deepEqual((await send(wrong)).status, 400, JSON.stringify(wrong))

  // The rules of the bill are applied again on the server: here a debt of the unnamed customer.
  const unnamed = await send({ bill: { ...bill, customerId: null } })
  assert.deepEqual([unnamed.status, unnamed.body.problems[0]!.code], [422, 'unnamed-debt'])
  const tomorrow = await send({ bill: { ...bill, date: '2026-12-30', madeAt: '2026-12-30T06:00:00Z' } })
  assert.deepEqual([tomorrow.status, tomorrow.body.problems[0]!.code], [422, 'future-date'])
  const warning = await send({ bill: { ...bill, dollarWarning: { textFrom: '2020-01-01', shownAt: bill.madeAt } } })
  assert.deepEqual([warning.status, warning.body.problems[0]!.code], [422, 'unknown-warning'])
  assert.equal((await device.books()).device.nextSerial, 1, 'nothing was saved')
})

test('a cancellation is dated on its own day, not before the bill, and an unknown or own bill is refused', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const { bill } = await device.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const refused = async (change: object, status: number, code: string) => {
    const answer = await device.send('POST', '/api/cancellations', { ...device.cancellation(bill.id), ...change })
    assert.deepEqual([answer.status, answer.body.problems[0]!.code], [status, code])
  }
  await refused({ date: '2026-12-28' }, 422, 'correction-date')
  await refused({ date: '2026-12-28', madeAt: '2026-12-28T06:00:00Z' }, 422, 'before-bill')
  await refused({ billId: randomUUID() }, 404, 'unknown-bill')
  const itself = device.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
  const answer = await device.sendBill({ ...itself, corrects: { billId: itself.id, reason: '' } })
  assert.deepEqual([answer.status, answer.body.problems[0]!.code], [404, 'unknown-bill'])
  assert.equal((await device.books()).bills.find((b) => b.bill.id === bill.id)!.reversal, null)
  assert.equal((await device.books()).device.nextSerial, 2)

  const done = await device.send('POST', '/api/cancellations', device.cancellation(bill.id))
  assert.equal(done.status, 200)
  await refused({}, 409, 'already-cancelled')
})

test('the dollar warning is a dated text, and the bill records which one was shown, to whom and when (D17)', async () => {
  const { item } = names(office)
  const device = await office.signIn('salma')
  const books = await device.books()
  assert.match(books.dollarWarnings[0]!.text, /^بحسب تعاميم كانون الأول 2026/)

  // A text prepared for later is neither offered nor accepted before its day.
  const owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
  await owner.query(`insert into legal_texts values ('dollar-warning', '2027-02-01', 'نص لاحق')`)
  await owner.end()
  assert.deepEqual((await device.books()).dollarWarnings, books.dollarWarnings)
  const early = await device.sendBill(device.draft({ currency: 'USD', lines: [[item, '1', '4']], paid: { SYP: '0', USD: '4' }, dollarWarning: { textFrom: '2027-02-01', shownAt: office.clock.now.toISOString() } }))
  assert.deepEqual([early.status, early.body.problems[0]!.code], [422, 'unknown-warning'])
  const now = office.clock.now
  office.clock.now = new Date('2027-01-31T21:30:00Z') // 1 February in Syria
  assert.equal((await (await office.signIn('salma', device.token)).books()).dollarWarnings[0]!.textFrom, '2027-02-01')
  office.clock.now = now
  const seller = await office.signIn('salma')
  const { bill, userId } = await seller.save({ currency: 'USD', lines: [[item, '1', '4']], paid: { SYP: '0', USD: '4' } })
  assert.deepEqual(bill.dollarWarning, { textFrom: books.dollarWarnings[0]!.textFrom, shownAt: office.clock.now.toISOString() })
  assert.equal(userId, books.userId)
})

test('an unexpected error is told in Arabic with a reference, and neither the answer nor the log quotes the books', async () => {
  const device: Device = await office.signIn('rami')
  const name = 'اسم لا يجوز أن يظهر في السجل'
  // A customer that passes the program and is then refused by a rule of the database.
  const owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
  await owner.query(`alter table customers add constraint broken check (name <> '${name}')`)
  const answer = await device.send('POST', '/api/customers', { id: randomUUID(), name, whatsapp: null, madeAt: '2026-12-29T06:00:00Z' })
  await owner.query('alter table customers drop constraint broken')
  await owner.end()
  assert.equal(answer.status, 500)
  assert.match(answer.body.problems[0]!.message, /^حدث خطأ غير متوقع/)
  const line = office.log.find((l) => l.includes(answer.body.reference) && l.includes('failed'))!
  assert.ok(line.includes('broken'), 'the log names the rule that failed')
  assert.ok(!office.log.join('').includes(name))
  assert.ok(!office.log.join('').includes(device.token))
})

test('a name that nobody can see is refused, and an address that cannot be read gets the usual answer', async () => {
  const device = await office.signIn('rami')
  const madeAt = '2026-12-29T06:00:00Z'
  const item = { name: 'مادة', unit: '%', price: '1', currency: 'SYP', madeAt }
  for (const nothing of ['', '\u202a', ' \u200f\u2069 ', '\u3164', '\u2800', '\u064b']) {
    for (const [url, card, message] of [
      ['/api/customers', { name: nothing, whatsapp: null, madeAt }, 'أدخل الاسم.'],
      ['/api/items', { ...item, name: nothing }, 'أدخل الاسم.'],
      ['/api/items', { ...item, unit: nothing }, 'أدخل الوحدة، مثل قطعة أو كيلو.'],
    ] as const) {
      const answer = await device.send('POST', url, { id: randomUUID(), ...card })
      assert.deepEqual([answer.status, answer.body.problems[0]!.message], [422, message], JSON.stringify(nothing))
    }
  }
  assert.equal((await device.send('POST', '/api/items', { id: randomUUID(), ...item })).status, 200)
  const answer = await device.send('GET', '/api/%zz')
  assert.equal(answer.status, 400)
  assert.match(answer.body.problems[0]!.message, /^تعذّر فهم الطلب/)
  assert.ok(office.log.some((line) => line.includes(answer.body.reference)))
})

test('a bill that is already saved is answered as saved, also after the rules have changed', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const bill = device.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
  const saved = await device.sendBill(bill)
  // A result that today's rules do not give is what an older program sends.
  const { result } = calculateBill(bill)
  const again = await device.send('POST', '/api/bills', { bill, result: { ...result, remainder: '499.00' } })
  assert.deepEqual([again.status, again.body], [200, saved.body])
})
