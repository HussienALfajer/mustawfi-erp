import { timeInSyria } from './clock.ts'
import { refuse } from './refusal.ts'

const window = 15 * 60 * 1000 // not money: a time

/**
 * Slows down guessing of passwords. Wrong attempts are counted for 15 minutes: for a name from one
 * address, for an address, and for a name from everywhere. The first is low because it troubles only
 * the one who types; the last is high, so that a stranger cannot easily lock a user out.
 * It lives in the memory of the one server program and starts again with it.
 */
export class SignInLimit {
  #counts = new Map<string, { wrong: number; until: Date }>() // not money: a count of attempts

  /** Counts an attempt before the password is checked, so that many at once are stopped as well. */
  begin(username: string, address: string, now: Date): { forgive(): void } {
    for (const [key, { until }] of this.#counts) if (until <= now) this.#counts.delete(key)
    const from = network(address)
    const limits = [[`both ${from} ${username}`, 10], [`address ${from}`, 30], [`name ${username}`, 100]] as const
    const full = limits.map(([key, most]) => ({ count: this.#counts.get(key), most })).filter(({ count, most }) => count && count.wrong >= most)
    if (full.length) {
      const latest = full.map(({ count }) => count!.until).reduce((a, b) => (a > b ? a : b))
      refuse(429, 'too-many-attempts', 'password', `محاولات دخول كثيرة. حاول من جديد بعد الساعة ${timeInSyria(new Date(latest.getTime() + 60_000))}.`)
    }
    const counts = limits.map(([key]) => {
      const count = this.#counts.get(key) ?? { wrong: 0, until: new Date(now.getTime() + window) }
      count.wrong++
      this.#counts.set(key, count)
      return count
    })
    return { forgive: () => { for (const count of counts) count.wrong-- } }
  }
}

/** One person can have a whole /64 network of IPv6 addresses, so those count as one. */
export function network(address: string): string {
  if (!address.includes(':')) return address
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped) return mapped[1]!
  const [start = '', end] = address.split('%')[0]!.split('::')
  const head = start.split(':').filter(Boolean)
  const tail = end?.split(':').filter(Boolean) ?? []
  const zeros = Array.from({ length: Math.max(0, 8 - head.length - tail.length) }, () => '0') // not money: parts of an address
  return [...head, ...zeros, ...tail].slice(0, 4).join(':')
}
