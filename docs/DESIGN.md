# Design principles

**Status: proposal, 2026-12-29. No visual identity, colours, typeface or component library has been chosen.** This file holds the principles that will survive that choice. When the design system exists, link it here and delete whatever it replaces.

## When design starts

Decision D16 in [decisions.md](decisions.md), 2026-12-29. The dates depend on the spec, so the start is an event, not a day.

| Step | Starts when | Result |
|---|---|---|
| 1. Direction | The walking skeleton's spec is approved, before its screen is built | Two or three directions as rendered pages of the bill screen, in Arabic; the owner chooses one. Then colours, typeface, spacing and only the components the bill needs, on screen and in print |
| 2. Full system | Stage 1 of [product/build-order.md](product/build-order.md), with `UXP` | Tables, lists, forms, reports and prints, in simple and accountant mode, before the modules of stage 2 use them |

Needed from the owner before step 1: a logo or preferred colours if there are any, and two or three programs whose look they like, other than the two competitors.

## Principles

1. **Right to left is the default, not a translation.** Design in Arabic first and check English second. Numbers, codes, dates and foreign names sit inside right-to-left text without breaking its order. Use logical directions (start, end), never left and right.
2. **Keyboard first for daily work.** A ten-line bill is entered without touching the mouse (requirement R10). Focus is always visible, Enter moves to the next useful field, and shortcuts are shown where they apply.
3. **One pattern per job.** Each module has the same three groups: data, operations, reports. Every list, card and document behaves like the others. A new pattern needs a reason in the spec.
4. **Dense for the accountant, calm for everyone else.** `UXP-02`: simple mode and accountant mode over the same data.
5. **Money is unmistakable.** Always show the currency. Align digits, use the same number of decimals in a column, and never rely on colour alone for a negative amount. Domestic documents are in pounds unless the user chose otherwise after the warning (D17); an internal foreign price never shows.
6. **Say what happened and what to do.** An error names the problem, the next step and a reference number. An empty list says why it is empty and offers the first action. A slow action shows progress. An offline or unsynced document says so on the document itself.
7. **Show the effect before a big change.** Repricing, import, rate changes and back-dated purchases show what will change before saving (R4, R12, R20).
8. **Works on old hardware.** Assume a small screen, a slow processor and a weak connection.

## Avoid

These were seen in the competitors and are the reason people struggle there:

- hundreds of settings on one screen, or permissions as one long raw list
- locked modules filling the main menu
- technical words during setup (server, instance, database)
- raw English errors such as "Attempted to divide by zero"
- strong stripes and many competing colours behind numbers

Never reuse a competitor's screen, icon or text. The images in `research/images/` (private repository) are evidence for the study, not references for design. See [decision D9](decisions.md).

## Before a screen is shown to the owner

Look at it rendered, in Arabic, at desktop and phone width, with realistic long names and large amounts. Check the empty, loading, error and offline states. Then have the `critic` agent review it, and fix what is real; two rounds at most.
