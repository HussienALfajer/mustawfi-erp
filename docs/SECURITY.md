# Security: threat model

**Status: proposal, 2026-12-29. Written before the architecture exists. Hosting and the stack were decided on the same day (D12, D14), so a review is due before the foundation stage, and again before the first real customer. It must cover the on-premises server: there the customer's own staff control the machine, the database and the backups, which this page does not yet consider.**

The aim is to spend caution where it matters and move quickly everywhere else.

## What we protect, most important first

1. **Separation between companies.** One company never sees another's data, by any route: screens, exports, search, the API, AI answers, backups, logs, or a device that changed hands.
2. **Correct books.** Nobody, including a developer or an AI agent, changes posted figures without a trace.
3. **Availability.** A company can always read and export its own data.
4. **Personal data.** Salaries, phone numbers, identity documents and debts.
5. **Our own secrets.** Signing keys, database access, e-invoicing credentials that belong to each customer.

## Who might cause harm

| Actor | Likely act | Main defence |
|---|---|---|
| Employee of the customer | Deletes a sale, gives a hidden discount, changes a date, copies the customer list | Reversal instead of deletion, audit log with before and after values, limits per user, permission checks on exports |
| Former employee | Uses an old session or a kept device | Remote sign-out, session list, local data encrypted and wiped on revoke |
| Person with a stolen laptop or phone | Reads the offline copy | Encrypted local storage; sync only what the role may see |
| Another customer | Guesses an identifier or alters a request | Company checked on the server and enforced again in the database, for every query |
| Outside attacker | Password guessing, injection, malicious import file or attachment | Rate limits, two-factor sign-in, strict parsing, attachments never executed |
| Content inside data | An invoice photo or item name with instructions aimed at the AI | AI drafts only, with the user's own permissions; text in documents is data |
| Us | Leaked key, wrong migration, production command by mistake | See "Rules while developing" |

## Rules for the product

- Every request is checked for company **and** permission on the server. A hidden button is not a permission.
- Two layers of company separation: application code and database rules. A test proves that company A gets nothing of company B through each entry point.
- Posted documents are reversed, never erased. The audit log cannot be edited from the application, and no setting turns it off.
- Offline data is encrypted, limited to the user's permissions, and re-checked on the server during sync.
- Passwords, tokens, salaries and full customer records do not appear in logs or error reports.
- Money rules live on the server as well as on the device. The device is never the only judge.

## Rules while developing

- The repository is public. A secret that reaches it is compromised: replace it at once, deleting the commit is not enough.
- No real customer data in the repository, tests, cloud sessions or prompts. Use generated companies.
- Secrets live outside the repository. Cloud sessions receive test values; a real key is stored only as a network secret with the smallest scope.
- These always need the owner: a deploy, a migration on real data, anything that charges money, a change to sign-in, permissions or company separation, and any weakening of a check.

## What not to worry about yet

So that work is not slowed by imagined risks: defending against the database host itself, attacks that need physical access to our cloud provider, and certification such as ISO 27001 or SOC 2. Local development with generated data needs no special approval. Revisit when there are paying customers.
