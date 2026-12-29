import type { FastifyInstance } from 'fastify'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type pg from 'pg'
import { calculateBill, dayInSyria, type BillInput, type DatedEntry, type Problem } from '@mustawfi/books'
import { buildApp } from '../src/app.ts'
import { openPool, requireSeparation } from '../src/database.ts'
import { addDemoCompanies, type DemoCompany } from '../src/demo.ts'
import type { PostedBill } from '../src/posting.ts'
import { startDatabase, type Database } from './postgres.ts'

export const password = 'only-for-tests'

/** The program as a user meets it: a database, a server with a clock that tests can move, two companies. */
export interface Office {
  database: Database
  app: FastifyInstance
  pool: pg.Pool
  companies: [DemoCompany, DemoCompany]
  clock: { now: Date }
  log: string[]
  signIn(username: string, ...previousTokens: string[]): Promise<Device>
  close(): Promise<void>
}

/**
 * `withoutRowSecurity` connects the server as the owner of the tables, to whom row-level security
 * does not apply, so that only the program itself keeps the companies apart.
 */
export async function openOffice({ withoutRowSecurity = false } = {}): Promise<Office> {
  const database = await startDatabase()
  const clock = { now: new Date('2026-12-29T06:00:00.000Z') } // 09:00 in Syria
  const companies = await addDemoCompanies(database.ownerUrl, password, '121.5', clock.now) as [DemoCompany, DemoCompany]
  const pool = openPool(withoutRowSecurity ? database.ownerUrl : database.appUrl, () => {})
  if (!withoutRowSecurity) await requireSeparation(pool)
  const log: string[] = []
  const app = buildApp({ pool, now: () => clock.now, log: { write: (line) => void log.push(line) } })
  return {
    database, app, pool, companies, clock, log,
    async signIn(username, ...previousTokens) {
      const answer = await app.inject({ method: 'POST', url: '/api/sign-in', headers: { 'device-time': clock.now.toISOString() }, payload: { username, password, previousTokens } })
      assert.equal(answer.statusCode, 200, answer.body)
      return new Device(app, clock, answer.json().token, answer.json().device, answer.json().userId)
    },
    async close() {
      await app.close()
      await pool.end()
      await database.stop()
    },
  }
}

/** The cards of the first company that the examples of the spec use. */
export function names({ companies: [{ customers, items }] }: Office) {
  return { ahmad: customers[0]!, nour: customers[1]!, item: items[0]! }
}

export interface Answer<T> {
  status: number
  body: T & { problems: Problem[]; reference: string }
  warnings: Problem[]
}

export interface Books {
  company: { id: string; name: string }
  userId: string
  device: { number: number; nextSerial: number }
  dollarWarnings: { textFrom: string; text: string }[]
  customers: { id: string; name: string; whatsapp: string | null }[]
  items: { id: string; name: string; price: string; currency: string }[]
  rates: { id: string; date: string; rate: string }[]
  bills: PostedBill[]
}

type Draft = Partial<Omit<BillInput, 'lines'>> & { lines: [itemId: string, quantity: string, unitPrice: string][] }

export class Device {
  readonly app: FastifyInstance
  readonly clock: { now: Date }
  readonly token: string
  readonly number: number
  readonly userId: string
  serial = 0
  /** How far the clock of this device is ahead of the right time, in milliseconds. */
  ahead = 0

  constructor(app: FastifyInstance, clock: { now: Date }, token: string, number: number, userId: string) {
    this.app = app
    this.clock = clock
    this.token = token
    this.number = number
    this.userId = userId
  }

  async send<T = object>(method: 'GET' | 'POST', url: string, payload?: object): Promise<Answer<T>> {
    const headers = { authorization: `Bearer ${this.token}`, 'device-time': this.now().toISOString() }
    const answer = await this.app.inject({ method, url, headers, ...(payload && { payload: { userId: this.userId, ...payload } }) })
    const { saved, warnings = [], ...rest } = answer.json()
    return { status: answer.statusCode, body: saved ?? rest, warnings }
  }

  /** What this device believes the time is. */
  now(): Date {
    return new Date(this.clock.now.getTime() + this.ahead)
  }

  async books(): Promise<Books> {
    const answer = await this.send<Books>('GET', '/api/books')
    assert.equal(answer.status, 200)
    return answer.body
  }

  /** A bill with this device's next number, made now, ready to send. */
  draft({ lines, ...rest }: Draft): BillInput {
    return {
      id: randomUUID(),
      device: this.number,
      serial: this.serial + 1,
      madeAt: this.now().toISOString(),
      date: dayInSyria(this.now()),
      customerId: null,
      currency: 'SYP',
      rate: '121.50',
      rounding: null,
      dollarWarning: { textFrom: '2026-12-16', shownAt: this.now().toISOString() },
      corrects: null,
      paid: { SYP: '0', USD: '0' },
      ...rest,
      lines: lines.map(([itemId, quantity, unitPrice]) => ({ itemId, quantity, unitPrice })),
    }
  }

  async sendBill(bill: BillInput): Promise<Answer<PostedBill>> {
    const { result } = calculateBill(bill)
    assert.ok(result, 'the device itself would refuse this bill')
    const answer = await this.send<PostedBill>('POST', '/api/bills', { bill, result })
    if (answer.status === 200 && bill.serial > this.serial) this.serial = bill.serial
    return answer
  }

  async save(draft: Draft): Promise<PostedBill> {
    const answer = await this.sendBill(this.draft(draft))
    assert.equal(answer.status, 200, JSON.stringify(answer.body))
    return answer.body
  }

  cancellation(billId: string) {
    return { id: randomUUID(), billId, date: dayInSyria(this.now()), reason: '', madeAt: this.now().toISOString() }
  }
}

/** Every entry in the books, bills and reversals. */
export function entriesOf(bills: PostedBill[]): DatedEntry[] {
  return bills.flatMap(({ bill, result, reversal }) =>
    [{ date: bill.date, lines: result.entry }, ...(reversal ? [{ date: reversal.date, lines: reversal.entry }] : [])])
}
