# Working method with Claude Code

How Mustawfi is specified, built, checked and merged. Written 2026-12-29 for Opus 5.6 and Claude Code of that date. Evidence and sources: [sources.md](sources.md). Checks: [verification.md](verification.md). Cloud: [cloud-and-projects.md](cloud-and-projects.md). The owner's Arabic version: [guide-ar.html](guide-ar.html); update it when this method changes.

The idea in one line: **the owner decides what and approves it; Claude chooses how, and proves that it works with a check the owner can trust.**

## Where the project stands

| Gate | Done when | State on 2026-12-29 |
|---|---|---|
| 1. Decisions | O1 to O4 in [../decisions.md](../decisions.md) are settled | done on 2026-12-29 (D11 to D14) |
| 2. Repository | Public GitHub repo, Claude GitHub App, cloud environment | repo created; app and environment open |
| 3. Walking skeleton | One bill goes from screen to balanced entry to report, offline and online, with the checks extended to code and a `verify` skill. The owner chooses the visual direction before its screen is built (D16) | part 1 of 4 (books) built and checked by `scripts/check.sh`; screen, offline and print to come |
| 4. Projects | Threads in the cloud build approved specs, a few at a time | waits for 3 |

Do not skip a gate. Cloud threads follow whatever checks exist; without gate 3 they would produce code that nobody has proved.

## How a feature moves

1. **Intent.** The owner says the problem in their own words, with a feature ID if known.
2. **Spec.** `/spec` interviews the owner and writes `docs/specs/<ID>-<name>.md`: behaviour, examples with real numbers, acceptance tests, out of scope. **The owner approves it.** Nothing risky is built without this.
3. **Build in a fresh session.** The message is short: "Build `docs/specs/<file>`." Claude writes the acceptance tests first, then the code. A fresh session keeps the interview's dead ends out of the work.
4. **Prove it.** The tests pass, and Claude used the running application the way a user would. The report shows the evidence, not a statement that it works.
5. **Review.** `/code-review medium` on the diff, against the spec. Style is not a finding. At most three rounds; if it still fails, stop and bring the owner in.
6. **Merge.** Pull request with testing, risk and how to revert. It stays a draft until the work, the review and the extra steps for its [risk](verification.md#risk) are complete. Then it is marked ready, and GitHub merges it when the check passes.
7. **Learn.** A bug that slipped through becomes a test first, and a rule only if a test cannot catch it.

Skip steps 1 and 2 for a change you can describe in one sentence.

## Which session for what

| Work | Where | Model and effort |
|---|---|---|
| Decisions, specs, looking at screens together | Local session with the owner | Opus 5.6, medium |
| The walking skeleton | One ordinary cloud session | Opus 5.6, high |
| A normal feature or fix | One cloud session or thread per spec | Opus 5.6, medium |
| Money rules, sync, permissions, migrations, a bug that keeps returning | One session, nothing else beside it | Opus 5.6, high |
| Many small visual tweaks in a row | Local session | Sonnet 5.6, or Opus 5.6 at low |
| Choosing the stack and architecture (O4), a very large migration, days of unattended work with many agents | Dedicated session | Start with Opus 5.6 at high; Fable 5.2 only when that falls short or the scale needs it |
| Printing, Windows packages, scales, barcode and cash hardware | On the owner's PC | Opus 5.6, medium |

When quality is not good enough, change one thing at a time in this order: give a better check, raise the effort one level, then use a stronger model. Change model between tasks, not in the middle of one.

## How to ask

Say the result, the reason and how it will be judged. Leave the method to Claude unless a method is a requirement.

A good request has four parts:

- **What and why:** "Accountants re-enter yesterday's rate by hand and get it wrong."
- **What Claude cannot see:** an accountant's habit, a paper form, a screenshot, a legal point.
- **Done means:** the examples or tests that must pass.
- **Limits:** what must not change, what needs a question first.

Works well with Opus 5.6:

- Give the whole problem at once, even a large one, instead of feeding steps.
- "Tell me what does not match up" when several documents or numbers are involved.
- "Do not do more than I asked" when the scope must stay small.
- "What did you miss, and what would you have needed to know?" at the end of a hard task. Put the answer in the repository.
- For a design, ask for two or three directions as rendered pages, then choose.

Drop these habits; they came from older models: capital letters and IMPORTANT, "think step by step", "double-check your work" after every step, long step lists, a tour of the folders, a fixed team of specialist agents.

After two failed corrections of the same thing, stop. Start a new session with a better request that includes what was learned.

## Where knowledge lives

| Kind | Place | Rule |
|---|---|---|
| What every session needs and cannot find in the code | `CLAUDE.md` | Under 200 lines. Each line must earn its place |
| Why the product is as it is | `docs/PRODUCT.md`, `DESIGN.md`, `SECURITY.md`, `decisions.md` | Change through a pull request |
| What to build | `docs/product/`, `docs/specs/` | Quote IDs |
| Rules for one part of the code | `.claude/rules/*.md` with `paths:` | Add when that part exists |
| A repeated procedure | `.claude/skills/<name>/SKILL.md` | Add after doing it by hand twice |
| What must never happen | Deny rule, hook, CI check or branch rule | A sentence in a document is only a request |
| The owner's preferences and passing state | Claude's memory on the PC | Not visible to cloud sessions, so nothing the project depends on |

The documents are in English because Claude reads them; whatever the owner or a customer sees is in Arabic. When code and document disagree, fix the wrong one in the same pull request.

## Protection already in the repository

`.claude/settings.json` sets the model to Opus and blocks commands that throw away work, force-push, merge a pull request or read secret files. These rules hold in every permission mode in local sessions and ordinary cloud sessions. **Project threads do not load them**, and they match only the text of a command, so they are a seat belt and not a wall. CI and GitHub branch rules are the wall.

If a rule blocks something legitimate, say so and let the owner run it. Do not look for a way around.

## Routine upkeep, once there is code

Scheduled cloud tasks that open a draft pull request, so that the owner sees it before it merges. Start with the first two; add another when its absence hurts.

- Weekly: find flaky and slow tests and fix the root cause.
- Weekly: compare documents with code and fix what is out of date.
- Monthly: remove dead code and duplicates.
- Monthly: re-check [../research/syria-market-facts.md](../research/syria-market-facts.md) and list what changed, with sources.
- After each new Claude model: `/doctor prompt-audit`, then remove instructions that are no longer needed.
