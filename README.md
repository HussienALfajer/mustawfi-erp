# Mustawfi ERP (المستوفي)

Arabic-first accounting and ERP system for Syrian companies. In development: no company uses it yet. What it is: [docs/PRODUCT.md](docs/PRODUCT.md). All rights reserved: [LICENSE](LICENSE).

## What is there

The first part of the [walking skeleton](docs/specs/S0-walking-skeleton.md): the books, without a screen.

| Folder | Holds |
|---|---|
| `packages/books` | Exact decimals, the rules of a bill, its entry, reversal and balances. No dependencies: the server and every device use the same code |
| `packages/server` | The server program and the database. The device sends what it calculated; the server calculates again and refuses a difference |

## Check

Needs Python 3, Node.js 22.18 or later (24 is used in CI) and the programs of PostgreSQL 16 or later.

```bash
bash scripts/check.sh
```

`npm test` runs only the tests. A failing test on random books prints a seed; `SEED=<number> npm test` repeats it.

## Run

The server signs in to the database as `mustawfi_app`, which owns nothing. With the owner's user it refuses to start, because PostgreSQL would then skip the separation between companies. As an administrator of PostgreSQL, once, with passwords of your own:

```sql
create role mustawfi_owner login password '...';
create role mustawfi_app login password '...';
create database mustawfi owner mustawfi_owner;
```

Then create the tables and two invented companies. `demo` prints the users and a random password:

```bash
export OWNER_DATABASE_URL='postgres://mustawfi_owner:...@127.0.0.1:5432/mustawfi'
npm ci && npm run migrate && npm run demo
```

And start the server, on port 3000 unless `PORT` says otherwise:

```bash
DATABASE_URL='postgres://mustawfi_app:...@127.0.0.1:5432/mustawfi' npm start
```

It listens on this machine only. `HOST=0.0.0.0` opens it to the network; put HTTPS in front of it first, because passwords and sessions pass through it. The proxy that does it must run on the same machine and send `X-Forwarded-For`: attempts to guess passwords are counted for each address, and a proxy elsewhere would make everyone one address.

## Talk to it

Every request except `/api/health` carries the device's own time in `Device-Time`, such as `2026-12-29T06:00:00.000Z`, and the answer warns if it is more than 10 minutes wrong. Every request except that one and `/api/sign-in` also carries `Authorization: Bearer <token>`. A device that signs in again sends as `previousTokens` the last token of each user name that has signed in on it, newest first, or `[]`, and so keeps its number in each company; its older sessions there end.

Everything sent to be saved carries `userId`, the user who made it on the device, written down at that moment. It is saved only while that user is signed in. What was refused with `wrong-clock` or `future-date` is not accepted later as it is: the user looks at the date again and the device sends it with a new `madeAt`.

An answer to something saved is `{ saved, warnings }`; a refusal is `{ problems, reference }`.
