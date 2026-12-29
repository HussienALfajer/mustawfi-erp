// I12: no route returns another company's data, and no answer reveals that it exists.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import pg from 'pg'
import { calculateBill, type BillInput } from '@mustawfi/books'
import type { PostedBill } from '../src/posting.ts'
import { names, openOffice, type Device, type Office } from './office.ts'

let office: Office
let ours: Device
let theirs: Device
let theirBill: PostedBill
let theirIds: string[]

async function open(options?: { withoutRowSecurity: boolean }) {
  office = await openOffice(options)
  ours = await office.signIn('rami')
  theirs = await office.signIn('nader')
  const { customers, items } = office.companies[1]
  theirBill = await theirs.save({ customerId: customers[1]!, lines: [[items[0]!, '3', '75.5']] })
  const books = await theirs.books()
  theirIds = [books.company.id, books.userId, theirBill.bill.id, ...books.customers.map((c) => c.id), ...books.items.map((i) => i.id), ...books.rates.map((r) => r.id)]
}
before(() => open())
after(() => office.close())

/** The answer without its reference, which is different every time. */
const withoutReference = ({ status, body: { reference: _, ...body } }: { status: number; body: { reference: string } }) => ({ status, body })

const covered: Record<string, () => Promise<void>> = {
  'GET /api/health': async () => {
    assert.deepEqual((await office.app.inject('/api/health')).json(), { ok: true })
  },
  'POST /api/sign-in': async () => {
    // An unknown name and a wrong password get the same answer.
    const attempt = async (username: string) => {
      const answer = await office.app.inject({ method: 'POST', url: '/api/sign-in', headers: { 'device-time': office.clock.now.toISOString() }, payload: { username, password: 'wrong', previousToken: null } })
      return withoutReference({ status: answer.statusCode, body: answer.json() })
    }
    assert.deepEqual(await attempt('nader'), await attempt('nobody'))
    assert.equal((await attempt('nader')).status, 401)
    // A session of the other company, brought along at sign-in, neither ends nor gives its device number.
    const stranger = await office.signIn('rami', theirs.token)
    assert.ok((await ours.books()).device.number < stranger.number, 'a new device of ours')
    await theirs.books()
  },
  'POST /api/sign-out': async () => {
    const leaving = await office.signIn('rami')
    assert.equal((await leaving.send('POST', '/api/sign-out')).status, 200)
    assert.equal((await leaving.send('GET', '/api/books')).status, 401)
    await theirs.books()
  },
  'GET /api/books': async () => {
    const text = JSON.stringify(await ours.books())
    for (const secret of [...theirIds, 'نادر', 'هدى', 'صابون', 'زبون الشركة الثانية', 'ثانية']) assert.ok(!text.includes(secret), secret)
  },
  'POST /api/customers': () => sameIdInBoth('/api/customers', theirBill.bill.customerId!, { name: 'زبوننا', whatsapp: null }),
  'POST /api/items': () => sameIdInBoth('/api/items', theirBill.bill.lines[0]!.itemId, { name: 'مادتنا', unit: 'قطعة', price: '1', currency: 'SYP' }),
  'POST /api/rates': async () => {
    const rates = (await theirs.books()).rates
    await sameIdInBoth('/api/rates', rates[0]!.id, { date: '2026-12-29', rate: '130' })
  },
  'POST /api/bills': async () => {
    const { ahmad, item } = names(office)
    const draft = ours.draft({ customerId: ahmad, lines: [[item, '1', '500']] })
    const send = async (bill: BillInput) => withoutReference(await ours.send('POST', '/api/bills', { bill, result: calculateBill(bill).result }))
    const [customer, stock] = [office.companies[1].customers[0]!, office.companies[1].items[1]!]
    for (const [theirOne, invented] of [
      [{ customerId: customer }, { customerId: randomUUID() }],
      [{ lines: [{ itemId: stock, quantity: '1', unitPrice: '1' }] }, { lines: [{ itemId: randomUUID(), quantity: '1', unitPrice: '1' }] }],
      [{ corrects: { billId: theirBill.bill.id, reason: '' } }, { corrects: { billId: randomUUID(), reason: '' } }],
    ]) {
      const answer = await send({ ...draft, ...theirOne })
      assert.ok(answer.status === 422 || answer.status === 404, JSON.stringify(answer))
      assert.deepEqual(answer, await send({ ...draft, ...invented }))
    }
    // The id of their bill is free for us, so it does not reveal that it is taken.
    assert.equal((await ours.sendBill({ ...draft, id: theirBill.bill.id })).status, 200)
  },
  'POST /api/cancellations': async () => {
    const answer = await ours.send('POST', '/api/cancellations', ours.cancellation(randomUUID()))
    assert.equal(answer.status, 404)
    // `theirs` second bill, whose id we never used ourselves.
    const { bill } = await theirs.save({ lines: [[office.companies[1].items[0]!, '1', '10']], paid: { SYP: '10', USD: '0' } })
    assert.deepEqual(withoutReference(await ours.send('POST', '/api/cancellations', ours.cancellation(bill.id))), withoutReference(answer))
    theirIds.push(bill.id)
  },
}

/** An id that the other company uses is free here, and theirs stays as it was. */
async function sameIdInBoth(url: string, id: string, card: object) {
  const before = await theirs.books()
  const answer = await ours.send('POST', url, { id, madeAt: '2026-12-29T06:00:00Z', ...card })
  assert.equal(answer.status, 200, JSON.stringify(answer.body))
  assert.deepEqual(await theirs.books(), before)
}

async function checkEveryRoute() {
  const routes = [...office.app.printRoutes({ commonPrefix: false }).matchAll(/^\S* ?(\/\S+) \(([^)]+)\)$/gm)]
    .flatMap(([, path, methods]) => methods!.split(', ').filter((m) => m !== 'HEAD').map((method) => `${method} ${path}`))
  assert.deepEqual(routes.sort(), Object.keys(covered).sort(), 'a new route needs a check of its own')
  await covered['GET /api/books']!()
  const before = await theirs.books()
  for (const check of Object.values(covered)) if (check !== covered['GET /api/books']) await check()
  // Apart from the one bill that they saved themselves above, nothing of theirs changed.
  const { bills, device: _, ...rest } = await theirs.books()
  const { bills: billsBefore, device: __, ...restBefore } = before
  assert.deepEqual(rest, restBefore)
  assert.deepEqual(bills.filter((b) => billsBefore.some((old) => old.bill.id === b.bill.id)), billsBefore)
}

test('I12: every route is covered here, and none gives anything away', checkEveryRoute)

test('without a valid session every route except two is closed', async () => {
  for (const route of Object.keys(covered)) {
    const [method, url] = route.split(' ') as ['GET' | 'POST', string]
    if (url === '/api/health' || url === '/api/sign-in') continue
    for (const authorization of [undefined, 'Bearer', `Bearer ${'A'.repeat(43)}`, `Basic ${ours.token}`]) {
      const answer = await office.app.inject({ method, url, headers: authorization ? { authorization } : {}, ...(method === 'POST' && { payload: {} }) })
      assert.equal(answer.statusCode, 401, `${route} ${authorization}`)
    }
  }
})

test('the database itself keeps companies apart, also when a query forgets to ask for one', async () => {
  const db = new pg.Client({ connectionString: office.database.appUrl })
  await db.connect()
  const { rows: tables } = await db.query(`
    select c.relname as name, c.relrowsecurity as separated from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') order by 1`)
  const shared = ['legal_texts', 'migrations']
  assert.deepEqual(tables.filter((t) => !t.separated).map((t) => t.name), shared, 'a new table needs row-level security')

  const [a, b] = office.companies
  for (const { name } of tables.filter((t) => t.separated)) {
    const company = name === 'companies' ? 'id' : 'company_id'
    if (name === 'sessions') {
      await assert.rejects(db.query('select * from sessions'), /permission denied/)
      continue
    }
    assert.equal((await db.query(`select count(*)::int as n from ${name}`)).rows[0].n, 0, `${name} without a company`)
    await db.query(`select set_config('mustawfi.company', $1, false)`, [a.id])
    const seen = (await db.query(`select distinct ${company} as company from ${name}`)).rows.map((r) => r.company)
    assert.ok(seen.every((id) => id === a.id), name)
    await db.query(`select set_config('mustawfi.company', '', false)`)
  }
  await assert.rejects(db.query('select password from users'), /permission denied/)

  // Writing into another company, or pointing at its rows, fails as well.
  await db.query(`select set_config('mustawfi.company', $1, false)`, [a.id])
  const user = (await ours.books()).userId
  await assert.rejects(db.query(`insert into customers (company_id, id, name, made_at, user_id, device) values ($1, $2, 'x', now(), $3, 1)`,
    [b.id, randomUUID(), theirIds[1]]), /row-level security/)
  await assert.rejects(db.query(
    `insert into bills (company_id, id, device, serial, date, customer_id, currency, paid_syp, paid_usd, total, paid, remainder, made_at, true_time, user_id)
     values ($1, $2, 1, 999, '2026-12-29', $3, 'SYP', 0, 0, 1, 0, 1, now(), now(), $4)`, [a.id, randomUUID(), b.customers[0], user]), /foreign key/)
  await db.end()
})

test('I12 again with the database rules switched off: the program keeps companies apart by itself', async () => {
  await office.close()
  await open({ withoutRowSecurity: true })
  await checkEveryRoute()
})
