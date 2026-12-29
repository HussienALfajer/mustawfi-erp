import { dayInSyria, type Currency } from '@mustawfi/books'
import { randomBytes, randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { hashPassword } from './sign-in.ts'

// Two invented companies, each with two users, a few customers and items, and an exchange rate.

export interface DemoCompany {
  id: string
  usernames: string[]
  customers: string[]
  items: string[]
}

const demo: { name: string; users: [string, string][]; customers: string[]; items: [string, string, string, Currency][] }[] = [
  {
    name: 'شركة تجريبية أولى',
    users: [['rami', 'رامي'], ['salma', 'سلمى']],
    customers: ['أبو أحمد', 'محل النور', 'مؤسسة الاختبار'],
    items: [['دفتر 100 ورقة', 'قطعة', '500', 'SYP'], ['حبر طابعة', 'علبة', '4.15', 'USD'], ['كرسي مكتب', 'قطعة', '4', 'USD']],
  },
  {
    name: 'شركة تجريبية ثانية',
    users: [['nader', 'نادر'], ['huda', 'هدى']],
    customers: ['أبو أحمد', 'زبون الشركة الثانية'],
    items: [['صابون', 'قطعة', '75.5', 'SYP'], ['فلتر ماء', 'قطعة', '12.4', 'USD']],
  },
]

/** `rate` is invented. All users get the same password. */
export async function addDemoCompanies(ownerUrl: string, password: string, rate = '121.5', now = new Date()): Promise<DemoCompany[]> {
  const db = new pg.Client({ connectionString: ownerUrl })
  await db.connect()
  try {
    await db.query('begin')
    const added: DemoCompany[] = []
    for (const { name, users, customers, items } of demo) {
      const id = randomUUID()
      const made = { usernames: users.map(([username]) => username), customers: customers.map(() => randomUUID() as string), items: items.map(() => randomUUID() as string) }
      const userIds = users.map(() => randomUUID() as string)
      await db.query('insert into companies (id, name) values ($1, $2)', [id, name])
      for (const [i, [username, person]] of users.entries()) {
        await db.query('insert into users (company_id, id, username, name, password) values ($1, $2, $3, $4, $5)', [id, userIds[i], username, person, await hashPassword(password)])
      }
      await db.query('insert into devices (company_id, number, registered_by) values ($1, 0, $2)', [id, userIds[0]])
      const author = [id, userIds[0], 0, now]
      for (const [i, customer] of customers.entries()) {
        await db.query('insert into customers (company_id, user_id, device, made_at, id, name) values ($1, $2, $3, $4, $5, $6)', [...author, made.customers[i], customer])
      }
      for (const [i, item] of items.entries()) {
        await db.query('insert into items (company_id, user_id, device, made_at, id, name, unit, price, currency) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)', [...author, made.items[i], ...item])
      }
      await db.query('insert into rates (company_id, user_id, device, made_at, true_time, id, date, rate) values ($1, $2, $3, $4, $4, $5, $6, $7)', [...author, randomUUID(), dayInSyria(now), rate])
      added.push({ id, ...made })
    }
    await db.query('commit')
    return added
  } finally {
    await db.end()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const url = process.env.OWNER_DATABASE_URL
  if (!url) throw new Error('OWNER_DATABASE_URL is missing: see README.md')
  const password = randomBytes(9).toString('base64url')
  const companies = await addDemoCompanies(url, password)
  console.log(`Users: ${companies.flatMap((c) => c.usernames).join(', ')}\nPassword for all of them, shown only now: ${password}`)
}
