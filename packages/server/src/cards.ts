import { Decimal, dayInSyria, isDay, readWhatsApp, tooLarge, type Currency } from '@mustawfi/books'
import { isDeepStrictEqual } from 'node:util'
import type pg from 'pg'
import { requireTrueDay, type Clock } from './clock.ts'
import { select } from './database.ts'
import { requireOwnAndFresh, type Made, type Sender } from './document.ts'
import { refuse } from './refusal.ts'
import type { Session } from './sign-in.ts'

// Customers, items and exchange rates. The device chooses the id, so sending the same card twice
// adds it once.

export interface Customer { id: string; name: string; whatsapp: string | null; madeAt: string }
export interface Item { id: string; name: string; unit: string; price: string; currency: Currency; madeAt: string }
export interface Rate { id: string; date: string; rate: string; madeAt: string }

interface CustomerRow { id: string; name: string; whatsapp: string | null; made_at: Date }
interface ItemRow { id: string; name: string; unit: string; price: string; currency: Currency; made_at: Date }
interface RateRow { id: string; date: string; rate: string; made_at: Date }

export async function listCustomers(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Customer[]> {
  const rows = await select<CustomerRow>(db,
    'select id, name, whatsapp, made_at from customers where company_id = $1 and ($2::uuid is null or id = $2) order by name, id', [company, id])
  return rows.map((r) => ({ id: r.id, name: r.name, whatsapp: r.whatsapp, madeAt: r.made_at.toISOString() }))
}

export async function listItems(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Item[]> {
  const rows = await select<ItemRow>(db,
    'select id, name, unit, price, currency, made_at from items where company_id = $1 and ($2::uuid is null or id = $2) order by name, id', [company, id])
  return rows.map((r) => ({ id: r.id, name: r.name, unit: r.unit, price: r.price, currency: r.currency, madeAt: r.made_at.toISOString() }))
}

/** Newest first: the rate for a bill is the first one whose date is not after the bill's. */
export async function listRates(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<Rate[]> {
  const rows = await select<RateRow>(db,
    'select id, date, rate, made_at from rates where company_id = $1 and ($2::uuid is null or id = $2) order by date desc, true_time desc, id', [company, id])
  return rows.map((r) => ({ id: r.id, date: r.date, rate: r.rate, madeAt: r.made_at.toISOString() }))
}

export async function addCustomer(db: pg.PoolClient, session: Sender, sent: Customer): Promise<Customer> {
  requireVisible(sent.name, 'name', 'أدخل الاسم.')
  const whatsapp = sent.whatsapp?.trim() ? readWhatsApp(sent.whatsapp) : null
  if (sent.whatsapp?.trim() && !whatsapp) refuse(422, 'bad-whatsapp', 'whatsapp', 'رقم واتساب غير صحيح. اكتبه مثل 0900000000 أو مع رمز الدولة.')
  const card = { ...sent, whatsapp, madeAt: new Date(sent.madeAt).toISOString() }
  return addOnce(db, session, card, () => listCustomers(db, session, card.id), () => db.query(
    'insert into customers (company_id, user_id, device, id, name, whatsapp, made_at) values ($1, $2, $3, $4, $5, $6, $7)',
    [session.company, session.user, session.device, card.id, card.name, card.whatsapp, card.madeAt]))
}

export async function addItem(db: pg.PoolClient, session: Sender, sent: Item): Promise<Item> {
  requireVisible(sent.name, 'name', 'أدخل الاسم.')
  requireVisible(sent.unit, 'unit', 'أدخل الوحدة، مثل قطعة أو كيلو.')
  const card = { ...sent, price: readPrice(sent.price, 'price'), madeAt: new Date(sent.madeAt).toISOString() }
  return addOnce(db, session, card, () => listItems(db, session, card.id), () => db.query(
    'insert into items (company_id, user_id, device, id, name, unit, price, currency, made_at) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
    [session.company, session.user, session.device, card.id, card.name, card.unit, card.price, card.currency, card.madeAt]))
}

export async function addRate(db: pg.PoolClient, session: Sender, sent: Rate, clock: Clock): Promise<Rate> {
  const card = { ...sent, rate: readPrice(sent.rate, 'rate'), madeAt: new Date(sent.madeAt).toISOString() }
  return addOnce(db, session, card, () => listRates(db, session, card.id), () => {
    if (!isDay(card.date) || card.date > dayInSyria(new Date(card.madeAt))) refuse(422, 'bad-date', 'date', 'أدخل تاريخًا صحيحًا ليس بعد اليوم.')
    return db.query(
      'insert into rates (company_id, user_id, device, id, date, rate, made_at, true_time) values ($1, $2, $3, $4, $5, $6, $7, $8)',
      [session.company, session.user, session.device, card.id, card.date, card.rate, card.madeAt, clock.trueTime(card.madeAt)])
  }, () => requireTrueDay(clock, card.madeAt))
}

/** A text of nothing but spaces or invisible direction marks could be neither seen nor searched for. */
function requireVisible(text: string, field: string, message: string): void {
  if (text.search(/[^\s\p{C}\p{M}\p{Default_Ignorable_Code_Point}\u2800]/u) < 0) refuse(422, 'empty', field, message)
}

/** Prices and rates: positive, up to 4 decimals. */
function readPrice(text: string, field: string): string {
  const value = Decimal.read(text.trim())
  if (!value?.isPositive() || value.scale > 4 || tooLarge(value)) refuse(422, 'bad-price', field, 'أدخل رقمًا أكبر من الصفر، بأربع منازل عشرية على الأكثر.')
  return value.toString()
}

async function addOnce<T extends Made>(db: pg.PoolClient, session: Sender, card: T, find: () => Promise<T[]>, insert: () => Promise<unknown>, checkClock?: () => void): Promise<T> {
  const [existing] = await find()
  if (!existing) {
    checkClock?.()
    await requireOwnAndFresh(db, session, card)
    await insert()
  } else if (!isDeepStrictEqual(existing, card)) refuse(409, 'id-reused', 'id', 'سبق حفظ بيانات مختلفة بالمعرّف نفسه. أعد المحاولة من جديد.')
  return (await find())[0]!
}
