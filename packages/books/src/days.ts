/** A calendar day as YYYY-MM-DD. Such texts sort in date order. */
export type Day = string

/** Real calendar days from the year 2000 on; an earlier year is a typing mistake. */
export function isDay(text: string): boolean {
  if (!/^2\d{3}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) // not money: a date
}

/**
 * The day in Syria at a moment. Syria has stayed at UTC+3 all year since October 2022. It is added
 * here and not asked of the system, because an old phone may still apply summer time and would then
 * disagree with the server about which day it is.
 */
export function dayInSyria(moment: Date): Day {
  return new Date(moment.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10) // not money: a time
}
