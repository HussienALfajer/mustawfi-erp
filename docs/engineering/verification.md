# Verification: how we know it is right

**Status, 2026-12-29: `scripts/check.sh` and CI check the documents, the settings and the first part of the walking skeleton (the books).** Whoever builds the next part adds its checks and updates this list.

| Exists | Where |
|---|---|
| I1 to I5 (without import), I7, I9, I11, I12; S0-a, S0-b, S0-d and S0-e; S0-c on the server | `packages/*/test` |
| Worked examples E1 to E8, and the figures of E9 entered online | `packages/books/test/examples.test.ts`, `packages/server/test/books.test.ts` |
| Money never becomes a JavaScript number or an inexact column | `scripts/check_money.py`, `packages/server/test/database.test.ts` |
| A promise that nobody waits for is an error, because it hides failed queries and lets a test pass without running | `biome.json` |

Not yet: everything on a screen, I10, E10, and S0-c on the device. The server sends the warning about a wrong device clock; showing it comes with the screen.

An accounting system has an advantage: most of what must be true can be stated exactly. We use that. A feature is done when a check proves it, not when it looks right.

## What must always be true

Each line becomes a property test: generate thousands of random companies, documents, currencies and orders of events, and look for a case that breaks it.

| ID | Invariant | From |
|---|---|---|
| I1 | Debits equal credits in every entry, exactly, in base currency | R1, rule 1 |
| I2 | The original amount, currency and rate of a line are returned unchanged however often it is saved, synced, exported and imported | R1 |
| I3 | A rounding difference goes to its named account and never disappears | R1 |
| I4 | The trial balance equals the sum of the entries, for any date and any span of years | R8 |
| I5 | A customer's balance equals the sum of that customer's documents, per currency | R3 |
| I6 | Stock value equals the stock account, and the quantity equals the sum of movements | `AUD-08` |
| I7 | A posted document plus its reversal leaves every balance as it was | rule 2 |
| I8 | Entering documents in any order gives the same cost, profit and balances as entering them by date | R20 |
| I9 | A change in the rate or price list changes no posted document | R4 |
| I10 | Two devices that work offline and then sync, in any order, end with the same books; no document is lost or doubled | R5 |
| I11 | Sending the same request twice has the effect of sending it once | R5 |
| I12 | No route returns another company's data | security |
| I13 | A user never receives a field their role hides, on any screen, export, API answer or offline copy | rule 6 |
| I14 | A setup or import that is interrupted at any point leaves all of it or none of it | R7, `MIG-06` |
| I15 | With an expired subscription every report still opens and exports | R9 |

## Kinds of check

1. **End to end, first.** A real browser or application does what a user does, then the test reads the balances. The first flows: create a company and issue the first bill; sell in pounds to a customer who also owes dollars; receive a payment; return goods; enter a back-dated purchase; work offline on two devices and sync; close a period and correct an earlier one.
2. **Property tests** for the table above.
3. **Worked examples.** Small complete books with every expected figure calculated by a person, preferably an accountant. They catch a wrong understanding that generated tests share with the code.
4. **Comparison with another system.** On import, our trial balance must match the old program's (`MIG-05`, `MIG-07`).
5. **Looking.** For screens and prints: a screenshot in Arabic, on desktop and phone width.

Unit tests are welcome where they help. Coverage percentage is not a goal.

## The command

`scripts/check.sh` runs on Ubuntu from a fresh clone, starts what it needs, is quick enough to run on every change (aim for under five minutes) and exits with an error if anything fails. The same script runs locally, in the cloud and in CI, so there is one definition of passing.

`.claude/skills/verify/SKILL.md` explains how to start and use the application like a user, with demo data. Write it together with the first screen, and add to its "gotchas" whenever a session gets stuck.

On Windows, run the script through Git Bash or WSL. CI is the judge if they disagree.

## Risk

A pull request merges by itself when the checks pass (D10). So everything in the last column is finished while it is still a draft.

| Level | Examples | Before it is marked ready |
|---|---|---|
| Low | Text, layout, documents | CI green |
| Normal | A new report, a list, a card | CI green, `/code-review medium`, screenshots in the pull request |
| High | Posting, rounding, cost, sync, migration, permissions, company separation, tax, payments, sign-in | All of the above, an approved spec, new invariant or worked example, a second review in a fresh session at high effort, and a plain-Arabic note to the owner on what could go wrong and how to undo it |

The owner does not read code, so the owner's control comes before the work: the spec and its worked examples. A high-risk change without an approved spec stays a draft until the owner has seen the figures and the behaviour on screen.

## Rules that keep checks honest

- A change that builds a feature does not weaken the tests that judge it. If a test looks wrong, stop and say so; changing it is a separate pull request. One that touches `.github/` or `scripts/check*` is not merged automatically.
- Fix the cause of a flaky test. Do not retry it until it passes.
- Put new automatic gates in warning mode for a week, then make them block.
- Tax, currency and payroll expectations cite a source and a date, because the law moves.
- A bug found by a user becomes a failing test before it is fixed.
