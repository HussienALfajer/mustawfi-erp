# Technology stack

**Approved by the owner on 2026-12-29 (decision D14 in [../decisions.md](../decisions.md)).** One language, TypeScript, for the server, the web application and the shells around it, with PostgreSQL as the database. Libraries below the ones named here are chosen while building the walking skeleton.

| Part | Choice |
|---|---|
| Shared rules | One TypeScript package for money, posting and document rules, used by the server and by every device |
| Server | Node.js LTS. The same program runs in the cloud and on a company's own server (D12) |
| Database | PostgreSQL, with row-level security between companies |
| Screens | React in the browser, installable, working offline from local storage |
| Windows and Android | The same screens inside a small shell, for direct thermal printing, encrypted local storage and devices |

## Criteria, set before the proof

1. Builds, runs and tests fully on Ubuntu in a cloud session, so Claude can check its own work. Anything that needs Windows is a small separate part.
2. Real offline work on Windows, web and Android with one shared set of money rules, not one copy per platform.
3. Exact decimals from the database to the screen.
4. Database-enforced separation between companies.
5. Good Arabic: right-to-left layout, shaping in PDF and thermal printing.
6. Fast on old Windows machines.
7. Widely used and stable, so Claude writes it well and a human developer can be hired for it.
8. Few moving parts: one language where possible, one database, one deployable server.

## How it was chosen

A small proof on 2026-12-29 gave the same tasks to three candidates: TypeScript (Node 24, React), C# (.NET 10, Blazor WebAssembly) and Dart (3.11, Flutter 3.41). The proof code was thrown away; the numbers are from one run on the owner's PC.

| Measure | TypeScript | C# | Dart |
|---|---|---|---|
| Wrong results in 20,000 random bills, against figures calculated separately in Python | 0 | 0 | 0 |
| Two offline devices, 401 documents, about a third of the replies lost: lost or doubled documents | 0 | 0 | 0 |
| Sum of all entries; both devices equal; losing version of a conflict kept | 0.00; yes; yes | 0.00; yes; yes | 0.00; yes; yes |
| Documents another company can read | 0 | 0 | 0 |
| Same bill screen, compressed download | 67 KB | 2,433 KB | 3,330 KB |
| First opening, processor slowed 4 times, 2 Mbit/s | 0.8 s | 13.5 s | 16.5 s |
| Second opening, processor slowed 4 times | 0.3 s | 3.4 s | 1.7 s |
| 2,000 bills calculated in the browser, processor slowed 6 times | 0.2 s | 2.8 s | 0.8 s |

Only TypeScript was also tried offline in a real browser: 100 bills on two devices, one browser closed and reopened while offline, then synced to equal totals. Arabic shaping was correct in PDF from TypeScript (through Chrome) and Dart; C# printing was not tried.

**Not tried:** a really old computer, installed Windows and Android applications (where Flutter is stronger than in a browser), a real printer, Flutter's WebAssembly mode, and ahead-of-time compilation of Blazor. The browser ran without a graphics card, which costs Flutter more than the others.

## What the proof taught us

These become checks in the walking skeleton.

1. **Money never touches the `number` type.** TypeScript has no exact decimal. All amounts, rates and quantities go through the shared money package, travel as text in JSON, and are `numeric` in the database. An automatic check rejects anything else.
2. **After a conflict the server must send back the version that won.** The first attempt did not, and the losing device kept showing its own version although the books were right (I10 in [verification.md](verification.md)).
3. **Sync order needs a lock per company.** A device asks for "everything after number N"; without the lock, two simultaneous transactions can commit out of order and a device can skip one.
4. **The server calculates every entry again.** It never accepts a device's totals.
5. **Phone numbers and dates turn around inside Arabic text.** `011-555-0100` was printed as `0100-555-011` by both engines tried. Such values need their own left-to-right isolation, on screens and prints, and a visual test.
6. **Row-level security needs a database user that does not own the tables**, otherwise PostgreSQL skips the rules.
