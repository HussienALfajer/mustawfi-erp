# Sources behind the working method

Read on 2026-12-28 and 2026-12-29. Summaries are in our own words. Product details age quickly: re-check after three months or after a new model.

## Boris Cherny's post, 23 December 2026

He created Claude Code. The thread has twelve points: <https://x.com/bcherny/status/2135821781680509089>. He describes his own work, on a large and mature code base inside Anthropic. Mustawfi has no code yet and one owner who does not program, so not everything transfers.

| # | His point | For Mustawfi |
|---|---|---|
| 1 | Nearly all his work happens in Projects, with large tasks that Claude divides | Adopt after gate 3. Before that there is nothing to divide |
| 2 | Everything in the cloud; the computer only for what needs it | Adopt. It becomes a criterion for the stack |
| 3 | Auto mode for everything | Adopt. Safer than the current bypass mode, with nearly as few interruptions |
| 4 | Give Claude a way to check its work end to end, in a `verify` skill | **The most important one.** See [verification.md](verification.md) |
| 5 | Weekly routines: dead code, flaky tests, CI speed, documents | Later, two at first |
| 6 | Say what you want, not how | Adopt, with a spec for risky work: accounting rules are requirements, not method |
| 7 | Connect Claude to your tools, and ask which context it lacked | Adopt when needed: GitHub first, then error monitoring |
| 8 | Keep product, design and security principles in the repository | Done: `docs/PRODUCT.md`, `docs/DESIGN.md`, `docs/SECURITY.md` |
| 9 | Automate review, follow-up and approval | Adopt. The owner chose automatic merging after the checks (D10). Nobody else on this project can catch a wrong posting rule, so the owner approves worked examples before the build, and drafts wait |
| 10 | Let Claude optimise against a number | Later: opening time on an old PC, time for a ten-line bill, sync size |
| 11 | Ask for explanations as pages or video | Adopt. This is how the owner reviews high-risk work |
| 12 | Ask for things that seem too hard | Adopt for the work, not for the first version's scope |

From his replies: one project per product, plus temporary ones; no fixed cast of custom agents; project threads can also run on your own computer.

## Anthropic articles

| Source | What we took from it |
|---|---|
| [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/), 16 Dec 2026 | Steering, approving and checking move to the model, auto mode, tests and CI. Which files project threads do not load. Cloud environment, `check.sh`, project instructions |
| [Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/), 21 Dec 2026 | Give the full problem and a way to score it; medium effort; ask what does not match up; limit repeated testing |
| [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/), 8 Dec 2026 | Remove "double-check" rituals, step scripts, capital-letter emphasis and mandatory sub-agents. In their tests these added cost without better results |
| [How the Claude Code team thinks about verification](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/), 16 Nov 2026 | End to end first, then property and comparison tests; three rounds, then a person |
| [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/), 15 Oct 2026 | Human attention goes by risk; pull request template |
| [Our PRs doubled every 45 days](https://claude.dev/blog/our-prs-doubled-every-45-days/), 8 Dec 2026 | Billing, user data and security always need a person |
| [A practical guide to shipping with Claude Code](https://claude.dev/blog/the-work-after-you-open-a-pr/), 24 Nov 2026 | `/code-review` before pushing. `/ship` does not commit `CLAUDE.md`, `.claude/` or `.github/`, and does not watch a pull request on Windows or in bypass mode |
| [Which Claude model should you build with](https://claude.dev/blog/which-claude-model-should-you-build-with/) | Better check, then more effort, then a stronger model. Written for 5.5; the order still holds |
| [Safely scaling multi-agent teams with Fable 5.2](https://claude.dev/blog/safely-scaling-multi-agent-teams-with-fable-5-2/), 9 Nov 2026 | Very large teams work when a machine can check every step. A reason to invest in invariants, not a reason to start many agents |
| [The AI-native SDLC playbook](https://claude.com/blog/the-ai-native-sdlc-playbook) | Intent, spec, plan, code, each saved; a person approves the spec |

## Official documentation

[Best practices](https://code.claude.com/docs/en/best-practices) · [Projects](https://code.claude.com/docs/en/claude-projects) · [Cloud environments](https://code.claude.com/docs/en/cloud-environments) · [Permission modes](https://code.claude.com/docs/en/permission-modes) · [Permissions](https://code.claude.com/docs/en/permissions) · [Memory and rules](https://code.claude.com/docs/en/memory) · [Skills](https://code.claude.com/docs/en/skills) · [Model configuration](https://code.claude.com/docs/en/model-config) · [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

Model configuration asks for Claude Code 2.1.354 or later with Opus 5.6. In older versions the name `opus` can mean Opus 5.5.

## Not checked

- Nothing here was tried on Mustawfi code, because there is none. Creating the repository, the cloud environment and the project is still ahead.
- How much of the monthly usage several threads consume on the owner's plan.
- Results quoted from Anthropic are its own measurements on its own work.
