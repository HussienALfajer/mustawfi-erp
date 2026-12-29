import pg from 'pg'

// Dates stay text: turned into a Date, a day would move with the time zone of the machine.
// numeric already arrives as text.
pg.types.setTypeParser(pg.types.builtins.DATE, (text) => text)

export function openPool(connectionString: string, onLostConnection: (error: Error) => void): pg.Pool {
  const pool = new pg.Pool({ connectionString })
  // A connection can be lost while idle or in the middle of a request. Either would stop the whole
  // server without a listener of its own; the pool's event covers idle connections only.
  pool.on('connect', (db) => db.on('error', onLostConnection))
  pool.on('error', () => {})
  return pool
}

/**
 * PostgreSQL does not apply row-level security to superusers and to owners of tables, so with such
 * a user the separation between companies would silently be gone. The server refuses to start.
 */
export async function requireSeparation(pool: pg.Pool): Promise<void> {
  const { rows } = await pool.query(`
    select (select rolsuper or rolbypassrls from pg_roles where rolname = current_user)
      or exists (select from pg_class where relnamespace = 'public'::regnamespace and pg_has_role(relowner, 'usage')) as unsafe`)
  if (rows[0].unsafe) throw new Error('DATABASE_URL must use mustawfi_app, a user that owns no tables: row-level security does not apply to this one')
}

/**
 * Runs `work` in one transaction that sees and writes only this company: all of it is kept, or none.
 * Writers of one company go one after another. Serial numbers and "reversed at most once" depend on it.
 */
export async function inCompany<T>(pool: pg.Pool, company: string, mode: 'read' | 'write', work: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const db = await pool.connect()
  let failure: Error | undefined
  try {
    await db.query(mode === 'read' ? 'begin isolation level repeatable read read only' : 'begin')
    await db.query(`select set_config('mustawfi.company', $1, true)`, [company])
    if (mode === 'write') await db.query('select pg_advisory_xact_lock(hashtextextended($1, 0))', [company])
    const result = await work(db)
    const { command } = await db.query('commit')
    if (command !== 'COMMIT') throw new Error('the transaction was not committed')
    return result
  } catch (error) {
    await db.query('rollback').catch((lost: Error) => { failure = lost })
    throw error
  } finally {
    db.release(failure)
  }
}
