# Mustawfi ERP (المستوفي)

Arabic-first accounting and ERP system for Syrian companies in several business fields, positioned against Al-Ameen (الأمين) and Wakeed (وكيد). The main decisions are settled (D11 to D15); the stage is: build the walking skeleton. Its first part, the books, exists in `packages/`; how to run it is in `README.md`.

The owner decides and approves but does not read code. Explain results, risks and choices in plain Arabic; keep files in the repository in English and text that users see in Arabic.

## Read before you act

| Before | Read |
|---|---|
| Choosing what to build, or how two goals weigh | `docs/PRODUCT.md`, `docs/decisions.md`, `docs/product/build-order.md` |
| A feature, data model or screen | `docs/research/comparison-and-requirements.md`, and the feature's lines in `docs/product/feature-list.md` with the nine rules at its top |
| Any screen or print | `docs/DESIGN.md` |
| Sign-in, permissions, company data, sync, secrets | `docs/SECURITY.md` |
| Tax, currency, payroll or payments | `docs/research/syria-market-facts.md`; re-check the fact, the law was changing in 2026 |
| Writing code or tests, or calling something done | `docs/engineering/stack.md`, `docs/engineering/verification.md` |
| How we work, which session or model, cloud and Projects | `docs/engineering/playbook.md`, `docs/engineering/cloud-and-projects.md` |

The competitor study in `docs/research/` (all but `syria-market-facts.md`) is kept in the private repository `HussienALfajer/mustawfi-research` and in that folder on the owner's computer, because this repository is public and the study holds third-party material. Never commit it here. If you need it and it is missing, as in a cloud session, say so instead of guessing.

To check whether a competitor has a feature, search the two `docs/research/*-feature-catalog.md` files; do not read them whole.

## Rules

- Requirements R1 to R20, the feature list and anything marked "proposal" are not approved. Ask before treating one as settled, and record the owner's decision in `docs/decisions.md`.
- Build from an approved spec in `docs/specs/` (`/spec` writes it). A change that fits in one sentence needs none.
- Quote feature IDs in specs, commits and pull requests. IDs are never reused.
- `docs/product/feature-list.md` and `features.html` are generated: edit `docs/product/source/features.txt`, then run `python docs/product/source/build.py`.
- Money is an exact decimal everywhere, never a floating-point number, and posted documents are reversed, never erased. Customers' books depend on it.
- Out of scope by owner decision (2026-12-28): restaurants and cafes (anything with tables or orders prepared for a guest), and any link to FOX DROP. Do not propose them again. `docs/handoff/` holds the removed features and is not part of the scope.
- Work only inside this folder. Never open, analyse or reuse another project on drive D unless the owner asks for it by name.
- Clean room: never copy code, table structures, texts or designs from either competitor.
- The repository is public: everything in a commit, a pull request or a CI log can be read by anyone and cannot be taken back. Never put real customer data, credentials, vendor files or the owner's personal details in it, in a test or in a cloud session.
- Work on a branch and open a pull request. GitHub merges it by itself when the `check` job passes (decision D10), so a pull request that is not a draft means "finished": open it as a draft while anything is missing, including the review that `docs/engineering/verification.md` asks for. Do not merge by hand. A pull request that changes `.github/` or `scripts/check*` waits for the owner.
- Run `bash scripts/check.sh` before you push. Extend it when you add something that can break.
- Commands that destroy work are blocked in `.claude/settings.json`: if one is really needed, ask the owner to run it.
