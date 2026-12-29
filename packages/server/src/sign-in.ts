import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import type pg from 'pg'
import { inCompany } from './database.ts'
import { refuse } from './refusal.ts'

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

/** Signs in and registers a new device: each sign-in starts a number series of its own. */
export async function signIn(pool: pg.Pool, username: string, password: string): Promise<{ token: string; device: number }> { // not money: a device number
  const found = (await pool.query('select * from find_user($1)', [username])).rows[0]
  // An unknown name takes as long as a wrong password, so the time does not tell which names exist.
  const correct = await matches(password, found?.password ?? (await nobody))
  if (!found || !correct) refuse(401, 'wrong-sign-in', 'password', 'اسم المستخدم أو كلمة المرور غير صحيحة.')

  const token = randomBytes(32).toString('base64url')
  const device = await inCompany(pool, found.company_id, 'write', async (db) => {
    const { rows } = await db.query(
      `insert into devices (company_id, number, registered_by)
       select $1, coalesce(max(number), 0) + 1, $2 from devices where company_id = $1 returning number`, [found.company_id, found.user_id])
    await db.query('insert into sessions (token_hash, company_id, user_id, device) values ($1, $2, $3, $4)',
      [hashToken(token), found.company_id, found.user_id, rows[0].number])
    return rows[0].number
  })
  return { token, device }
}

export async function findSession(pool: pg.Pool, authorization: string | undefined): Promise<Session> {
  const token = /^Bearer ([\w-]{43})$/.exec(authorization ?? '')?.[1]
  const found = token && (await pool.query('select * from find_session($1)', [hashToken(token)])).rows[0]
  if (!found) refuse(401, 'signed-out', '', 'انتهت جلستك على هذا الجهاز. سجّل الدخول من جديد.')
  return { company: found.company_id, user: found.user_id, device: found.device }
}
