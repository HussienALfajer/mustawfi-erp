import type pg from 'pg'
import { select } from './database.ts'
import { refuse } from './refusal.ts'
import type { Session } from './sign-in.ts'

/** A session that sends something, with the user in whose name it was made on the device. */
export interface Sender extends Session {
  author: string
}

/** What every document and card carries. */
export interface Made {
  id: string
  madeAt: string
}

/**
 * Before anything new is saved. One device can be used by several people, so what one of them made
 * and could not send must not be saved in the name of the next. And what was refused because of a
 * wrong clock, or for a date after today, still has the wrong day in it when that day has come or
 * the clock is set, so it must be made again.
 */
export async function requireOwnAndFresh(db: pg.PoolClient, session: Sender, { id, madeAt }: Made): Promise<void> {
  if (session.author !== session.user) {
    refuse(409, 'other-user', 'userId', 'هذا العمل سجّله مستخدم آخر على هذا الجهاز. ليُحفظ باسمه، يجب أن يسجّل هو الدخول.')
  }
  const refused = await select(db, 'select from wrong_clock_refusals where company_id = $1 and id = $2 and made_at = $3', [session.company, id, madeAt])
  if (refused.length) {
    refuse(409, 'made-with-wrong-clock', 'madeAt', 'رُفض هذا من قبل بسبب التاريخ أو الساعة، فتاريخه غير موثوق. راجع التاريخ ثم احفظ من جديد.')
  }
}

export async function rememberWrongClock(db: pg.PoolClient, { company }: Session, { id, madeAt }: Made): Promise<void> {
  await db.query('insert into wrong_clock_refusals (company_id, id, made_at) values ($1, $2, $3) on conflict do nothing', [company, id, madeAt])
}
