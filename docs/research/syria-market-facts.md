# Syrian market facts that shape the product

Checked 2026-12-28. Labels: **official (reported)** = a government statement carried by a news outlet or agency; **claim** = a company's own page; **draft** = not confirmed as law in force. No official legal text was read: the tax authority's site failed to load. **Re-check every row before coding a rule; all rates must be dated settings, never constants.**

## Currency

| Fact | Label | Source |
|---|---|---|
| 100 old pounds = 1 new pound since 1 January 2026 | official (reported) | https://www.alarabiya.net/aswaq/economy/2026/01/03/مصرف-سوريا-استبدال-العملة-لا-يعني-تخفيضا-لقيمتها |
| The exchange period ended 30 July 2026. Old notes lost legal force on 31 July (SANA) or 2 August (Al Jazeera). Withdrawal continues for 5 years at the central bank in Damascus only | official (reported) | https://sana.sy/economy/2537319/ and https://www.aljazeera.net/ebusiness/2026/8/2/سوريا-تبدأ-سحب-العملة-القديمة-وتلغي |
| Three eastern provinces had an extension to 20 August 2026 | official (reported) | https://www.aljazeera.net/news/2026/8/5/تمديد-مهلة-استبدال-العملة-شرقي-سوريا |
| Circulars of 13 to 16 December 2026 require domestic pricing, invoices, buying and selling in pounds only. A lawyer calls them circulars, not new law, and points to Decree 5 of 2024 (criminal penalties for foreign currency as a means of payment) | official (reported) + opinion | https://www.aljazeera.net/news/2026/12/18/توجه-حكومي-لحصر-التداول-بالليرة and https://www.almodon.com/economy/2026/12/28/حصر-التعامل-بالليرة-في-سوريا-فجوة-الصرف-تنعش-السوق-السوداء |
| Import and export operations are outside those circulars | official (reported by Al Mashhad) | https://www.almashhad.com/article/174515324408726-economy/809857361566541- |
| Official and market dollar rates differ; dollars, Turkish lira and pounds were all in use in the north in May 2026 | press | https://www.aljazeera.net/ebusiness/2026/5/28/تعدد-العملات-سوريا-أسعار-أزمة |

**Design consequences**: domestic documents, labels and price lists print in pounds only; the foreign reference price stays internal; several rate types are needed; old-pound conversion matters for importing old books and comparing years, not for daily work.

## Tax and e-invoicing

| Fact | Label | Source |
|---|---|---|
| Sales tax: 5% general rate with higher special rates, planned to replace the consumption tax from 2026. Sources disagree on whether it is in force | draft / unclear | https://www.noonpost.com/348652/ , https://syriahub.net/ |
| Income tax: individuals 6% then 8%, companies 10% or 15%, 60 million (old) pounds yearly exemption | draft | https://www.noonpost.com/348652/ |
| E-invoicing exists and has been imposed by sector. No general 2026 obligation was found | press | https://www.enabbaladi.net/595572/ , https://www.enabbaladi.net/689779/ |
| Programs need approval from the tax authority. One vendor says decision 885 of 27 September 2026 sets 26 requirements and lists 22 | claim | https://flowiax.com/e-invoicing-syria/ |
| Al-Ameen's restaurant product documents a Syrian setup: tax number, station number per store, registered program name, test and live modes, manual sending | docs | https://docs.alameensoft.com/tablies/guide/settings/taxes/syria-e-invoices/ |

Requirements that vendor page lists, in our own words: send each invoice by API with the total before discount and tax; unique GUID; QR on tax invoices only; no edit or delete after saving; reprints marked as numbered duplicates; for restaurants, an invoice opened with the table, with open and close time and guest count; no amounts on kitchen tickets; charges added automatically; log of cancellations and edits with user and device; report of sent, returned and net sales; program name and approved version on screen and reports; protection of files; legal retention; tax rounded up to the new pound.

## Payroll

| Fact | Label | Source |
|---|---|---|
| Social insurance wage floor 12,560 and ceiling 211,400 new pounds from 1 June 2026 | official (reported) | https://sana.sy/locals/2476913/ |
| Contribution shares: sources conflict (employer 14%, 16.9% or 17%; employee about 7%) | unclear | https://legalhub.me/sy/social-insurance , https://worklink.sy/en/syria-social-insurance-and-payroll-tax |

## Payments

| Fact | Label | Source |
|---|---|---|
| Wallets (Sham Cash, Syriatel Cash) are widely used by merchants; confirmation is often manual, by transaction number or screenshot | claim | https://mtjry.online/guides/online-payment-syria |
| Syriatel Cash offers merchant accounts and QR. Whether any wallet offers a confirmation API is unverified | claim | https://levantbusiness.com/2026/08/24/electronic-payment-companies-syria/ |
| International cards started returning in 2026 on a small scale | claim | same |
| Cash on delivery remains the most trusted method for online orders | claim | https://mtjry.online/guides/online-payment-syria |
