# S0 Walking skeleton: one bill from screen to entry, report and print, online and offline

Status: approved by the owner on 2026-12-29
Features, each in the reduced form described here: `CUR-01`, `CUR-02`, `CUR-06`, `CUR-09`, `CUR-12`, `CUR-20`, `ACC-08`, `ACC-17`, `SAL-03`, `SAL-10`, `PTY-02`, `OFF-01`, `OFF-02`, `OFF-03`, `OFF-04`, `OFF-05`, `OFF-08`, `OFF-09`, `PRN-02`, `PRN-04`
Risk: high ([verification](../engineering/verification.md#risk))

S0 means stage 0 of the [build order](../product/build-order.md). None of the features above is complete after this; the spec of its own module finishes it.

## Problem

Nothing has been built, so nobody knows whether the foundation holds: exact money in two currencies, balanced entries, work without internet, Arabic print. A flaw found after ten modules would mean reopening ten modules. This is one thin thread through every layer, on generated data. No real company uses it.

## Behaviour

### What is there at the start

Two generated companies, each with two users, a few customers and items, and an exchange rate. Every user of a company can do everything in it. The base currency is the pound (SYP); the second currency is the dollar (USD). The accounts are fixed: pound cash, dollar cash, customers, sales, rounding differences (فروقات التقريب).

A device needs a connection once, to sign in. It then receives its device number and a copy of the company's data, and works offline from there, also after it is closed and reopened.

### The bill

1. **Customer**: chosen by typing part of the name, or added on the spot (name, WhatsApp number optional). «زبون نقدي» is the unnamed customer and cannot owe money.
2. **Date**: today. An earlier date is allowed, a later one is refused.
3. **Currency**: pound by default, or dollar.
4. **Exchange rate**: the latest one in effect on the bill's date, shown with its date, changeable on the bill. The bill keeps it. A later rate changes no saved bill.
5. **Lines**: item, quantity (up to 3 decimals), unit price, line total. An item has one price, in pounds or in dollars. If that is not the bill's currency, the program converts it at the bill's rate and proposes the result **as it is**, up to 4 decimals: 4.15 dollars at 121.50 is 504.225. The seller can change it. The line total has 2 decimals. An item can be added on the spot (name, unit, price, price currency).
6. **Payment**: one field for pounds and one for dollars, whatever the bill's currency. Nothing entered means fully on credit. The other currency is converted at the bill's rate, to 2 decimals. The remainder is owed in the bill's currency.
7. **Rounding**: when what is left, or paid in excess, is less than 10 pounds on a pound bill or less than 0.10 dollar on a dollar bill, the program proposes to close it: «بقي 2.25 ل.س. هل تسجّلها خصم تقريب؟» or «زاد 2.75 ل.س. هل تسجّلها إضافة تقريب؟». It never does this by itself. Accepted, the amount goes to the rounding differences account and the customer owes nothing. Declined, a remainder stays as a debt.
8. **Save**: the bill gets its number and its entry in one step. There is no separate posting step. The bill then offers print, send and new bill.

A ten-line bill is entered without the mouse.

**Dollar warning.** Choosing the dollar as the bill's currency, or entering a dollar payment, shows this on the bill, and saving is still possible: «بحسب تعاميم كانون الأول 2026، البيع داخل سوريا بالليرة حصرًا، والاستيراد والتصدير مستثنيان. يمكنك المتابعة، والمسؤولية على الشركة.» The bill records that the warning was shown, to whom and when. The text is a dated setting, not a constant. Decision D17.

### Number

`<device>-<serial>`: 1-0001, 1-0002 on device 1, 2-0001 on device 2. It is final from the moment of saving, with or without internet, and is never changed or reused. Each device's series has no gaps.

### The entry

- Debit cash, per currency received. Debit the customer for the remainder, in the bill's currency. Credit sales with the bill's total. Rounding as in the examples.
- Each line keeps the original amount, currency, rate and pound amount (2 decimals).
- Halves are rounded away from zero, everywhere.
- If the pound amounts differ after conversion, the difference is a line of its own on the rounding differences account. It is never hidden in another line.
- The entry can be opened from the bill, and the bill from the entry.

### Cancel and correct

A saved bill cannot be edited or erased. It offers:

- **«إلغاء وتصحيح»**: opens a new bill filled with the same customer, lines, rate and payment. Saving it does three things together or none of them: reverses the first bill, saves the new one with its own number, and links the two. Leaving without saving changes nothing.
- **«إلغاء الفاتورة»**: reverses it without a replacement. If money was received, it says so first: «سيُسجَّل خروج 2,000 ل.س من الصندوق.»

The reversal repeats the first entry with the sides exchanged, at the first bill's rate, so nothing is left over. It is dated on the day of the correction, and so is the new bill. The first bill stays in every list with «ملغاة» and the number of its replacement. A reason can be written; user and time are always recorded.

**Offline, only the device that issued a bill can cancel or correct it.** Another device answers: «هذه الفاتورة صادرة من الجهاز 1. صحّحها منه، أو انتظر عودة الاتصال.» Online, any device can.

### Offline and sync

- Everything on this page works without internet, except the first sign-in, opening WhatsApp and resolving a review. No action waits for the network.
- Each bill shows one state: «محفوظة على هذا الجهاز», «وصلت إلى الخادم» or «تحتاج مراجعة».
- Sending starts by itself when the connection returns, and can be repeated without effect.
- The server calculates every bill again. If its result differs from the device's, or it cannot accept the bill, the bill is kept as «تحتاج مراجعة» with a reason in Arabic and a reference number. It is never dropped.
- **The same bill corrected twice.** Device 1 can be offline while device 2, online, corrects the same bill. The correction that reaches the server first is in the books. The other is kept as «تحتاج مراجعة», changes no balance, and device 1 receives the version in the books. A user opens both side by side and chooses **«إبقاء المسجّلة»**, which marks the waiting one «مستبعدة», or **«اعتماد هذه»**, which reverses the one in the books and posts the waiting one. If both were plain cancellations there is nothing to review.
- The same server program also runs on a machine inside the company. When the internet is cut there, devices keep reaching it over the local network. The application loads nothing from any other address.

### Reports

All open offline, from what is on the device, and say so: «آخر تحديث من الخادم 10:42. على هذا الجهاز 3 فواتير لم تُرسل بعد، وهي محسوبة هنا. فواتير الأجهزة الأخرى التي لم تُرسل لا تظهر.»

- **Bills**: number, date, customer, total, remainder, state.
- **Customer statement**: a section per currency; date, bill, total, rounding, paid (all in the bill's currency), change, running balance. Cancelled bills and their reversals are visible.
- **Trial balance** in pounds, for any date: debits, credits and balance per account, and the totals. A figure opens the lines behind it, and a line opens its bill.

### Print, files and WhatsApp

- One template in three sizes: 80 mm, A5, A4, through the normal print window and the printer's own driver.
- It shows company, number, date, customer, lines, total, rounding if any, net, paid, remainder, and the net in words. Pound bills are in pounds. A dollar payment on one is shown as received, with its value: «20 دولار، بما يعادل 2,430 ل.س». The internal dollar price of an item never appears. A cancelled bill prints «ملغاة» and the replacement's number.
- The bill and the statement can be saved as **PDF** and **Excel**, also offline. In Excel, amounts are numbers, equal to those on screen, on a right-to-left sheet.
- **«إرسال واتساب»** on the bill and the statement. The user chooses PDF, Excel or both; PDF is preselected.
  - *Computer*: saves the file under a clear name («فاتورة 1-0001 - أبو أحمد.pdf»), then opens the customer's chat with a ready text. The user drags the file in and sends. The screen says that this step is theirs.
  - *Phone*: opens the share list with the file attached; the user picks WhatsApp and the customer. A file type the phone will not share is saved instead, with a sentence saying where.
  - *Text*: «مرحبًا أبو أحمد، فاتورتك رقم 1-0001 بتاريخ 29/12/2026 بمبلغ 5,000 ل.س، المدفوع 2,000 ل.س، المتبقي 3,000 ل.س.»
  - *No number on the card*: asks for it, saves it, continues. A number starting with 09 becomes +963 9.
  - *Offline*: the file is saved and the message says that sending needs a connection.
  - The bill records «فُتح واتساب» with the time, never «أُرسلت», because the program cannot know.

## Examples

Calculated on 2026-12-29 by two independent routes; every entry balances. Rates are invented. Dr = debit, Cr = credit, right column in pounds.

**E1. Part cash, part credit.** Abu Ahmad, 10 × 500 SYP = 5,000. Pays 2,000 SYP.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Pound cash | 2,000 SYP | 2,000.00 | |
| Customer | 3,000 SYP | 3,000.00 | |
| Sales | 5,000 SYP | | 5,000.00 |

**E2. Dollar price, pound bill, rounding discount.** Item at 4.15 USD, rate 121.50: unit price 504.225, 10 units = 5,042.25. Pays 5,040; 2.25 is accepted as rounding.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Pound cash | 5,040 SYP | 5,040.00 | |
| Rounding differences | 2.25 SYP | 2.25 | |
| Sales | 5,042.25 SYP | | 5,042.25 |

**E3. Rounding addition.** The same bill, pays 5,045: pound cash Dr 5,045.00; sales Cr 5,042.25; rounding differences Cr 2.75.

**E4. The limit.** The same bill:

| Pays | Left | Rounding proposed |
|---|---|---|
| 2,000.00 | 3,042.25 | no |
| 5,032.25 | 10.00 | no |
| 5,032.26 | 9.99 | yes |

**E5. Pound bill paid in both currencies.** The same bill, pays 20 USD (2,430.00) and 2,610 SYP, together 5,040.00; 2.25 accepted as rounding.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Dollar cash | 20 USD at 121.50 | 2,430.00 | |
| Pound cash | 2,610 SYP | 2,610.00 | |
| Rounding differences | 2.25 SYP | 2.25 | |
| Sales | 5,042.25 SYP | | 5,042.25 |

**E6. Dollar bill paid in both currencies.** 10 × 4 USD = 40 USD, rate 125. Pays 10 USD and 1,250 SYP (= 10 USD). Owes 20 USD.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Dollar cash | 10 USD at 125 | 1,250.00 | |
| Pound cash | 1,250 SYP | 1,250.00 | |
| Customer | 20 USD at 125 | 2,500.00 | |
| Sales | 40 USD at 125 | | 5,000.00 |

**E7. A conversion that does not divide evenly.** 10 × 4.15 = 41.50 USD, rate 121.50. Pays 2,000 SYP = 16.46 USD (16.4609…). Owes 25.04 USD.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Pound cash | 2,000 SYP | 2,000.00 | |
| Customer | 25.04 USD at 121.50 | 3,042.36 | |
| Sales | 41.50 USD at 121.50 | | 5,042.25 |
| Rounding differences | 0.11 SYP | | 0.11 |

**E8. Rounding on a dollar bill.** The same bill, pays 41.45 USD; 0.05 USD accepted as rounding.

| Account | Original | Dr | Cr |
|---|---|---|---|
| Dollar cash | 41.45 USD at 121.50 | 5,036.18 | |
| Rounding differences | 0.05 USD at 121.50 | 6.08 | |
| Sales | 41.50 USD at 121.50 | | 5,042.25 |
| Rounding differences | 0.01 SYP | | 0.01 |

**E9. A small complete book.** Two devices, offline all day, then synced in any order. Al-Nour is a second customer.

| Time | Event |
|---|---|
| 09:00 | 1-0001: E1, Abu Ahmad |
| 09:10 | 1-0002: E5, Al-Nour, rate 121.50 |
| 09:30 | 2-0001: E7, Al-Nour, rate 121.50 |
| 12:00 | The rate becomes 125. No bill above changes |
| 12:30 | 2-0002: E6, Abu Ahmad, rate 125 |
| 13:00 | Device 1 corrects 1-0001 to 8 units. 1-0003: 4,000 SYP, paid 2,000, owes 2,000 |

Trial balance before 13:00, and at the end:

| Account | Before: Dr | Cr | Balance | End: Dr | Cr | Balance |
|---|---|---|---|---|---|---|
| Pound cash | 7,860.00 | 0.00 | 7,860.00 Dr | 9,860.00 | 2,000.00 | 7,860.00 Dr |
| Dollar cash (30 USD) | 3,680.00 | 0.00 | 3,680.00 Dr | 3,680.00 | 0.00 | 3,680.00 Dr |
| Customers | 8,542.36 | 0.00 | 8,542.36 Dr | 10,542.36 | 3,000.00 | 7,542.36 Dr |
| Sales | 0.00 | 20,084.50 | 20,084.50 Cr | 5,000.00 | 24,084.50 | 19,084.50 Cr |
| Rounding differences | 2.25 | 0.11 | 2.14 Dr | 2.25 | 0.11 | 2.14 Dr |
| **Total** | **20,084.61** | **20,084.61** | | **29,084.61** | **29,084.61** | |

Balances at the end: Abu Ahmad 2,000 SYP and 20 USD; Al-Nour 0 SYP and 25.04 USD.

Abu Ahmad's statement at the end (no rounding on his bills, so that column is left out here):

| Currency | Document | Total | Paid | Change | Balance |
|---|---|---|---|---|---|
| SYP | 1-0001 (ملغاة) | 5,000.00 | 2,000.00 | +3,000.00 | 3,000.00 |
| SYP | Reversal of 1-0001 | −5,000.00 | −2,000.00 | −3,000.00 | 0.00 |
| SYP | 1-0003 | 4,000.00 | 2,000.00 | +2,000.00 | 2,000.00 |
| USD | 2-0002 | 40.00 | 20.00 | +20.00 | 20.00 |

**E10. One bill corrected on two devices.** Only 1-0001 (E1) exists. Device 1, offline, corrects it to 8 units: 1-0002, 4,000, paid 2,000. Device 2, online, corrects it to 9: 2-0001, 4,500, paid 2,000. Device 2 reaches the server first.

| Moment | Pound cash | Abu Ahmad | Sales | 1-0002 |
|---|---|---|---|---|
| After both have synced, on every device | 2,000 | 2,500 | 4,500 | تحتاج مراجعة |
| «إبقاء المسجّلة» | 2,000 | 2,500 | 4,500 | مستبعدة |
| or «اعتماد هذه» | 2,000 | 2,000 | 4,000 | posted; 2-0001 is ملغاة |

**E11. Words.** 5,042.25 SYP: «خمسة آلاف واثنتان وأربعون ليرة سورية وخمسة وعشرون قرشًا لا غير». 41.50 USD: «واحد وأربعون دولارًا وخمسون سنتًا لا غير».

## Must stay true

From [verification](../engineering/verification.md#what-must-always-be-true): I1, I2 (without import), I3, I4, I5, I7, I9, I10, I11, I12. New:

- **S0-a** The number on a printed bill never changes, and no two bills of a company share one.
- **S0-b** A bill is reversed at most once, whatever the order of events and devices.
- **S0-c** A saved bill is still there after the power is cut at any moment after the program said it was saved. Cut earlier, either all of it is there or none.
- **S0-d** The server's result for a bill is the same as the device's, to the last digit.
- **S0-e** A rounding proposal is never applied without the user's yes, and never at or above the limit.

Also the six lessons in [stack](../engineering/stack.md#what-the-proof-taught-us).

## Edge cases

| Case | Answer |
|---|---|
| Paid more than the bill, not closed as rounding | Not saved: «المدفوع أكبر من الفاتورة بـ 957.75 ل.س. أدخل المبلغ بعد إعادة الباقي للزبون.» |
| «زبون نقدي» with a remainder | Not saved: «الزبون النقدي لا يُسجَّل عليه دين. اختر زبونًا بالاسم أو أكمل الدفع.» |
| A conversion is needed and there is no rate | Not saved: «لا يوجد سعر صرف. أدخل سعر الدولار أولًا.» with the field for it |
| The latest rate is from an earlier day | Shown next to the rate: «آخر سعر منذ 3 أيام» |
| No line, quantity or price of zero or less, line total of 0.00 | Not saved; the field is marked and says what is missing |
| Rate changed on the bill after lines were entered | Proposed prices are recalculated. A price the seller typed stays, and is marked |
| Same customer name added on two devices | Two cards; both are kept. A warning appears when the name is already on the device. Merging is `PTY-18` |
| WhatsApp number or rate changed on two devices | Both values stay in the history; the later one applies |
| The device's clock is wrong | The server records its own time as well, and warns when they differ by more than 10 minutes. If the device has the wrong day, a correction, a cancellation or a new rate is refused until the clock is set, because the program dates those itself. What was refused for this, or for a date after today, is confirmed again by the user, with a new time |
| Two people use one device | It keeps one number series. What one made and could not send is saved only when that person signs in again, never in the other's name. How this fits one series of final numbers when both work offline needs the owner's decision before part 3 |
| Wrong password again and again | After 10 wrong attempts in 15 minutes, that user cannot sign in from that address until the time given in the message. An unknown device is also refused after 30 wrong attempts from its address or 100 on that name. A device where the user has signed in before has only its own 10 |
| Not used for 30 days, or signed in 180 days ago | The device asks to sign in again, and keeps its number and its series |
| Local data of a browser was erased | The device signs in again and gets a new device number; the old series is not continued. Unsent bills on it are lost, so unsent bills are always visible |
| Signed in to company A, asks for data of company B by any route | Nothing is returned, and the answer does not reveal that it exists |
| Any unexpected error | Arabic, what to do next, and a reference number |

## Done when

- E1 to E11 and the invariants are automatic tests, and E9 and E10 also run through the real screen in two browsers, with the network cut.
- The whole set runs against a server with no internet access, as on a company's own machine.
- Screen and the three print sizes were looked at in Arabic, on desktop and phone width.
- The owner prints a bill on a real 80 mm printer and sends one by WhatsApp from a computer and a phone. No automatic test can cover these.

## Build in four parts

One pull request each, in this order. Every part leaves the program working.

1. **Books**: money, bill rules, entries, reversal, two companies, server and database. Examples E1 to E8 pass without a screen.
2. **Screen and reports, online.** Before it: the visual direction, on this bill screen (D16).
3. **Offline and two devices**: E9 and E10.
4. **Print, PDF, Excel and WhatsApp button.** First prove that a correct Arabic PDF can be made on the device without internet; so far only the server route was tried. If it cannot, return to the owner before continuing.

## Out of scope

Stock, cost and profit; purchases; returns; discounts other than rounding; tax and e-invoicing; vouchers, so a debt cannot be collected yet; revaluation when the rate changes; draft bills (`SAL-18`); permissions and roles; creating a company; encryption of local data; period locks; direct printing without the print window; combined statement in one currency; editing customers and items beyond what is above.

**Automatic WhatsApp sending** (a part of `COM-01`) gets its own spec right after this one: decision D18.

## Assumptions and facts to re-check

| Assumption or fact | Source, date |
|---|---|
| The circulars of 13 and 16 December 2026 restrict domestic sales, prices and invoices to pounds, except import and export, and announce action against violators | Press, checked again 2026-12-29: [Al Jazeera](https://www.aljazeera.net/news/2026/12/18/توجه-حكومي-لحصر-التداول-بالليرة). The legal text was not read |
| Decree 5 of 2024 sets criminal penalties for foreign currency as a means of payment. A lawyer must say what this means for dollar bills and dollar payments before any real company uses them | [Market facts](../research/syria-market-facts.md#currency), 2026-12-28; not confirmed on 2026-12-29 |
| A WhatsApp link carries text only, to a given number | [WhatsApp](https://faq.whatsapp.com/5913398998672934/), 2026-12-29; "text only" is our reading |
| Browsers can share PDF files; Excel files probably not | [web.dev](https://web.dev/articles/web-share), 2026-12-29; test on a real phone |
| The rounding limits, 10 SYP and 0.10 USD, become settings later | Owner, 2026-12-29 |
| Assumed by Claude and approved by the owner with this spec: correction dated on its own day at the first bill's rate; a dollar payment is printed as received; every user can do everything; no draft bills | 2026-12-29 |
