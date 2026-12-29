import fastify, { type FastifyInstance, type FastifyRequest } from 'fastify'
import { randomInt } from 'node:crypto'
import pg from 'pg'
import type { z } from 'zod'
import { addCustomer, addItem, addRate, listCustomers, listItems, listRates } from './cards.ts'
import { inCompany } from './database.ts'
import { cancelBill, listBills, nextSerial, postBill } from './posting.ts'
import { Refusal, refuse } from './refusal.ts'
import { cancellationShape, customerShape, itemShape, rateShape, savedBillShape, signInShape } from './shapes.ts'
import { findSession, signIn, type Session } from './sign-in.ts'

declare module 'fastify' {
  interface FastifyContextConfig {
    /** Reachable without signing in. Every other route needs a session. */
    open?: boolean
  }
}

export interface AppOptions {
  pool: pg.Pool
  /** The server's clock; tests set their own. */
  now?: () => Date
  /** Where the log goes. No log when it is left out. */
  log?: { write(line: string): void }
}

// Without letters and digits that are mistaken for each other when read out on the phone.
const letters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const newReference = () => Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join('')

export function buildApp({ pool, now = () => new Date(), log }: AppOptions): FastifyInstance {
  const app = fastify({ genReqId: newReference, logger: log ? { stream: log } : false })
  const sessions = new WeakMap<FastifyRequest, Session>()

  app.addHook('onRequest', async (request, reply) => {
    reply.header('cache-control', 'no-store')
    if (request.is404 || request.routeOptions.config.open) return
    sessions.set(request, await findSession(pool, request.headers.authorization))
  })

  // Every answer that is not a success has the same form, in Arabic, with a reference number that
  // is also in the log. The log gets no names, amounts or other contents of the books.
  app.setErrorHandler((error: Error & { statusCode?: number }, request, reply) => { // not money: an HTTP status
    const answer = (status: number, problems: Refusal['problems']) => reply.status(status).send({ problems, reference: request.id }) // not money: an HTTP status
    if (error instanceof Refusal) {
      request.log.warn({ refused: error.message }, 'refused')
      return answer(error.status, error.problems)
    }
    if (error.statusCode && error.statusCode < 500) {
      request.log.warn({ refused: error.statusCode }, 'refused')
      return answer(400, [badRequest('')])
    }
    const place = error.stack?.split('\n').filter((line) => line.startsWith('    at '))
    // PostgreSQL's own message can quote the row, so only its code and the rule are written.
    const cause = error instanceof pg.DatabaseError ? { code: error.code, table: error.table, rule: error.constraint } : { message: error.message }
    request.log.error({ failed: cause, place }, 'failed')
    return answer(500, [{ code: 'unexpected', field: '', message: 'حدث خطأ غير متوقع ولم يكتمل الطلب. أعد المحاولة، وإن تكرر الخطأ فأرسل إلينا الرقم المرجعي.' }])
  })
  app.setNotFoundHandler((_request, _reply) => refuse(404, 'no-such-address', '', 'هذا العنوان غير موجود.'))

  const read = <T extends z.ZodType>(shape: T, request: FastifyRequest): z.output<T> => {
    const parsed = shape.safeParse(request.body)
    if (!parsed.success) throw new Refusal(400, parsed.error.issues.map((issue) => badRequest(issue.path.join('.'))))
    return parsed.data
  }
  const books = <T>(request: FastifyRequest, mode: 'read' | 'write', job: (db: pg.PoolClient, session: Session) => Promise<T>): Promise<T> => {
    const session = sessions.get(request)!
    return inCompany(pool, session.company, mode, (db) => job(db, session))
  }
  const write = <T extends z.ZodType>(shape: T, job: (db: pg.PoolClient, session: Session, body: z.output<T>, now: Date) => Promise<unknown>) =>
    (request: FastifyRequest) => {
      const body = read(shape, request)
      return books(request, 'write', (db, session) => job(db, session, body, now()))
    }

  app.get('/api/health', { config: { open: true } }, async () => {
    await pool.query('select')
    return { ok: true }
  })

  app.post('/api/sign-in', { config: { open: true } }, async (request) => {
    const { username, password } = read(signInShape, request)
    return signIn(pool, username, password)
  })

  /** A copy of everything the company has, as of one moment. */
  app.get('/api/books', (request) => books(request, 'read', async (db, session) => {
    const { rows: [company] } = await db.query('select id, name from companies where id = $1', [session.company])
    const { rows: users } = await db.query('select id, name from users where company_id = $1 order by name, id', [session.company])
    const { rows: texts } = await db.query(`select effective_from, text from legal_texts where key = 'dollar-warning' order by effective_from desc`)
    return {
      company,
      users,
      userId: session.user,
      device: { number: session.device, nextSerial: await nextSerial(db, session) },
      dollarWarnings: texts.map((t) => ({ textFrom: t.effective_from, text: t.text })),
      customers: await listCustomers(db, session),
      items: await listItems(db, session),
      rates: await listRates(db, session),
      bills: await listBills(db, session),
    }
  }))

  app.post('/api/customers', write(customerShape, addCustomer))
  app.post('/api/items', write(itemShape, addItem))
  app.post('/api/rates', write(rateShape, addRate))
  app.post('/api/bills', write(savedBillShape, postBill))
  app.post('/api/cancellations', write(cancellationShape, cancelBill))

  return app
}

const badRequest = (field: string) => ({ code: 'bad-request', field, message: 'تعذّر فهم الطلب. حدّث الصفحة ثم أعد المحاولة.' })
