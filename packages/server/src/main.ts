import { buildApp } from './app.ts'
import { openPool, requireSeparation } from './database.ts'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is missing: see README.md')

const pool = openPool(url, (error) => console.error(JSON.stringify({ msg: 'lost a database connection', error: error.message })))
await requireSeparation(pool)

const app = buildApp({ pool, log: process.stdout })
await app.listen({ host: process.env.HOST ?? '127.0.0.1', port: parseInt(process.env.PORT ?? '3000', 10) }) // not money: a port

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close().then(() => pool.end()))
}
