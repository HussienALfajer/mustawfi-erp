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
| D11 | 2026-12-29 | O1 settled: no first customer segment. The whole system is built module by module in a fixed order: walking skeleton, foundation, books, trade, completion, sales channels, operations, specialisation. One accountant reviews the result at the end of each stage from the books on | The order and its rules are in [product/build-order.md](product/build-order.md). It adds an order to D5; the scope stays complete. The owner finds the accountant |
| D12 | 2026-12-29 | O2 settled: cloud and an on-premises server are both supported from the beginning, with applications that work offline in both. Each company's books have one home, the cloud or its own server; there is no two-way sync between them | The recommendation was cloud first; the owner chose both. One server program for the two places, not two editions. Every module is checked in both, and safe updates of on-premises servers, moving a company between the two, and an optional encrypted backup to the cloud belong to the foundation stage. `OFF-09` is no longer a later option |
| D13 | 2026-12-29 | O3 settled: version 1, the first that a real company may use, is the system at the end of stage 4 (completion). Building the later stages continues after it | It covers the P1 requirements R1, R3 to R10 and R20, except the point of sale named in R5, which comes in stage 5. Each real company still needs the owner's yes at the time |
| D14 | 2026-12-29 | O4 settled: TypeScript for the server, the screens and the shared rules, with PostgreSQL | Chosen after a small proof of three candidates; results, limits and the checks that follow from it are in [engineering/stack.md](engineering/stack.md) |
| D15 | 2026-12-29 | O5 settled: the repository stays public, the product's code included, with all rights reserved | The recommendation was a private repository; the owner chose public. Confirms D8. Anyone can read the code, nobody is granted a right to use it, and what is published cannot be withdrawn. A notice saying so goes in with the first code |
| D16 | 2026-12-29 | Design starts right after the walking skeleton's spec is approved and before its screen is built. The full design system is built in stage 1, with `UXP` | Two or three directions are shown on the real bill screen and the owner chooses one. Not earlier, because the spec settles what the screen holds; not later, because every module reuses it. Steps in [DESIGN.md](DESIGN.md#when-design-starts) |
| D17 | 2026-12-29 | Any bill or payment may be in dollars. The program warns that the December 2026 circulars restrict domestic trade to pounds, records that it warned, and lets the user continue | The recommendation was dollars for export customers only; the owner chose a warning for all. Changes rule 4 of the feature list; `CUR-10` can still offer a strict mode. A lawyer's view on the circulars and on Decree 5 of 2024 is needed before a real company uses it |
| D18 | 2026-12-29 | Automatic WhatsApp sending through an external, unofficial library is built right after the walking skeleton, with its own spec, ahead of the rest of COM in stage 4 | The official platform appears closed to Syrian companies. The library breaks WhatsApp's terms and the trader's number can be banned whatever the protection. The spec must cover: a separate number for the shop, one message per click to a saved customer who agreed, no bulk sending, a daily limit and spacing, a stop at the first sign of restriction, the trader's written acceptance of the risk, protection of the session because it opens the whole account, and a pinned, reviewed library because malicious copies exist. The assisted button of the skeleton stays as the fallback |
| D19 | 2026-12-29 | The limit on guessing passwords, the end of sessions and the warning about a wrong device clock are built in part 1 of the skeleton instead of later. Its pull request (number 6) may merge automatically | The owner asked for every open remark to be closed first. The exception to "a pull request that changes `.github/` or `scripts/check*` waits for the owner" is for that pull request only. The figures (in 15 minutes 10 wrong attempts for a user from one address, 30 from an address and 100 on a name; 30 days unused, 180 days in any case) are Claude's and can be changed |

## Open

Neither blocks building, but O7 must be settled before public use. The recommendation is Claude's, with its reason. O1 to O5 became D11 to D15.

| ID | Question | Recommendation | Why |
|---|---|---|---|
| O6 | Price and how customers pay | Settle after five to eight interviews with accountants and traders | Not needed to start building |
| O7 | Name safety | Check the Syrian trademark register and domains before any public use | Renaming later is expensive |

## Facts that need a person outside this project

Claude cannot settle these. They come from the research; nothing that depends on them should be promised to a customer.

- The tax authority's current e-invoicing specification and approval procedure.
- Whether the new sales tax and income tax laws are in force.
- A lawyer's view on the December 2026 circulars about pounds-only trade, and on reading a customer's own Al-Ameen database.
- Social insurance shares: sources conflict.
- What accountants really want: no interview has been held.
