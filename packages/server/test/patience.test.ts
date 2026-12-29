// A database that no longer answers makes a request fail in time, and it does not stay in the way.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer, type AddressInfo, type Socket } from 'node:net'
import { test } from 'node:test'
import { inCompany, openPool, select } from '../src/database.ts'
import { startDatabase } from './postgres.ts'

const patience = { connect: 300, query: 300 }
const company = '00000000-0000-4000-8000-000000000001'

test('a database that accepts the connection and then says nothing', async () => {
  const sockets: Socket[] = []
  const silent = createServer((socket) => sockets.push(socket)).listen(0, '127.0.0.1')
  await once(silent, 'listening')
  const pool = openPool(`postgres://x@127.0.0.1:${(silent.address() as AddressInfo).port}/x`, () => {}, patience)
  await assert.rejects(inCompany(pool, company, 'read', async () => {}), /timeout/)
  await pool.end()
  for (const socket of sockets) socket.destroy()
  silent.close()
})

test('a query that takes too long, and a connection that dies silently in the middle of one', async (t) => {
  const database = await startDatabase()
  const pool = openPool(database.appUrl, () => {}, patience)
  t.after(async () => {
    await pool.end()
    await database.stop()
  })
  await assert.rejects(inCompany(pool, company, 'read', (db) => select(db, 'select pg_sleep(20)')), /statement timeout/)

  // The process stands still, as when the network is cut: nothing comes back, not even a refusal.
  let frozen = 0
  await assert.rejects(inCompany(pool, company, 'write', async (db) => {
    const [row] = await select<{ pid: number }>(db, 'select pg_backend_pid() as pid')
    frozen = row!.pid
    process.kill(frozen, 'SIGSTOP')
    try {
      await select(db, 'select 1')
    } finally {
      process.kill(frozen, 'SIGCONT')
    }
  }), /timeout/)
  const [next] = await inCompany(pool, company, 'write', (db) => select<{ pid: number }>(db, 'select pg_backend_pid() as pid'))
  assert.notEqual(next!.pid, frozen, 'the connection was given up')
})
