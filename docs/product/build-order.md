# Build order

**Approved by the owner on 2026-12-29 (decision D11 in [../decisions.md](../decisions.md)).** The whole scope of [feature-list.md](feature-list.md) is built, in this order, without choosing one kind of customer first. The order follows what depends on what.

## Stages

| Stage | Modules | Why here |
|---|---|---|
| 0. Walking skeleton | One bill from screen to balanced entry to report to print, online and offline | Shows a flaw in the foundation before anything is built on it. The visual direction is chosen here, after the spec and before the screen (D16) |
| 1. Foundation | PLT, GOV, OFF, UXP, RPT, PRN, DOC; first of all, automatic WhatsApp sending (D18) | Every later module uses them; adding them at the end would mean reopening every module |
| 2. Books | CUR, ACC, PTY, VCH, FIN | Everything else posts into them |
| 3. Trade | ITM, STK, PUR, SAL, TAX | Needs currencies, accounts and parties |
| 4. Completion | BNK, INS, PRM, AUD, MIG, COM, SUB | Needs both books and trade; after it a trading company can run fully on Mustawfi |
| 5. Sales channels | POS, DST, CRM, ECM | Other ways to create the documents of stage 3 |
| 6. Operations | AST, HRP, MFG, SRV, PRJ | Need stock, cost and entries to be settled |
| 7. Specialisation | EXC, SEC, ACP, API, AIX | Combine or expose what the earlier stages built |

## Rules

1. Modules are built one at a time inside a stage, each complete from data to screen, report and print. The next one starts when the checks of [../engineering/verification.md](../engineering/verification.md) pass for the current one.
2. A feature that needs a later module waits for it. The module's spec lists such features and the module they wait for, so none is forgotten; that later module's spec picks them up. Example: `CUR-11` (bulk repricing) belongs to CUR but is built with ITM.
3. A shared module (GOV, OFF, RPT, PRN, DOC, UXP) delivers its engine in stage 1. Each later module then adds its own permissions, offline behaviour, reports and prints as part of being complete.
4. At the end of each stage from stage 2 on, one accountant reviews the figures and screens with generated data. What they find is fixed before the next stage starts. The owner finds the accountant.
5. A change to this order is the owner's decision and is recorded in the decision log.
