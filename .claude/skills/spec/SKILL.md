---
name: spec
description: Interview the owner in Arabic and write an approved specification in docs/specs before a Mustawfi feature is built. Use when the owner types /spec, names a feature ID or asks to plan, specify or design a feature, and before building anything that touches money, stock, permissions, sync, tax or data migration. Not for a change that fits in one sentence.
---

# Write a spec with the owner

The result is one file, `docs/specs/<ID>-<short-name>.md`, that a fresh session can build from without this conversation. The owner knows the trade and does not read code, so the interview is about work, people and numbers, never about technology.

## Before the first question

Read what is already known, so that you ask only what is not:

- the feature's lines in `docs/product/feature-list.md`, and the nine rules at the top of that file
- the matching requirement in `docs/research/comparison-and-requirements.md`
- `docs/PRODUCT.md`, `docs/decisions.md`
- `docs/research/syria-market-facts.md` if tax, currency, payroll or payments are involved. Re-check the fact and note the date

If an open decision in `docs/decisions.md` blocks the feature, say so first and settle it.

## The interview

One question at a time, in simple Arabic, with your recommended answer and why. Prefer a concrete case ("A customer owes 200 dollars and pays in pounds at a new rate. What should the statement show?") over an abstract one. Look for:

- who does this, how often, and what they do today
- the ordinary case with real figures
- what goes wrong: wrong rate, return, back-dated entry, no internet, two people at once, no permission
- what must be left out of this version

Stop when the remaining answers would not change what gets built, usually after five to ten questions. Say what you assumed for the rest. If the feature is too big for one pull request, propose how to split it.

## The file

```markdown
# <ID> <name>

Status: draft | approved by the owner on <date>
Features: <IDs>   Risk: low | normal | high (docs/engineering/verification.md)

## Problem
Who has it and what it costs them. Two or three sentences.

## Behaviour
What the user can do and what the system answers, including Arabic wording for messages that matter.

## Examples
Worked cases with every input and every expected figure: entries, balances, stock. The builder turns each into a test.

## Must stay true
Invariants from docs/engineering/verification.md that apply, and any new one.

## Edge cases
Errors, permissions, offline, conflicts, back-dating, reversal.

## Out of scope

## Assumptions and facts to re-check
With source and date.
```

Describe behaviour, not implementation. Do the arithmetic of every example twice, by two routes, and check that each entry balances.

## Approval

Show the owner a short Arabic summary: what they will be able to do, the examples with their figures, what is left out, and your assumptions. Set the status to approved only after a clear yes. Then give the first message for a fresh session: `Build docs/specs/<file>`. Do not start building in the interview session.
