import { dayInSyria, type Day, type Problem } from '@mustawfi/books'
import { refuse } from './refusal.ts'

/** Ten minutes is what the spec takes for an ordinary difference between two clocks. */
const tolerance = 10 * 60 * 1000 // not money: a time
/** Below this, the difference may as well be the time that the request was on its way. */
const delay = 60 * 1000 // not money: a time

/** What the server knows about the clock of the device that sent a request. */
export interface Clock {
  now: Date
  /** The latest day a document may have. */
  today: Day
  /** Whether the clock of the device is wrong by more than the tolerance. */
  wrong: boolean
  sentAt: Date
  /** A moment written down by the device, on the server's clock and never later than now. For the order of things. */
  trueTime(madeAt: string): Date
  /** For the user, next to the answer. Empty when the clock is right. */
  warnings: Problem[]
}

/**
 * Each request says what time it is on the device at that moment. Without it, a wrong clock could
 * not be told from a document that was made offline and sent later.
 */
export function compareClocks(sentAt: Date, now: Date): Clock {
  const ahead = sentAt.getTime() - now.getTime() // not money: a time
  const wrong = ahead > tolerance || ahead < -tolerance
  return {
    now,
    sentAt,
    wrong,
    today: dayInSyria(wrong ? now : sentAt),
    trueTime: (madeAt) => {
      const corrected = new Date(new Date(madeAt).getTime() - (ahead > delay || ahead < -delay ? ahead : 0)) // not money: a time
      return corrected < now ? corrected : now
    },
    warnings: wrong ? [{ code: 'wrong-clock', field: '', message: message(sentAt, now) }] : [],
  }
}

/**
 * For what the program itself dates "today": corrections, cancellations and rates. Nothing is made
 * after it was sent; if it seems so, the clock was changed in between. The user chooses the date of
 * any other bill, so for those only a date after today is refused.
 */
export function requireTrueDay(clock: Clock, madeAt: string): void {
  if (new Date(madeAt).getTime() > clock.sentAt.getTime() + tolerance) { // not money: a time
    refuse(422, 'wrong-clock', 'madeAt', 'وقت الحفظ المسجَّل على هذا الجهاز لم يأتِ بعد. تحقق من التاريخ والوقت ثم احفظ من جديد.')
  }
  if (clock.wrong && dayInSyria(clock.trueTime(madeAt)) !== dayInSyria(new Date(madeAt))) {
    refuse(422, 'wrong-clock', 'madeAt', `لم يُحفظ شيء، لأن التاريخ قد يكون خاطئًا. ${clock.warnings[0]!.message}`)
  }
}

/** Names both, because the one that is wrong can also be the server: a company may run its own. */
function message(device: Date, server: Date): string {
  return `ساعة هذا الجهاز (${inSyria(device)}) لا تطابق ساعة الخادم (${inSyria(server)}). اضبط الساعة غير الصحيحة منهما.`
}

/** 29/12/2026 09:05 */
export function inSyria(moment: Date): string {
  const [year, month, day] = dayInSyria(moment).split('-')
  return `${day}/${month}/${year} ${timeInSyria(moment)}`
}

/** 09:05, at UTC+3 as in `dayInSyria`. */
export function timeInSyria(moment: Date): string {
  return new Date(moment.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(11, 16) // not money: a time
}
