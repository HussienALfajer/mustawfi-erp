# Decisions

One place for what the owner decided and what is still open. Newest last. Add a line when a decision is made; if one is reversed, keep the old line and point to the new one. Only the owner approves; a recommendation is not a decision.

## Decided

| ID | Date | Decision | Consequence |
|---|---|---|---|
| D1 | 2026-12-28 | The product is called المستوفي ERP in Arabic and Mustawfi ERP in English; folder and repository `mustawfi-erp` | Trademark and domain availability were never checked: see O7 |
| D2 | 2026-12-28 | Restaurants and cafes are out of scope | Module RST removed; its IDs are never reused; notes kept in `handoff/` |
| D3 | 2026-12-28 | No link between Mustawfi and FOX DROP | Do not propose integrations |
| D4 | 2026-12-28 | Mustawfi stays separate from the owner's other projects. Never open or reuse them unless the owner names one | Nothing is borrowed from other folders on the machine |
| D5 | 2026-12-28 | The feature list is the full target scope, without phases or priorities | Order comes from the open decisions below |
| D6 | 2026-12-28 | Clean room: learn behaviour from competitors, copy nothing | Applies to code, tables, texts, icons and screens |
| D7 | 2026-12-29 | All work is done through Claude Code, mostly on Opus 5.6 | The method is in `engineering/playbook.md` |
| D8 | 2026-12-29 | The GitHub repository is public | Branch rules work without a paid plan. Anyone can read the code and plans. No licence has been chosen, so nobody is granted a right to reuse the code: see O5 |
| D9 | 2026-12-29 | The competitor study is kept in a separate private repository, `mustawfi-research` | It is never committed here. On the owner's computer its Git data is in `.research.git`; to save a change: `git --git-dir=.research.git add -A`, then `commit` and `push` with the same option |
| D10 | 2026-12-29 | A finished pull request merges by itself when the checks pass | The owner approves the spec before the work, not the merge after it. Drafts wait. Changes to the checks themselves wait for the owner. Deploying and migrating real data still need the owner's yes |

## Open, in the order to settle them

O1 to O4 each block the ones after them. O5 is needed before the first code is pushed. O6 and O7 block nothing yet, but O7 must be settled before public use. The recommendation is Claude's, with its reason.

| ID | Question | Recommendation | Why |
|---|---|---|---|
| O1 | First segment | Wholesale and general trade | It needs what Mustawfi is best placed to do (currencies, debts, stock, several prices), without cash-drawer hardware on day one |
| O2 | Hosting | Cloud, with applications that work offline; no local server in version 1 | One system to maintain and update; the internet problem is answered by offline work. An optional local server is `OFF-09` |
| O3 | Version 1 | The P1 requirements only: R1, R3 to R10, R20 | They are the reasons to switch. Everything else waits for a paying customer |
| O4 | Technology stack | Compare two or three candidates against the criteria below, with a small proof of offline sync and Arabic printing | Never discussed so far. It is the most expensive decision to reverse |
| O5 | Licence of the public repository, and whether the product's own code stays public | Keep "all rights reserved" until decided; settle it before the first code | Once published, code can be copied by competitors and cannot be withdrawn |
| O6 | Price and how customers pay | Settle after five to eight interviews with accountants and traders | Not needed to start building |
| O7 | Name safety | Check the Syrian trademark register and domains before any public use | Renaming later is expensive |

### Criteria for O4, the stack

1. Builds, runs and tests fully on Ubuntu in a cloud session, so Claude can check its own work. Anything that needs Windows is a small separate part.
2. Real offline work on Windows, web and Android with one shared set of money rules, not one copy per platform.
3. Exact decimals from the database to the screen.
4. Database-enforced separation between companies.
5. Good Arabic: right-to-left layout, shaping in PDF and thermal printing.
6. Fast on old Windows machines.
7. Widely used and stable, so Claude writes it well and a human developer can be hired for it.
8. Few moving parts: one language where possible, one database, one deployable server.

## Facts that need a person outside this project

Claude cannot settle these. They come from the research; nothing that depends on them should be promised to a customer.

- The tax authority's current e-invoicing specification and approval procedure.
- Whether the new sales tax and income tax laws are in force.
- A lawyer's view on the December 2026 circulars about pounds-only trade, and on reading a customer's own Al-Ameen database.
- Social insurance shares: sources conflict.
- What accountants really want: no interview has been held.
