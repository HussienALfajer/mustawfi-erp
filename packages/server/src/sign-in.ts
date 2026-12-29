import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import type pg from 'pg'
import { inCompany, select } from './database.ts'
import { refuse } from './refusal.ts'
import type { SignInLimit } from './sign-in-limit.ts'

export interface Session {
  company: string
  user: string
  device: number // not money: a device number
}

// OWASP's settings for scrypt with 32 MB of memory. They are stored with each hash, so they can be raised later.
const cost = { N: 2 ** 15, r: 8, p: 3 } // not money: sizes

function derive(password: string, salt: Buffer, { N, r, p }: typeof cost): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 256 * N * r }, (error, key) => (error ? reject(error) : resolve(key)))) // not money: a size
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  return JSON.stringify({ ...cost, salt: salt.toString('base64'), key: (await derive(password, salt, cost)).toString('base64') })
}

async function matches(password: string, stored: string): Promise<boolean> {
  const { salt, key, ...used } = JSON.parse(stored)
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'base64'), used), Buffer.from(key, 'base64'))
}

const hashToken = (token: string) => createHash('sha256').update(token).digest()
const nobody = hashPassword(randomBytes(16).toString('hex'))

export interface SignInRequest {
  username: string
  password: string
  /** The last session of this device, also when it has ended. With it the device keeps its number and its series. */
  previousToken: string | null
}

/** Signs in. A device that brings no session of this company is a new one, with a number series of its own. */
export async function signIn(pool: pg.Pool, limit: SignInLimit, { username, password, previousToken }: SignInRequest, address: string, now: Date): Promise<{ token: string; device: number }> { // not money: a device number
  const attempt = limit.begin(username, address, now)
  const check = async () => {
    const [found] = await select<{ company_id: string; user_id: string; password: string }>(pool, 'select * from find_user($1)', [username])
    // An unknown name takes as long as a wrong password, so the time does not tell which names exist.
    const correct = await matches(password, found?.password ?? (await nobody))
    return correct ? found : undefined
  }
  const user = await check().catch((error) => {
    attempt.forgive()
    throw error
  })
  if (!user) refuse(401, 'wrong-sign-in', 'password', 'اسم المستخدم أو كلمة المرور غير صحيحة.')
  attempt.forgive()

  const token = randomBytes(32).toString('base64url')
  const device = await inCompany(pool, user.company_id, 'write', async (db) => {
    const number = (previousToken && await endSession(db, previousToken, user.company_id, now)) || await registerDevice(db, user)
    await db.query('insert into sessions (token_hash, company_id, user_id, device, started_at, seen_at) values ($1, $2, $3, $4, $5, $5)',
      [hashToken(token), user.company_id, user.user_id, number, now])
    return number
  })
  return { token, device }
}

async function registerDevice(db: pg.PoolClient, user: { company_id: string; user_id: string }) {
  const [device] = await select<{ number: number }>(db, // not money: a device number
    `insert into devices (company_id, number, registered_by)
     select $1, coalesce(max(number), 0) + 1, $2 from devices where company_id = $1 returning number`, [user.company_id, user.user_id])
  return device!.number
}

/** Ends a session of this company and returns its device, or null when there is no such session. */
export async function endSession(db: pg.PoolClient, token: string, company: string, now: Date) {
  const [ended] = await select<{ device: number | null }>(db, 'select end_session($1, $2, $3) as device', [hashToken(token), company, now]) // not money: a device number
  return ended!.device
}

/** The token in the header, or null. */
export function readToken(authorization: string | undefined): string | null {
  return /^Bearer ([\w-]{43})$/.exec(authorization ?? '')?.[1] ?? null
}

/** A session ends when the user signs out, after 30 days without a request, and after 180 days in any case. */
export async function findSession(pool: pg.Pool, token: string | null, now: Date): Promise<Session> {
  const [found] = token ? await select<{ company_id: string; user_id: string; device: number }>(pool, 'select * from find_session($1, $2)', [hashToken(token), now]) : [] // not money: a device number
  if (!found) refuse(401, 'signed-out', '', 'انتهت جلستك على هذا الجهاز. سجّل الدخول من جديد.')
  return { company: found.company_id, user: found.user_id, device: found.device }
}
