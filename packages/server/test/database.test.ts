// What the database guarantees by itself, whatever the program does.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { after, before, test } from 'node:test'
import * as fc from 'fast-check'
import pg from 'pg'
import { Decimal } from '@mustawfi/books'
import { migrate } from '../src/migrate.ts'
import { names, openOffice, type Office } from './office.ts'

let office: Office
let owner: pg.Client
before(async () => {
  office = await openOffice()
  owner = new pg.Client({ connectionString: office.database.ownerUrl })
  await owner.connect()
})
after(async () => {
  await owner.end()
  await office.close()
})

test('posted documents cannot be changed or erased, not even by the owner of the tables', async () => {
  const { ahmad, item } = names(office)
  const device = await office.signIn('rami')
  const { bill } = await device.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  await device.send('POST', '/api/cancellations', device.cancellation(bill.id))
  const app = new pg.Client({ connectionString: office.database.appUrl })
  await app.connect()
  await app.query(`select set_config('mustawfi.company', $1, false)`, [office.companies[0].id])
  for (const table of ['bills', 'bill_lines', 'reversals', 'entries', 'entry_lines', 'rates']) {
    for (const change of [`update ${table} set company_id = company_id`, `delete from ${table}`, `truncate ${table} cascade`]) {
      await assert.rejects(app.query(change), /permission denied/, change)
      await assert.rejects(owner.query(change), /never changed or erased/, change)
    }
  }
  await app.end()

  // The program holds a lock so that this never happens; the database refuses it as well.
  await assert.rejects(owner.query(`insert into reversals select company_id, gen_random_uuid(), bill_id, null, date, reason, made_at, true_time, user_id, device from reversals`),
    /reversals_company_id_bill_id_key/)
  await assert.rejects(owner.query(`insert into bills (company_id, id, device, serial, date, customer_id, currency, paid_syp, paid_usd, total, paid, remainder, made_at, true_time, user_id)
    select company_id, gen_random_uuid(), device, serial, date, customer_id, currency, paid_syp, paid_usd, total, paid, remainder, made_at, true_time, user_id from bills`),
  /bills_company_id_device_serial_key/)
})

test('I1: an entry that does not balance cannot be committed, and a line must equal its amount at its rate', async () => {
  const { ahmad, item } = names(office)
  const { bill } = await (await office.signIn('rami')).save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const add = (...lines: string[]) => owner.query(`
    begin;
    insert into reversals select company_id, gen_random_uuid(), id, null, date, '', made_at, true_time, user_id, device from bills where id = '${bill.id}';
    insert into entries values ('${office.companies[0].id}', '${bill.id}', 'reversal', '2026-12-29');
    ${lines.map((line, i) => `insert into entry_lines values ('${office.companies[0].id}', '${bill.id}', 'reversal', ${i + 1}, ${line});`).join('\n')}
    set constraints entry_balances immediate; -- before the other rules, which these entries break as well
    commit`).finally(() => owner.query('rollback'))
  await assert.rejects(add(), /does not balance/)
  await assert.rejects(add(`'sales', null, 'debit', 'SYP', 500, 1, 500`, `'cash-syp', null, 'credit', 'SYP', 499.99, 1, 499.99`), /does not balance/)
  await assert.rejects(add(`'sales', null, 'debit', 'USD', 4.15, 121.5, 504.22`, `'cash-syp', null, 'credit', 'SYP', 504.22, 1, 504.22`), /check constraint/)
  await assert.rejects(add(`'sales', null, 'debit', 'SYP', 500, 1, 500`, `'customers', null, 'credit', 'SYP', 500, 1, 500`), /check constraint/)
})

test('nothing is added to a posted document later, and no document is committed half', async () => {
  const { ahmad, item } = names(office)
  const company = office.companies[0].id
  const { bill } = await (await office.signIn('rami')).save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const app = new pg.Client({ connectionString: office.database.appUrl })
  await app.connect()
  await app.query(`select set_config('mustawfi.company', $1, false)`, [company])
  const attempt = async (rule: RegExp, sql: string) => {
    await assert.rejects(app.query(`begin; ${sql}; commit`), rule, sql)
    await app.query('rollback')
  }
  await attempt(/already posted/, `insert into entry_lines values
    ('${company}', '${bill.id}', 'bill', 8, 'cash-syp', null, 'debit', 'SYP', 777, 1, 777),
    ('${company}', '${bill.id}', 'bill', 9, 'sales', null, 'credit', 'SYP', 777, 1, 777)`)
  await attempt(/already posted/, `insert into bill_lines values ('${company}', '${bill.id}', 9, '${item}', 1, 1, 1)`)
  // The reversal's entry without the reversal itself, and the other way round.
  await attempt(/already posted/, `insert into entries values ('${company}', '${bill.id}', 'reversal', '2026-12-29')`)
  await attempt(/incomplete/, `insert into reversals select company_id, gen_random_uuid(), id, null, date, '', made_at, true_time, user_id, device from bills where id = '${bill.id}'`)
  const copy = `insert into bills (company_id, id, device, serial, date, customer_id, currency, paid_syp, paid_usd, total, paid, remainder, made_at, true_time, user_id)
    select company_id, '00000000-0000-4000-8000-00000000000f', device, serial + 1, date, customer_id, currency, paid_syp, paid_usd, total, paid, remainder, made_at, true_time, user_id from bills where id = '${bill.id}'`
  await attempt(/incomplete/, copy)
  await attempt(/incomplete/, `${copy}; insert into bill_lines values ('${company}', '00000000-0000-4000-8000-00000000000f', 1, '${item}', 1, 500, 500)`)
  await app.end()
})

test('an entry that balances but says something else than its bill cannot be committed', async () => {
  const { ahmad, nour, item } = names(office)
  const company = office.companies[0].id
  const device = await office.signIn('rami')
  const { bill } = await device.save({ customerId: ahmad, currency: 'USD', lines: [[item, '10', '4.15']], paid: { SYP: '2000', USD: '5' } })
  const id = '00000000-0000-4000-8000-0000000000aa'
  const columns = `date, customer_id, currency, rate, paid_syp, paid_usd, total, paid, rounding, remainder, warning_from, warning_shown_at, made_at, true_time, user_id`
  const document = `begin;
    insert into bills (company_id, id, device, serial, ${columns}) select company_id, '${id}', device, serial + 1, ${columns} from bills where id = '${bill.id}';
    insert into bill_lines select company_id, '${id}', position, item_id, quantity, unit_price, total from bill_lines where bill_id = '${bill.id}';
    insert into entries select company_id, '${id}', kind, date from entries where bill_id = '${bill.id}';
    create temp table wanted on commit drop as select * from entry_lines where bill_id = '${bill.id}';`
  const post = (change: string, after = '') => owner.query(`${document} ${change};
    insert into entry_lines select company_id, '${id}', kind, position, account, customer_id, side, currency, amount, rate, base from wanted;
    ${after}; commit`).finally(() => owner.query('rollback'))
  const contradiction = /contradicts itself/
  const rebalance = `delete from wanted where account = 'rounding';
    insert into wanted select company_id, bill_id, 'bill', 40, 'rounding', null, case when off > 0 then 'credit' else 'debit' end, 'SYP', abs(off), 1, abs(off)
      from (select company_id, bill_id, sum(case side when 'debit' then base else -base end) as off from wanted group by 1, 2) as x where off <> 0`
  // Every change keeps the entry in balance, so only the comparison with the bill can notice it.
  for (const change of [
    `update wanted set amount = amount + 1, base = round((amount + 1) * rate, 2) where account in ('sales', 'customers')`,
    `update wanted set account = 'rounding' where account = 'sales'`,
    `update wanted set customer_id = '${nour}' where account = 'customers'`,
    `update wanted set currency = 'SYP', amount = base, rate = 1 where account = 'cash-usd'`,
    `update wanted set amount = amount + 1, base = round((amount + 1) * rate, 2) where account in ('sales', 'cash-usd')`,
    // A dollar line at another rate than the bill's, with the difference moved to the rounding in pounds.
    `update wanted set rate = rate + 1, base = round(amount * (rate + 1), 2) where account = 'sales'; ${rebalance}`,
  ]) await assert.rejects(post(change), contradiction, change)
  await assert.rejects(owner.query(`${document.replace('kind, date from entries', "kind, date - 1 from entries")}
    insert into entry_lines select company_id, '${id}', kind, position, account, customer_id, side, currency, amount, rate, base from wanted; commit`)
    .finally(() => owner.query('rollback')), contradiction, 'the entry on another day than the bill')

  const reversal = (change: string) => `
    insert into reversals (company_id, id, bill_id, date, reason, made_at, true_time, user_id, device)
      select company_id, gen_random_uuid(), id, date, '', made_at, true_time, user_id, device from bills where id = '${id}';
    insert into entries select company_id, bill_id, 'reversal', date from entries where bill_id = '${id}';
    update wanted set kind = 'reversal', side = case side when 'debit' then 'credit' else 'debit' end;
    ${change};
    insert into entry_lines select company_id, '${id}', kind, position, account, customer_id, side, currency, amount, rate, base from wanted`
  for (const change of [
    `update wanted set amount = amount + 1, base = round((amount + 1) * rate, 2) where account in ('sales', 'customers')`,
    `update wanted set side = case side when 'debit' then 'credit' else 'debit' end`,
    `update wanted set customer_id = '${nour}' where account = 'customers'`,
  ]) await assert.rejects(post('', reversal(change)), contradiction, change)
  // The same two documents without a change are accepted, so it is the change that was refused.
  await post('', reversal(''))
  assert.equal((await owner.query('select from entries where company_id = $1 and bill_id = $2', [company, id])).rowCount, 2)
})

test('no column holds money inexactly, and every whole-number column is known not to be money', async () => {
  const { rows } = await owner.query(`select table_name || '.' || column_name as name, data_type as type, numeric_scale as scale
    from information_schema.columns where table_schema = 'public'`)
  assert.deepEqual(rows.filter((c) => /^(real|double precision|money)$/.test(c.type)), [])
  assert.deepEqual(rows.filter((c) => c.type === 'numeric' && c.scale !== null), [], 'a fixed scale would round silently')
  const whole = new Set(rows.filter((c) => /int/.test(c.type)).map((c) => c.name.split('.')[1]))
  assert.deepEqual([...whole].sort(), ['device', 'number', 'position', 'serial'])
})

test('our decimals agree with those of PostgreSQL, a second implementation', async (t) => {
  const value = fc.tuple(fc.bigInt({ min: -(10n ** 15n), max: 10n ** 15n }), fc.integer({ min: 0, max: 6 }))
    .map(([units, places]) => Decimal.of(units.toString()).dividedBy(Decimal.of('1' + '0'.repeat(places)), places))
  const seed = process.env.SEED ? parseInt(process.env.SEED, 10) : randomInt(2 ** 31)
  t.diagnostic(`to repeat this run: SEED=${seed}`)
  const cases = await fc.sample(fc.tuple(value, value, fc.integer({ min: 0, max: 6 })), { seed, numRuns: 20_000 })
  const pairs = cases.filter(([, b]) => !b.isZero())
  // Halves, where rounding rules differ, are too rare in random values.
  for (const half of ['0.005', '-0.005', '1.115', '-2.675', '0.125', '504.225']) pairs.push([Decimal.of(half), Decimal.of('1'), 2])
  const { rows } = await owner.query(`
    select trim_scale(a + b)::text as plus, trim_scale(a - b)::text as minus, trim_scale(a * b)::text as times, a < b as less,
      trim_scale(round(a, p))::text as rounded,
      -- Exact: the quotient in units of the last place, halves away from zero, without a rounded division in between.
      trim_scale(sign(a) * sign(b) * div(2 * abs(a) * 10 ^ p::numeric + abs(b), 2 * abs(b)) / 10 ^ p::numeric)::text as divided
    from unnest($1::numeric[], $2::numeric[], $3::int[]) with ordinality as t (a, b, p, n) order by n`,
  [pairs.map(([a]) => a.toString()), pairs.map(([, b]) => b.toString()), pairs.map(([, , places]) => places)])
  pairs.forEach(([a, b, places], i) => assert.deepEqual({
    plus: a.plus(b).toString(), minus: a.minus(b).toString(), times: a.times(b).toString(), less: a.isLessThan(b),
    rounded: a.rounded(places).toString(), divided: a.dividedBy(b, places).toString(),
  }, rows[i], `${a.toString()} and ${b.toString()} to ${places}`))
})

test('the server starts only with a user to whom row-level security applies', async () => {
  const start = (url: string) => spawn(process.execPath, [fileURLToPath(new URL('../src/main.ts', import.meta.url))], { env: { ...process.env, DATABASE_URL: url, PORT: '0' } })
  const unsafe = start(office.database.ownerUrl)
  let complaint = ''
  unsafe.stderr.on('data', (text) => { complaint += text })
  assert.notEqual((await once(unsafe, 'exit'))[0], 0)
  assert.match(complaint, /owns no tables/)

  const safe = start(office.database.appUrl)
  const address = await new Promise<string>((resolve, reject) => {
    safe.stdout.on('data', (text) => {
      const found = /http:\/\/[\d.:]+/.exec(String(text))
      if (found) resolve(found[0])
    })
    safe.once('exit', () => reject(new Error('the server did not start')))
  })
  assert.deepEqual(await (await fetch(`${address}/api/health`)).json(), { ok: true })
  safe.kill()
  await once(safe, 'exit')
})

test('running the migrations again does nothing', async () => {
  assert.deepEqual(await migrate(office.database.ownerUrl), [])
})
