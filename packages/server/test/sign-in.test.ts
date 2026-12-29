// Guessing passwords is slowed down, and a session ends.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, afterEach, before, test } from 'node:test'
import { calculateBill } from '@mustawfi/books'
import { network } from '../src/sign-in-limit.ts'
import { names, openOffice, password, type Office } from './office.ts'

const minutes = 60_000
const days = 24 * 60 * minutes
const start = new Date('2026-12-29T06:00:00Z')

let office: Office
before(async () => { office = await openOffice() })
after(() => office.close())
// Every test begins when the attempts of the one before are forgotten.
let begin = start
afterEach(() => { begin = office.clock.now = new Date(office.clock.now.getTime() + 16 * minutes) })

const later = (time: number) => { office.clock.now = new Date(begin.getTime() + time) }

async function attempt(username: string, word: string, address = '192.0.2.1', previousTokens: string[] = []) {
  const answer = await office.app.inject({
    method: 'POST', url: '/api/sign-in', remoteAddress: address,
    headers: { 'device-time': office.clock.now.toISOString() }, payload: { username, password: word, previousTokens },
  })
  return { status: answer.statusCode, problem: answer.json().problems?.[0] }
}
const times = async (count: number, job: (i: number) => Promise<{ status: number }>) => {
  const answers = await Promise.all(Array.from({ length: count }, (_, i) => job(i)))
  return (status: number) => answers.filter((a) => a.status === status).length
}

test('after ten wrong passwords even the right one is refused for a while, from that address only', async () => {
  // At the same moment, so that nobody gets more attempts by hurrying.
  const count = await times(14, () => attempt('rami', 'wrong'))
  assert.deepEqual([count(401), count(429)], [10, 4])
  const refused = await attempt('rami', password)
  assert.deepEqual([refused.status, refused.problem], [429, { code: 'too-many-attempts', field: 'password', message: 'محاولات دخول كثيرة. حاول من جديد بعد الساعة 09:16.' }])
  assert.equal((await attempt('salma', password)).status, 200, 'another user at the same address')
  assert.equal((await attempt('rami', password, '192.0.2.2')).status, 200, 'the same user elsewhere')
  later(14 * minutes)
  assert.equal((await attempt('rami', password)).status, 429)
  later(16 * minutes)
  assert.equal((await attempt('rami', password)).status, 200)
})

test('one address cannot try many names, and one name cannot be tried from many addresses', async () => {
  const many = await times(40, (i) => attempt(`user${i}`, 'wrong', '192.0.2.10'))
  assert.deepEqual([many(401), many(429)], [30, 10])
  const spread = await times(110, (i) => attempt('salma', 'wrong', `198.51.100.${i}`))
  assert.deepEqual([spread(401), spread(429)], [100, 10])
})

test('nobody can lock a user out on a device where this user has signed in before', async () => {
  const { token } = await office.signIn('rami')
  const { token: colleague } = await office.signIn('salma')
  await times(100, (i) => attempt('rami', 'wrong', `198.51.100.${i % 50}`))
  await times(30, (i) => attempt(`user${i}`, 'wrong', '192.0.2.30'))
  assert.equal((await attempt('rami', password, '192.0.2.30')).status, 429)
  // The token of someone else, also of a colleague, is no way round the limit.
  assert.equal((await attempt('rami', password, '192.0.2.30', [colleague, 'A'.repeat(43)])).status, 429)
  const count = await times(12, () => attempt('rami', 'wrong', '192.0.2.30', [token]))
  assert.deepEqual([count(401), count(429)], [10, 2], 'on a known device ten mistakes are the limit as well')
  office.clock.now = new Date(office.clock.now.getTime() + 16 * minutes)
  await times(100, (i) => attempt('rami', 'wrong', `198.51.100.${i % 50}`))
  assert.equal((await attempt('rami', password, '192.0.2.30', [token])).status, 200)
})

test('signing in correctly uses up no attempts, and mistakes before it still count', async () => {
  for (let i = 0; i < 9; i++) assert.equal((await attempt('nader', 'wrong')).status, 401)
  const count = await times(12, () => attempt('nader', password))
  assert.ok(count(200) >= 1)
  assert.equal((await attempt('nader', password)).status, 200)
  assert.equal((await attempt('nader', 'wrong')).status, 401)
  assert.equal((await attempt('nader', 'wrong')).status, 429)
})

test('the address is the one that a proxy on this machine names, and no other sender is believed', async () => {
  const from = async (remoteAddress: string, forwarded: string) => {
    const answer = await office.app.inject({
      method: 'POST', url: '/api/sign-in', remoteAddress,
      headers: { 'device-time': office.clock.now.toISOString(), 'x-forwarded-for': forwarded }, payload: { username: 'rami', password: 'wrong', previousTokens: [] },
    })
    return { status: answer.statusCode }
  }
  const throughProxy = await times(12, (i) => from('127.0.0.1', `203.0.113.${i}`))
  assert.equal(throughProxy(401), 12)
  // Someone who sends the header themselves gains nothing, directly or in front of the proxy.
  const direct = await times(12, (i) => from('192.0.2.77', `203.0.113.${i}`))
  assert.equal(direct(401), 10)
  const invented = await times(12, (i) => from('127.0.0.1', `203.0.113.${100 + i}, 192.0.2.78`))
  assert.equal(invented(401), 10)
})

test('addresses of one IPv6 network count as one', () => {
  assert.equal(network('2001:db8:1:2::5'), network('2001:db8:1:2:aaaa:bbbb:cccc:dddd'))
  assert.notEqual(network('2001:db8:1:2::5'), network('2001:db8:1:3::5'))
  assert.equal(network('::ffff:192.0.2.1'), '192.0.2.1')
  assert.equal(network('192.0.2.1:50123'), '192.0.2.1')
  assert.equal(network('[2001:db8:1:2::5]:443'), network('2001:db8:1:2::6'))
  assert.equal(network('::1'), '0:0:0:0')
  assert.equal(network('fe80::1%eth0'), 'fe80:0:0:0')
})

test('a session ends by signing out, after 30 days without use and after 180 days in any case', async () => {
  const status = async (device: { send(method: 'GET', url: string): Promise<{ status: number }> }) => (await device.send('GET', '/api/books')).status
  const [left, unused, used] = [await office.signIn('rami'), await office.signIn('rami'), await office.signIn('rami')]
  assert.equal((await left.send('POST', '/api/sign-out')).status, 200)
  assert.deepEqual([await status(left), await status(unused)], [401, 200])
  for (let day = 29; day < 180; day += 29) {
    later(day * days)
    assert.equal(await status(used), 200, `day ${day}`)
  }
  assert.equal(await status(unused), 401)
  later(179 * days)
  assert.equal(await status(used), 200)
  later(181 * days)
  assert.equal(await status(used), 401)
})

test('a device that signs in again keeps its number and its series, and its old session ends', async () => {
  const { ahmad, item } = names(office)
  const first = await office.signIn('rami')
  await first.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const second = await office.signIn('salma', first.token)
  assert.equal(second.number, first.number)
  assert.equal((await second.books()).device.nextSerial, 2)
  assert.equal((await first.send('GET', '/api/books')).status, 401)
  // Also from a session that has ended already.
  await second.send('POST', '/api/sign-out')
  assert.equal((await office.signIn('rami', second.token)).number, first.number)
  // However long the list of a device has become, it does not lock the device out.
  const long = await office.signIn('rami', second.token, ...Array.from({ length: 500 }, (_, i) => `${i}`.padStart(43, 'A')))
  assert.equal(long.number, first.number)
  // One device used for two companies: each finds its own number again.
  const there = await office.signIn('nader', second.token)
  const back = await office.signIn('rami', there.token, second.token)
  assert.equal(back.number, first.number)
  assert.equal((await office.signIn('nader', back.token, there.token)).number, there.number)
  // Two copies of one device cannot both go on giving out its numbers.
  const [one, two] = [await office.signIn('rami', back.token), await office.signIn('rami', back.token)]
  assert.equal(one.number, two.number)
  assert.deepEqual([(await one.send('GET', '/api/books')).status, (await two.send('GET', '/api/books')).status], [401, 200])
  // A token that never existed gives a new device, not an error.
  assert.notEqual((await office.signIn('rami', 'A'.repeat(43))).number, first.number)
})

test('what one user made on a device is never saved in the name of the next', async () => {
  const { ahmad, item } = names(office)
  const rami = await office.signIn('rami')
  const { bill } = await rami.save({ customerId: ahmad, lines: [[item, '1', '500']] })
  const madeAt = rami.now().toISOString()
  const unsent = [
    ['/api/customers', { id: randomUUID(), name: 'زبون', whatsapp: null, madeAt }],
    ['/api/items', { id: randomUUID(), name: 'مادة', unit: 'قطعة', price: '1', currency: 'SYP', madeAt }],
    ['/api/rates', { id: randomUUID(), date: rami.cancellation('').date, rate: '130', madeAt }],
    ['/api/cancellations', rami.cancellation(bill.id)],
  ] as const
  const draft = rami.draft({ customerId: ahmad, lines: [[item, '1', '300']] })
  const sale = { bill: draft, result: calculateBill(draft).result }

  const salma = await office.signIn('salma', rami.token)
  assert.equal(salma.number, rami.number)
  for (const [url, body] of [...unsent, ['/api/bills', sale]] as const) {
    const answer = await salma.send('POST', url, { ...body, userId: rami.userId })
    assert.deepEqual([answer.status, answer.body.problems[0]!.code], [409, 'other-user'], url)
  }
  // What was saved before is still recognised, with its author.
  const saved = await salma.send<{ userId: string }>('POST', '/api/bills', { bill, result: calculateBill(bill).result, userId: rami.userId })
  assert.deepEqual([saved.status, saved.body.userId], [200, rami.userId])

  const again = await office.signIn('rami', salma.token)
  for (const [url, body] of [['/api/bills', sale], ...unsent] as const) assert.equal((await again.send('POST', url, body)).status, 200, url)
})
