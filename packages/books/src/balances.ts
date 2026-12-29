import { accounts, sum, type Account, type Currency, type EntryLine } from './bill.ts'
import type { Day } from './days.ts'
import { Decimal } from './decimal.ts'

export interface DatedEntry {
  date: Day
  lines: EntryLine[]
}

export interface TrialRow {
  debit: Decimal
  credit: Decimal
  /** Positive: debit. Negative: credit. */
  balance: Decimal
}

/** Every account in pounds, from the entries dated on or before `until`. */
export function trialBalance(entries: DatedEntry[], until: Day): Record<Account, TrialRow> {
  const lines = entries.filter((entry) => entry.date <= until).flatMap((entry) => entry.lines)
  const row = (account: Account): TrialRow => {
    const side = (name: EntryLine['side']) =>
      sum(lines.filter((l) => l.account === account && l.side === name).map((l) => Decimal.of(l.base)))
    const debit = side('debit')
    const credit = side('credit')
    return { debit, credit, balance: debit.minus(credit) }
  }
  return Object.fromEntries(Object.keys(accounts).map((a) => [a, row(a as Account)])) as Record<Account, TrialRow>
}

/** What a customer owes in each currency, from the original amounts of the entries. */
export function customerBalance(entries: DatedEntry[], customerId: string, until: Day): Record<Currency, Decimal> {
  const lines = entries
    .filter((entry) => entry.date <= until)
    .flatMap((entry) => entry.lines)
    .filter((l) => l.account === 'customers' && l.customerId === customerId)
  const owed = (currency: Currency) =>
    sum(lines.filter((l) => l.currency === currency).map((l) => (l.side === 'debit' ? Decimal.of(l.amount) : Decimal.of(l.amount).negated())))
  return { SYP: owed('SYP'), USD: owed('USD') }
}
