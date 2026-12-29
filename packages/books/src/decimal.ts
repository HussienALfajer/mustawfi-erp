/**
 * An exact decimal. Every amount, price, quantity and rate goes through this class, because
 * JavaScript numbers are binary fractions: 0.1 + 0.2 is not 0.3. It travels as text in JSON and is
 * `numeric` in the database. scripts/check_money.py rejects other ways of handling money.
 */
export class Decimal {
  // Value = units / 10^scale, always with the smallest scale, so equal values have equal fields.
  readonly units: bigint
  readonly scale: number // not money: count of decimals

  private constructor(units: bigint, scale: number) { // not money: count of decimals
    while (scale > 0 && units % 10n === 0n) {
      units /= 10n
      scale -= 1
    }
    this.units = units
    this.scale = scale
  }

  static readonly zero = new Decimal(0n, 0)

  /** Reads "-1234.50". Returns null for anything else, including "1e3", "1,000" and "". */
  static read(text: string): Decimal | null {
    const match = text.length <= 60 ? /^(-?)(\d+)(?:\.(\d+))?$/.exec(text) : null
    if (!match) return null
    const [, sign, whole, fraction = ''] = match
    return new Decimal(BigInt(sign! + whole! + fraction), fraction.length)
  }

  /** For values that were already checked. Throws where `read` returns null. */
  static of(text: string): Decimal {
    const value = Decimal.read(text)
    if (!value) throw new Error('not a decimal')
    return value
  }

  plus(other: Decimal): Decimal {
    const scale = this.scale > other.scale ? this.scale : other.scale
    return new Decimal(this.unitsAt(scale) + other.unitsAt(scale), scale)
  }

  minus(other: Decimal): Decimal {
    return this.plus(other.negated())
  }

  times(other: Decimal): Decimal {
    return new Decimal(this.units * other.units, this.scale + other.scale)
  }

  /** The quotient, rounded to `places` decimals. */
  dividedBy(other: Decimal, places: number): Decimal { // not money: count of decimals
    return Decimal.divide(this.units * 10n ** BigInt(other.scale + places), other.units * 10n ** BigInt(this.scale), places)
  }

  /** Halves go away from zero: 0.005 becomes 0.01 and -0.005 becomes -0.01. */
  rounded(places: number): Decimal { // not money: count of decimals
    return this.scale <= places ? this : Decimal.divide(this.units, 10n ** BigInt(this.scale - places), places)
  }

  negated(): Decimal {
    return new Decimal(-this.units, this.scale)
  }

  absolute(): Decimal {
    return this.units < 0n ? this.negated() : this
  }

  isZero(): boolean {
    return this.units === 0n
  }

  isNegative(): boolean {
    return this.units < 0n
  }

  isPositive(): boolean {
    return this.units > 0n
  }

  isLessThan(other: Decimal): boolean {
    return this.minus(other).isNegative()
  }

  equals(other: Decimal): boolean {
    return this.units === other.units && this.scale === other.scale
  }

  /** The shortest text: 121.5, 504.225, 10. Used for prices, quantities and rates. */
  toString(): string {
    return this.text(this.scale)
  }

  /** Text with exactly two decimals: 5042.25, 10.00. Used for amounts. Never rounds silently. */
  toAmount(): string {
    if (this.scale > 2) throw new Error('an amount must be rounded before it is written')
    return this.text(2)
  }

  /** Stops `a + b` and `a < b` from turning a decimal into something inexact. */
  valueOf(): never {
    throw new Error('use the methods of Decimal, not operators')
  }

  toJSON(): never {
    throw new Error('write a Decimal as text on purpose: toAmount() or toString()')
  }

  /** top / bottom in units of 10^-places, halves away from zero. */
  private static divide(top: bigint, bottom: bigint, places: number): Decimal { // not money: count of decimals
    if (bottom === 0n) throw new Error('division by zero')
    const negative = top < 0n !== bottom < 0n
    const a = top < 0n ? -top : top
    const b = bottom < 0n ? -bottom : bottom
    const nearest = (a * 2n + b) / (b * 2n)
    return new Decimal(negative ? -nearest : nearest, places)
  }

  private unitsAt(scale: number): bigint { // not money: count of decimals
    return this.units * 10n ** BigInt(scale - this.scale)
  }

  private text(places: number): string { // not money: count of decimals
    const units = this.unitsAt(places)
    const digits = (units < 0n ? -units : units).toString().padStart(places + 1, '0')
    const whole = digits.slice(0, digits.length - places)
    return (units < 0n ? '-' : '') + whole + (places ? '.' + digits.slice(digits.length - places) : '')
  }
}
