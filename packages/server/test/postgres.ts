import { execFile } from 'node:child_process'
import { chown, mkdtemp, readdir, rm } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import pg from 'pg'
import { migrate } from '../src/migrate.ts'

const run = promisify(execFile)

export interface Database {
  ownerUrl: string
  appUrl: string
  /** Stops at once without finishing anything, as in a power cut, then starts again. */
  crash(): Promise<void>
  stop(): Promise<void>
}

/** A PostgreSQL server of its own in a temporary folder, migrated and empty. */
export async function startDatabase(): Promise<Database> {
  const bin = process.env.PG_BIN ?? await findPrograms()
  const folder = await mkdtemp(join(tmpdir(), 'mustawfi-'))
  // PostgreSQL refuses to run as root, which is the user in a cloud session.
  const root = process.getuid?.() === 0
  if (root) {
    const id = async (flag: string) => parseInt((await run('id', [flag, 'postgres'])).stdout, 10)
    await chown(folder, await id('-u'), await id('-g'))
  }
  const program = (name: string, ...args: string[]) =>
    root ? run('runuser', ['-u', 'postgres', '--', join(bin, name), ...args], { cwd: folder }) : run(join(bin, name), args, { cwd: folder })

  const port = await freePort()
  const data = join(folder, 'data')
  const start = () => program('pg_ctl', '-D', data, '-w', '-l', join(folder, 'log'), '-o',
    `-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=`, 'start')
  await program('initdb', '-D', data, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C')
  await start()

  const url = (user: string, database: string) => `postgres://${user}@127.0.0.1:${port}/${database}`
  const admin = new pg.Client({ connectionString: url('postgres', 'postgres') })
  await admin.connect()
  await admin.query('create role mustawfi_owner login')
  await admin.query('create role mustawfi_app login')
  await admin.query('create database mustawfi owner mustawfi_owner')
  await admin.end()
  const ownerUrl = url('mustawfi_owner', 'mustawfi')
  await migrate(ownerUrl)

  return {
    ownerUrl,
    appUrl: url('mustawfi_app', 'mustawfi'),
    async crash() {
      await program('pg_ctl', '-D', data, '-w', '-m', 'immediate', 'stop')
      await start()
    },
    async stop() {
      await program('pg_ctl', '-D', data, '-w', '-m', 'immediate', 'stop')
      await rm(folder, { recursive: true, force: true })
    },
  }
}

async function findPrograms(): Promise<string> {
  const versions = await readdir('/usr/lib/postgresql').catch(() => [])
  const newest = versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
  return newest ? `/usr/lib/postgresql/${newest}/bin` : (await run('pg_config', ['--bindir'])).stdout.trim()
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer().once('error', reject).listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() => resolve(typeof address === 'object' && address ? address.port : 0))
    })
  })
}
