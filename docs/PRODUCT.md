# Product: what Mustawfi is and how to choose

**Status: proposal written 2026-12-29 from the approved scope and the research. The owner has approved only the lines marked (approved).** Decisions and their dates are in [decisions.md](decisions.md).

Read this before you specify or build anything. It settles questions the feature list cannot: who we build for, what wins when two goals collide, and what we refuse.

## In one paragraph

Mustawfi ERP (المستوفي) is an Arabic-first accounting and ERP system for Syrian companies (approved). It competes with Al-Ameen, which is deep but tied to a Windows server and hard to start, and with Wakeed, which is modern but younger and sold only by subscription. Mustawfi should feel ready in minutes, keep working when the internet does not, and be trusted by an accountant to the last pound.

## Who uses it

| Person | What they need | What makes them leave |
|---|---|---|
| Owner of the company, often on a phone | Profit, cash and debts at a glance; no surprises | Numbers they cannot explain or trust |
| Accountant, eight hours a day at a keyboard | Speed, exact balances, a report that opens the document behind a figure | Mouse-only screens, slow lists, entries that change by themselves |
| Seller or cashier, little training | One screen, few words, no way to break the books | Technical errors, waiting |
| Storekeeper and field representative | Works offline, on a cheap phone | Lost or doubled documents |
| Outside accounting office | Several companies, one login | Asking each client for files |

## Principles, in order

When two of them collide, the higher one wins.

1. **The books are right.** Every entry balances exactly, and a figure can always be traced to its document. We would rather refuse to save than save something wrong.
2. **Nothing is lost.** Not in a power cut, an internet cut, a sync conflict, a failed import or an expired subscription. Reading, printing and exporting always work.
3. **The user understands what happened.** Plain Arabic: what happened, what to do next. No internal terms, no English error text.
4. **Fast for the person who uses it all day.** Keyboard first, dense where accountants work, simple where sellers work.
5. **Syrian reality first.** Pounds by default on domestic documents (D17), several exchange rates, weak internet, old hardware, laws that change by circular.
6. **Deep where it matters, absent elsewhere.** One finished feature beats five that exist only in the menu.

## What we do not do

- Restaurants and cafes: anything with tables or orders prepared for a guest (approved, 2026-12-28).
- Any link to FOX DROP (approved, 2026-12-28).
- Lending, holding customer money, storing cards, or publishing exchange rates for the market. These need licences or carry legal risk.
- USB keys, shutdown deadlines, or locking a company out of its own data.
- Copying code, tables, texts or designs from Al-Ameen or Wakeed. Learn the behaviour, then build our own.

## How to use the scope

[product/feature-list.md](product/feature-list.md) holds 546 features in 38 modules and nine rules that apply to every module. It is a destination, not a plan: it has no order on purpose. The order is in [product/build-order.md](product/build-order.md); version 1 is the end of its stage 4 (D13). What each part must achieve comes from the requirements R1 to R20 in [research/comparison-and-requirements.md](research/comparison-and-requirements.md).

A feature is ready to build when it has an approved spec in `docs/specs/`. A line in the feature list is not a spec.
