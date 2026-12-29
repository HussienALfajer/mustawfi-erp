import { Decimal, dayInSyria, isDay, readWhatsApp, tooLarge, type Currency } from '@mustawfi/books'
import { isDeepStrictEqual } from 'node:util'
import type pg from 'pg'
import { refuse } from './refusal.ts'
import type { Session } from './sign-in.ts'

// Customers, items and exchange rates. The device chooses the id, so sending the same card twice
// adds it once.

// Ten minutes is what the spec takes for an ordinary difference between two clocks.
const clockTolerance = 10 * 60 * 1000 // not money: a time

export interface Customer { id: string; name: string; whatsapp: string | null; madeAt: string }
export interface Item { id: string; name: string; unit: string; price: string; currency: Currency; madeAt: string }
export interface Rate { id: string; date: string; rate: string; madeAt: string }

export async function listCustomers(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Customer[]> {
  const { rows } = await db.query(
    'select id, name, whatsapp, made_at from customers where company_id = $1 and ($2::uuid is null or id = $2) order by name, id', [company, id])
  return rows.map((r) => ({ id: r.id, name: r.name, whatsapp: r.whatsapp, madeAt: r.made_at.toISOString() }))
}

export async function listItems(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Item[]> {
  const { rows } = await db.query(
    'select id, name, unit, price, currency, made_at from items where company_id = $1 and ($2::uuid is null or id = $2) order by name, id', [company, id])
  return rows.map((r) => ({ id: r.id, name: r.name, unit: r.unit, price: r.price, currency: r.currency, madeAt: r.made_at.toISOString() }))
}

/** Newest first: the rate for a bill is the first one whose date is not after the bill's. */
export async function listRates(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Rate[]> {
  const { rows } = await db.query(
    'select id, date, rate, made_at from rates where company_id = $1 and ($2::uuid is null or id = $2) order by date desc, made_at desc, id', [company, id])
  return rows.map((r) => ({ id: r.id, date: r.date, rate: r.rate, madeAt: r.made_at.toISOString() }))
}

export async function addCustomer(db: pg.PoolClient, session: Session, sent: Customer): Promise<Customer> {
  const whatsapp = sent.whatsapp?.trim() ? readWhatsApp(sent.whatsapp) : null
  if (sent.whatsapp?.trim() && !whatsapp) refuse(422, 'bad-whatsapp', 'whatsapp', 'رقم واتساب غير صحيح. اكتبه مثل 0900000000 أو مع رمز الدولة.')
  const card = { ...sent, whatsapp, madeAt: new Date(sent.madeAt).toISOString() }
  return addOnce(card, () => listCustomers(db, session, card.id), () => db.query(
    'insert into customers (company_id, user_id, device, id, name, whatsapp, made_at) values ($1, $2, $3, $4, $5, $6, $7)',
    [session.company, session.user, session.device, card.id, card.name, card.whatsapp, card.madeAt]))
}

export async function addItem(db: pg.PoolClient, session: Session, sent: Item): Promise<Item> {
  const card = { ...sent, price: readPrice(sent.price, 'price'), madeAt: new Date(sent.madeAt).toISOString() }
  return addOnce(card, () => listItems(db, session, card.id), () => db.query(
    'insert into items (company_id, user_id, device, id, name, unit, price, currency, made_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
    [session.company, session.user, session.device, card.id, card.name, card.unit, card.price, card.currency, card.madeAt]))
}

export async function addRate(db: pg.PoolClient, session: Session, sent: Rate, now: Date): Promise<Rate> {
  const card = { ...sent, rate: readPrice(sent.rate, 'rate'), madeAt: new Date(sent.madeAt).toISOString() }
  if (!isDay(card.date) || card.date > dayInSyria(now)) refuse(422, 'bad-date', 'date', 'أدخل تاريخًا صحيحًا ليس بعد اليوم.')
  // The latest rate of a day is the one made last, so a clock that is ahead would win over every
  // rate entered after it.
  if (card.date > dayInSyria(new Date(card.madeAt)) || new Date(card.madeAt).getTime() > now.getTime() + clockTolerance) {
    refuse(422, 'wrong-clock', 'madeAt', 'ساعة هذا الجهاز غير صحيحة. اضبط التاريخ والوقت ثم أعد المحاولة.')
  }
  return addOnce(card, () => listRates(db, session, card.id), () => db.query(
    'insert into rates (company_id, user_id, device, id, date, rate, made_at) values ($1, $2, $3, $4, $5, $6, $7)',
    [session.company, session.user, session.device, card.id, card.date, card.rate, card.madeAt]))
}

/** Prices and rates: positive, up to 4 decimals. */
function readPrice(text: string, field: string): string {
  const value = Decimal.read(text.trim())
  if (!value?.isPositive() || value.scale > 4 || tooLarge(value)) refuse(422, 'bad-price', field, 'أدخل رقمًا أكبر من الصفر، بأربع منازل عشرية على الأكثر.')
  return value.toString()
}

async function addOnce<T>(card: T, find: () => Promise<T[]>, insert: () => Promise<unknown>): Promise<T> {
  const [existing] = await find()
  if (!existing) await insert()
  else if (!isDeepStrictEqual(existing, card)) refuse(409, 'id-reused', 'id', 'سبق حفظ بيانات مختلفة بالمعرّف نفسه. أعد المحاولة من جديد.')
  return (await find())[0]!
}
