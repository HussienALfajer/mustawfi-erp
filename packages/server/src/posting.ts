import { billNumber, calculateBill, dayInSyria, reverseEntry, writtenOneWay, type Account, type BillInput, type BillResult, type Currency, type EntryLine, type Problem } from '@mustawfi/books'
import { isDeepStrictEqual } from 'node:util'
import type pg from 'pg'
import { requireTrueDay, type Clock } from './clock.ts'
import { select } from './database.ts'
import { requireOwnAndFresh, type Sender } from './document.ts'
import { Refusal, refuse } from './refusal.ts'
import type { Session } from './sign-in.ts'

export interface Cancellation {
  id: string
  billId: string
  date: string
  reason: string
  madeAt: string
}

export interface Reversal extends Cancellation {
  /** The bill that took its place, or null after a plain cancellation. */
  replacementId: string | null
  userId: string
  entry: EntryLine[]
}

/** A bill as it is in the books. */
export interface PostedBill {
  bill: BillInput
  result: BillResult
  userId: string
  /** The server's own time, next to the device's `madeAt`. */
  receivedAt: string
  reversal: Reversal | null
}

/**
 * Puts a bill in the books, together with the reversal of the bill it corrects, if any. The caller
 * holds the company's lock and one transaction, so all of it is kept or none.
 */
export async function postBill(db: pg.PoolClient, session: Sender, sent: { bill: BillInput; result: BillResult }, clock: Clock): Promise<PostedBill> {
  // First of all: is it in the books already? Then it stays there, whatever the rules say today.
  const [existing] = await listBills(db, session, sent.bill.id)
  if (existing) {
    if (isDeepStrictEqual(existing.bill, writtenOneWay(sent.bill))) return existing
    refuse(409, 'id-reused', 'id', 'سبق حفظ فاتورة مختلفة بالمعرّف نفسه. افتح فاتورة جديدة وأعد المحاولة.')
  }

  // The clock before any other reason, so that a wrong day is remembered whatever else is wrong.
  if (sent.bill.corrects) requireTrueDay(clock, sent.bill.madeAt)
  if (sent.bill.date > clock.today) {
    throw new Refusal(422, [{ code: 'future-date', field: 'date', message: 'لا يمكن حفظ فاتورة بتاريخ لاحق لتاريخ اليوم.' }, ...clock.warnings])
  }
  await requireOwnAndFresh(db, session, sent.bill)
  const answer = calculateBill(sent.bill)
  if (!answer.bill) throw new Refusal(422, answer.problems)
  const { bill, result } = answer
  // The device's totals are never accepted, only compared.
  if (!isDeepStrictEqual(sent.result, result)) {
    refuse(409, 'result-differs', '', 'نتيجة حساب الفاتورة على هذا الجهاز تختلف عن حساب الخادم. لم تُحفظ الفاتورة. حدّث البرنامج ثم أعد المحاولة.')
  }

  if (bill.device !== session.device) refuse(409, 'other-device', 'device', 'رقم الجهاز في الفاتورة لا يطابق هذا الجهاز. سجّل الدخول من جديد.')
  const next = await nextSerial(db, session)
  if (bill.serial !== next) {
    refuse(409, 'serial', 'serial', `الرقم التالي على هذا الجهاز هو ${billNumber({ device: bill.device, serial: next })}. حدّث الصفحة ثم أعد المحاولة.`)
  }
  await requireKnown(db, session, bill, clock)
  if (bill.corrects?.billId === bill.id) refuseUnknownBill()

  await db.query(
    `insert into bills (company_id, id, device, serial, date, customer_id, currency, rate, paid_syp, paid_usd,
       total, paid, rounding, remainder, warning_from, warning_shown_at, made_at, true_time, user_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)`,
    [session.company, bill.id, bill.device, bill.serial, bill.date, bill.customerId, bill.currency, bill.rate, bill.paid.SYP, bill.paid.USD,
      result.total, result.paid, bill.rounding, result.remainder, bill.dollarWarning?.textFrom, bill.dollarWarning?.shownAt, bill.madeAt, clock.trueTime(bill.madeAt), session.user])
  await db.query(
    `insert into bill_lines (company_id, bill_id, position, item_id, quantity, unit_price, total)
     select $1, $2, line.position, line.item, line.quantity, line.price, line.total
     from unnest($3::uuid[], $4::numeric[], $5::numeric[], $6::numeric[]) with ordinality as line (item, quantity, price, total, position)`,
    [session.company, bill.id, bill.lines.map((l) => l.itemId), bill.lines.map((l) => l.quantity), bill.lines.map((l) => l.unitPrice), result.lineTotals])
  await addEntry(db, session, bill.id, 'bill', bill.date, result.entry)

  if (bill.corrects) {
    await reverse(db, session, { id: bill.id, billId: bill.corrects.billId, date: bill.date, reason: bill.corrects.reason, madeAt: bill.madeAt }, bill.id, clock)
  }
  return (await listBills(db, session, bill.id))[0]!
}

/** Reverses a bill without a replacement. */
export async function cancelBill(db: pg.PoolClient, session: Sender, sent: Cancellation, clock: Clock): Promise<PostedBill> {
  const cancellation = { ...sent, madeAt: new Date(sent.madeAt).toISOString() }
  const [existing] = await listBills(db, session, cancellation.billId)
  if (existing?.reversal?.id === cancellation.id) {
    const { replacementId, userId, entry, ...before } = existing.reversal
    if (replacementId === null && isDeepStrictEqual(before, cancellation)) return existing
  }
  requireTrueDay(clock, cancellation.madeAt)
  await requireOwnAndFresh(db, session, cancellation)
  if (cancellation.date !== dayInSyria(new Date(cancellation.madeAt))) {
    refuse(422, 'correction-date', 'date', 'تاريخ التصحيح أو الإلغاء هو يوم إجرائه نفسه.')
  }
  await reverse(db, session, cancellation, null, clock)
  return (await listBills(db, session, cancellation.billId))[0]!
}

function refuseUnknownBill(): never {
  refuse(404, 'unknown-bill', 'billId', 'لم نجد الفاتورة المطلوب إلغاؤها أو تصحيحها.')
}

async function reverse(db: pg.PoolClient, session: Session, cancellation: Cancellation, replacementId: string | null, clock: Clock): Promise<void> {
  const [original] = await listBills(db, session, cancellation.billId)
  if (!original) refuseUnknownBill()
  if (original.reversal) refuse(409, 'already-cancelled', 'billId', `الفاتورة ${billNumber(original.bill)} ملغاة من قبل.`)
  if (cancellation.date < original.bill.date) refuse(422, 'before-bill', 'date', 'لا يمكن إلغاء فاتورة بتاريخ أقدم من تاريخها. تحقق من تاريخ هذا الجهاز.')
  const reused = await db.query('select from reversals where company_id = $1 and id = $2', [session.company, cancellation.id])
  if (reused.rowCount) refuse(409, 'id-reused', 'id', 'سبق حفظ إلغاء مختلف بالمعرّف نفسه. أعد المحاولة من جديد.')

  await db.query(
    `insert into reversals (company_id, id, bill_id, replacement_id, date, reason, made_at, true_time, user_id, device)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [session.company, cancellation.id, cancellation.billId, replacementId, cancellation.date, cancellation.reason, cancellation.madeAt, clock.trueTime(cancellation.madeAt), session.user, session.device])
  await addEntry(db, session, cancellation.billId, 'reversal', cancellation.date, reverseEntry(original.result.entry))
}

async function addEntry(db: pg.PoolClient, { company }: Session, billId: string, kind: 'bill' | 'reversal', date: string, lines: EntryLine[]): Promise<void> {
  await db.query('insert into entries (company_id, bill_id, kind, date) values ($1, $2, $3, $4)', [company, billId, kind, date])
  await db.query(
    `insert into entry_lines (company_id, bill_id, kind, position, account, customer_id, side, currency, amount, rate, base)
     select $1, $2, $3, line.position, line.account, line.customer, line.side, line.currency, line.amount, line.rate, line.base
     from unnest($4::text[], $5::uuid[], $6::text[], $7::text[], $8::numeric[], $9::numeric[], $10::numeric[])
       with ordinality as line (account, customer, side, currency, amount, rate, base, position)`,
    [company, billId, kind, lines.map((l) => l.account), lines.map((l) => l.customerId), lines.map((l) => l.side), lines.map((l) => l.currency),
      lines.map((l) => l.amount), lines.map((l) => l.rate), lines.map((l) => l.base)])
}

/** The serial that the next bill of this device must have. */
export async function nextSerial(db: pg.PoolClient, { company, device }: Session): Promise<number> { // not money: a serial number
  const [serial] = await select<{ next: number }>(db, // not money: a serial number
    'select coalesce(max(serial), 0) + 1 as next from bills where company_id = $1 and device = $2', [company, device])
  return serial!.next
}

/** Refuses what this company does not have. The answer is the same when another company has it. */
async function requireKnown(db: pg.PoolClient, { company }: Session, bill: BillInput, clock: Clock): Promise<void> {
  const [known] = await select<{ customer: boolean; items: string[]; warning: boolean }>(db,
    `select $2::uuid is null or exists (select from customers where company_id = $1 and id = $2) as customer,
       array(select id::text from items where company_id = $1 and id = any ($3)) as items,
       $4::date is null or exists (select from legal_texts where key = 'dollar-warning' and effective_from = $4 and effective_from <= $5) as warning`,
    [company, bill.customerId, bill.lines.map((l) => l.itemId), bill.dollarWarning?.textFrom, clock.today])
  const problems: Problem[] = []
  if (!known!.customer) problems.push({ code: 'unknown-customer', field: 'customerId', message: 'لم نجد هذا الزبون. اختره من جديد.' })
  bill.lines.forEach((line, i) => {
    if (!known!.items.includes(line.itemId)) problems.push({ code: 'unknown-item', field: `lines.${i}.itemId`, message: 'لم نجد هذه المادة. اخترها من جديد.' })
  })
  if (!known!.warning) problems.push({ code: 'unknown-warning', field: 'dollarWarning', message: 'نص التنبيه الخاص بالدولار غير معروف. حدّث الصفحة ثم أعد المحاولة.' })
  if (problems.length) throw new Refusal(422, problems)
}

interface BillRow {
  id: string
  device: number // not money: a device number
  serial: number // not money: a serial number
  date: string
  customer_id: string | null
  currency: Currency
  rate: string | null
  paid_syp: string
  paid_usd: string
  total: string
  paid: string
  rounding: string | null
  remainder: string
  warning_from: string | null
  warning_shown_at: Date | null
  made_at: Date
  user_id: string
  received_at: Date
  corrects_id: string | null
  corrects_reason: string | null
}
interface BillLineRow { bill_id: string; item_id: string; quantity: string; unit_price: string; total: string }
interface ReversalRow { bill_id: string; id: string; replacement_id: string | null; date: string; reason: string; made_at: Date; user_id: string }
interface EntryLineRow {
  bill_id: string
  kind: 'bill' | 'reversal'
  account: Account
  customer_id: string | null
  side: EntryLine['side']
  currency: Currency
  amount: string
  rate: string
  base: string
}

/** The bills in the books, by date and time, or only one of them. */
export async function listBills(db: pg.PoolClient, { company }: Session, id: string | null = null): Promise<PostedBill[]> {
  const byBill = <T extends { bill_id: string }>(rows: T[]) => Map.groupBy(rows, (row) => row.bill_id)
  const bills = await select<BillRow>(db,
    `select b.*, r.bill_id as corrects_id, r.reason as corrects_reason
     from bills b left join reversals r on r.company_id = b.company_id and r.replacement_id = b.id
     where b.company_id = $1 and ($2::uuid is null or b.id = $2) order by b.date, b.true_time, b.device, b.serial`, [company, id])
  const lines = byBill(await select<BillLineRow>(db,
    'select * from bill_lines where company_id = $1 and ($2::uuid is null or bill_id = $2) order by position', [company, id]))
  const reversals = byBill(await select<ReversalRow>(db,
    'select * from reversals where company_id = $1 and ($2::uuid is null or bill_id = $2)', [company, id]))
  const entryLines = byBill(await select<EntryLineRow>(db,
    'select * from entry_lines where company_id = $1 and ($2::uuid is null or bill_id = $2) order by position', [company, id]))

  return bills.map((b): PostedBill => {
    const itsLines = lines.get(b.id) ?? []
    const [reversal] = reversals.get(b.id) ?? []
    const entry = (kind: EntryLineRow['kind']) => (entryLines.get(b.id) ?? []).filter((l) => l.kind === kind).map((l): EntryLine => ({
      account: l.account, customerId: l.customer_id, side: l.side, currency: l.currency, amount: l.amount, rate: l.rate, base: l.base,
    }))
    return {
      bill: {
        id: b.id,
        device: b.device,
        serial: b.serial,
        madeAt: b.made_at.toISOString(),
        date: b.date,
        customerId: b.customer_id,
        currency: b.currency,
        rate: b.rate,
        lines: itsLines.map((l) => ({ itemId: l.item_id, quantity: l.quantity, unitPrice: l.unit_price })),
        paid: { SYP: b.paid_syp, USD: b.paid_usd },
        rounding: b.rounding,
        dollarWarning: b.warning_from === null ? null : { textFrom: b.warning_from, shownAt: b.warning_shown_at!.toISOString() },
        corrects: b.corrects_id === null ? null : { billId: b.corrects_id, reason: b.corrects_reason! },
      },
      result: { lineTotals: itsLines.map((l) => l.total), total: b.total, paid: b.paid, remainder: b.remainder, entry: entry('bill') },
      userId: b.user_id,
      receivedAt: b.received_at.toISOString(),
      reversal: reversal ? {
        id: reversal.id,
        billId: b.id,
        date: reversal.date,
        reason: reversal.reason,
        madeAt: reversal.made_at.toISOString(),
        replacementId: reversal.replacement_id,
        userId: reversal.user_id,
        entry: entry('reversal'),
      } : null,
    }
  })
}
