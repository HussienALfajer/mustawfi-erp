import fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import { randomInt } from 'node:crypto'
import pg from 'pg'
import type { z } from 'zod'
import { addCustomer, addItem, addRate, listCustomers, listItems, listRates } from './cards.ts'
import { compareClocks, type Clock } from './clock.ts'
import { inCompany, select } from './database.ts'
import { cancelBill, listBills, nextSerial, postBill } from './posting.ts'
import { rememberWrongClock, type Made, type Sender } from './document.ts'
import { Refusal, refuse } from './refusal.ts'
import { SignInLimit } from './sign-in-limit.ts'
import { authorShape, cancellationShape, clockShape, customerShape, itemShape, rateShape, savedBillShape, signInShape } from './shapes.ts'
import { endSessions, findSession, readToken, signIn, type Session } from './sign-in.ts'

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
  const app = fastify({
    genReqId: newReference,
    logger: log ? { stream: log } : false,
    // A proxy for HTTPS on this machine passes on the user's address; one elsewhere is not believed.
    trustProxy: 'loopback',
    // An address that cannot be read is refused before the handlers below are reached.
    frameworkErrors: (error, request, reply) => {
      request.log.warn({ refused: error.code }, 'refused')
      void (reply as FastifyReply).status(400).send({ problems: [badRequest('')], reference: request.id })
    },
  })
  const limit = new SignInLimit()
  const sessions = new WeakMap<FastifyRequest, Session>()

  app.addHook('onRequest', async (request, reply) => {
    reply.header('cache-control', 'no-store')
    if (request.is404 || request.routeOptions.config.open) return
    sessions.set(request, await findSession(pool, readToken(request.headers.authorization), now()))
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

  // A clock that is wrong by years is itself a reason why a request cannot be understood, so it is named first.
  const read = <T extends z.ZodType>(shape: T, body: unknown, clock: Clock): z.output<T> => {
    const parsed = shape.safeParse(body)
    if (!parsed.success) throw new Refusal(400, [...clock.warnings, ...parsed.error.issues.map((issue) => badRequest(issue.path.join('.')))])
    return parsed.data
  }
  const clockOf = (request: FastifyRequest): Clock => {
    const sentAt = clockShape.safeParse(request.headers['device-time'])
    if (!sentAt.success) throw new Refusal(400, [badRequest('device-time')])
    return compareClocks(new Date(sentAt.data), now())
  }
  const books = <T>(request: FastifyRequest, mode: 'read' | 'write', job: (db: pg.PoolClient, session: Session) => Promise<T>): Promise<T> => {
    const session = sessions.get(request)!
    return inCompany(pool, session.company, mode, (db) => job(db, session))
  }
  const write = <T extends z.ZodType<Made | { bill: Made }>>(shape: T, job: (db: pg.PoolClient, session: Sender, body: z.output<T>, clock: Clock) => Promise<unknown>) =>
    async (request: FastifyRequest) => {
      const clock = clockOf(request)
      const { userId: author, ...document } = read(authorShape, request.body, clock)
      const body = read(shape, document, clock)
      try {
        return { saved: await books(request, 'write', (db, session) => job(db, { ...session, author }, body, clock)), warnings: clock.warnings }
      } catch (error) {
        if (error instanceof Refusal && error.problems.some((p) => p.code === 'wrong-clock' || p.code === 'future-date')) {
          await books(request, 'write', (db, session) => rememberWrongClock(db, session, 'bill' in body ? body.bill : body))
        }
        throw error
      }
    }

  app.get('/api/health', { config: { open: true } }, async () => {
    await pool.query('select')
    return { ok: true }
  })

  app.post('/api/sign-in', { config: { open: true } }, async (request) => {
    const clock = clockOf(request)
    const body = read(signInShape, request.body, clock)
    return { ...await signIn(pool, limit, body, request.ip, now()), warnings: clock.warnings }
  })

  app.post('/api/sign-out', async (request) => {
    await books(request, 'write', (db, session) => endSessions(db, [readToken(request.headers.authorization)!], session.company, now()))
    return { signedOut: true }
  })

  /** A copy of everything the company has, as of one moment. */
  app.get('/api/books', (request) => books(request, 'read', async (db, session) => {
    const clock = clockOf(request)
    const [company] = await select<{ id: string; name: string }>(db, 'select id, name from companies where id = $1', [session.company])
    const users = await select<{ id: string; name: string }>(db, 'select id, name from users where company_id = $1 order by name, id', [session.company])
    // Newest first, and only what is in effect: a text can be prepared ahead of its day.
    const texts = await select<{ effective_from: string; text: string }>(db,
      `select effective_from, text from legal_texts where key = 'dollar-warning' and effective_from <= $1 order by effective_from desc`, [clock.today])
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
      warnings: clock.warnings,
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
