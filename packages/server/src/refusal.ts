import type { Problem } from '@mustawfi/books'

/** The server understood and says no. The message goes to the user; nothing was saved. */
export class Refusal extends Error {
  readonly status: 400 | 401 | 404 | 409 | 422 | 429
  readonly problems: Problem[]

  constructor(status: Refusal['status'], problems: Problem[]) {
    super(problems.map((p) => p.code).join(', '))
    this.status = status
    this.problems = problems
  }
}

export function refuse(status: Refusal['status'], code: string, field: string, message: string): never {
  throw new Refusal(status, [{ code, field, message }])
}
