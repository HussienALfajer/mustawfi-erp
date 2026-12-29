import { readdir, readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import pg from 'pg'
import { select } from './database.ts'

const folder = new URL('../migrations/', import.meta.url)

/** Applies the migrations that this database does not have yet, each completely or not at all. */
export async function migrate(ownerUrl: string): Promise<string[]> {
  const db = new pg.Client({ connectionString: ownerUrl })
  await db.connect()
  try {
    await db.query(`select pg_advisory_lock(hashtextextended('mustawfi.migrate', 0))`)
    await db.query('create table if not exists migrations (name text primary key, applied_at timestamptz not null default now())')
    const done = new Set((await select<{ name: string }>(db, 'select name from migrations')).map((row) => row.name))
    const waiting = (await readdir(folder)).filter((name) => name.endsWith('.sql') && !done.has(name)).sort()
    for (const name of waiting) {
      await db.query('begin')
      await db.query(await readFile(new URL(name, folder), 'utf8'))
      await db.query('insert into migrations (name) values ($1)', [name])
      await db.query('commit')
    }
    return waiting
  } finally {
    await db.end()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const url = process.env.OWNER_DATABASE_URL
  if (!url) throw new Error('OWNER_DATABASE_URL is missing: see README.md')
  const applied = await migrate(url)
  console.log(applied.length ? `Applied ${applied.join(', ')}` : 'The database is up to date')
}
