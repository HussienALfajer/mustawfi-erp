# Mustawfi ERP: complete feature list

Written on 2026-12-28. **546 features in 38 modules.** This is the full target scope the owner asked for. It has **no phases and no priorities** on purpose. Nothing here is approved for building until the owner says so.

- Generated, together with the owner's Arabic page `features.html`, by `source/build.py` from `source/features.txt`. Edit the source, then run the script; do not edit the outputs by hand.
- IDs are stable: quote them in specifications, tasks and commits (for example `CUR-01`). Never reuse a removed ID; add new features at the end of a module.
- "Exists in" says where the study found the feature: Al-Ameen fully (254) or partly (37), Wakeed fully (166) or partly (52), `new` (169) = not found in either. `(partial)` = only a part or a weaker form was found. It comes from documentation, permission keys and app texts, not from using each feature, so `new` means "not found", not "proven absent".
- Behaviour and evidence: [../research/README.md](../research/README.md). Syrian law, currency and payments: [../research/syria-market-facts.md](../research/syria-market-facts.md).

## Rules that apply to every module

1. Money, rates and quantities are exact decimals. An entry must balance exactly.
2. Posted documents are reversed, never erased. Issued tax invoices are immutable.
3. Tax rates, brackets, insurance limits and legal texts are dated settings, never constants in code.
4. Domestic documents are in pounds by default. A bill or payment in foreign currency is possible after a warning about the pounds-only circulars (decision D17). Foreign reference prices stay internal.
5. Every screen works in Arabic (right to left), by keyboard, and on slow hardware. Every error says what happened and what to do.
6. Permissions apply everywhere, including exports, API, AI answers and offline copies.
7. Reading, printing and exporting keep working after a subscription ends.
8. AI only drafts. A person approves before anything is saved.
9. Clean room: build from these behaviours. Do not copy code, tables, texts or designs from Al-Ameen or Wakeed.

## Modules

| Code | Module | Features | New |
|---|---|---|---|
| [CUR](#cur) | Currencies and exchange rates (العملات وسعر الصرف) | 20 | 10 |
| [ACC](#acc) | General accounting (المحاسبة العامة) | 23 | 5 |
| [VCH](#vch) | Vouchers and cash (السندات والصندوق) | 16 | 4 |
| [BNK](#bnk) | Banks, cheques and wallets (البنوك والشيكات والمحافظ) | 12 | 4 |
| [FIN](#fin) | Financial statements and budgets (القوائم المالية والموازنات) | 14 | 2 |
| [PTY](#pty) | Customers, suppliers and debts (الزبائن والموردون والديون) | 20 | 6 |
| [INS](#ins) | Instalments (البيع بالتقسيط) | 7 | 4 |
| [ITM](#itm) | Items and pricing (المواد والأسعار) | 25 | 3 |
| [STK](#stk) | Warehouses and stock (المستودعات والجرد) | 25 | 3 |
| [SAL](#sal) | Sales (المبيعات) | 19 | 2 |
| [PUR](#pur) | Purchasing and import (المشتريات والاستيراد) | 18 | 10 |
| [PRM](#prm) | Promotions, loyalty and commissions (العروض والولاء والعمولات) | 11 | 3 |
| [POS](#pos) | Point of sale (نقاط البيع) | 19 | 1 |
| [MFG](#mfg) | Manufacturing (التصنيع والإنتاج) | 16 | 6 |
| [DST](#dst) | Field sales and distribution (التوزيع والمندوبون) | 16 | 1 |
| [EXC](#exc) | Exchange and remittances (الصرافة والحوالات) | 11 | 4 |
| [AST](#ast) | Fixed assets (الأصول الثابتة) | 9 | 1 |
| [SRV](#srv) | Workshops and services (الصيانة والخدمات) | 10 | 4 |
| [PRJ](#prj) | Projects and contracting (المشاريع والمقاولات) | 15 | 6 |
| [HRP](#hrp) | HR and payroll (الموارد البشرية والرواتب) | 22 | 6 |
| [CRM](#crm) | Customer relationships (متابعة الزبائن) | 11 | 0 |
| [ECM](#ecm) | Online store and delivery (المتجر والتوصيل) | 13 | 8 |
| [TAX](#tax) | Syrian tax and e-invoicing (الضرائب والفوترة السورية) | 22 | 12 |
| [SEC](#sec) | Industry editions (حلول حسب النشاط) | 27 | 24 |
| [AUD](#aud) | Error detection (كشف الأخطاء) | 18 | 4 |
| [RPT](#rpt) | Reports and dashboards (التقارير ولوحات المعلومات) | 14 | 1 |
| [PRN](#prn) | Printing and labels (الطباعة واللصاقات) | 8 | 1 |
| [GOV](#gov) | Permissions, approvals and audit log (الصلاحيات والموافقات والسجل) | 13 | 1 |
| [DOC](#doc) | Documents and archive (الأرشفة والوثائق) | 7 | 4 |
| [COM](#com) | Notifications and messaging (الإشعارات والتواصل) | 8 | 0 |
| [AIX](#aix) | Artificial intelligence (الذكاء الاصطناعي) | 11 | 2 |
| [OFF](#off) | Offline work and sync (العمل دون إنترنت) | 9 | 3 |
| [MIG](#mig) | Migration and import (الانتقال والاستيراد) | 9 | 7 |
| [API](#api) | Integrations (الربط والتكامل) | 6 | 2 |
| [PLT](#plt) | Platform, branches and security (المنصة والفروع والأمان) | 14 | 4 |
| [UXP](#uxp) | Usability (سهولة الاستخدام) | 13 | 3 |
| [ACP](#acp) | Accounting-office portal (بوابة مكاتب المحاسبة) | 6 | 6 |
| [SUB](#sub) | Subscription and support (الاشتراك والدعم) | 9 | 2 |

<a id="cur"></a>
## CUR Currencies and exchange rates (العملات وسعر الصرف)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| CUR-01 | Every entry line stores original amount, currency, rate and base amount as exact decimals | مبلغ أصلي محفوظ في كل سطر | Wakeed |
| CUR-02 | One party card holds independent balances per currency, with per-currency and combined statements | زبون واحد بأرصدة بعدة عملات | new |
| CUR-03 | Unlimited currencies, each with its own decimals, sub-unit name and rounding rule | عدد غير محدود من العملات | Al-Ameen, Wakeed |
| CUR-04 | Several rate types per currency pair: official, market, internal, per-party | أنواع متعددة لسعر الصرف | new |
| CUR-05 | Buy and sell rates; the system picks by operation type | سعران للشراء والمبيع | Wakeed |
| CUR-06 | Rate bulletin with effective time, full history and author of each change | نشرة أسعار يومية وساعية | Al-Ameen, Wakeed |
| CUR-07 | Warn before saving when the rate is stale or far from the last one | تنبيه السعر القديم أو الشاذ | new |
| CUR-08 | Fetch rates from a chosen source as a suggestion that needs approval | جلب سعر الصرف من مصدر تختاره | new |
| CUR-09 | Items keep an internal foreign reference price while invoices and labels print in SYP only | مواد مسعّرة بالدولار وفواتير بالليرة | new |
| CUR-10 | Pound-only compliance mode by date: blocks foreign prices, invoices, receipts and payments in domestic trade; configurable exceptions for import and export | وضع الالتزام بالليرة | new |
| CUR-11 | Bulk repricing on rate change with preview, rounding rules, approval and undo | إعادة تسعير جماعية عند تغير الصرف | new |
| CUR-12 | Where the law allows: invoice in one currency, pay in several; residual and exchange difference are computed | فاتورة بعملة ودفع بعملة أخرى | Al-Ameen, Wakeed |
| CUR-13 | Realised and unrealised FX revaluation with proposed entry and automatic reversal | فروقات الصرف المحققة وغير المحققة | Al-Ameen (partial), Wakeed (partial) |
| CUR-14 | Separate gain and loss accounts, with a report explaining each difference | حسابان منفصلان لربح الصرف وخسارته | Al-Ameen |
| CUR-15 | Convert old-pound amounts at 100:1 when importing legacy books or years; never touches quantities or other currencies | تحويل الدفاتر من الليرة القديمة | new |
| CUR-16 | Historical years are restated in new pounds in comparison reports | مقارنة السنوات بعد حذف الصفرين | new |
| CUR-17 | Currency trial balance and currency ledger | ميزان وأستاذ بالعملات | Al-Ameen, Wakeed |
| CUR-18 | Present statements in a second currency next to the base one | القوائم المالية بعملة ثانية | Al-Ameen |
| CUR-19 | Real profit view: capital and profit measured in a reference currency over time | القوة الشرائية ورأس المال بالدولار | new |
| CUR-20 | Cash rounding to the nearest circulating note, difference posted to a named account | التقريب النقدي | Al-Ameen |

<a id="acc"></a>
## ACC General accounting (المحاسبة العامة)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| ACC-01 | Ready Syrian charts of accounts per activity | دليل حسابات سوري جاهز | Al-Ameen, Wakeed (partial) |
| ACC-02 | Unlimited tree with move, merge and recode that preserves history | شجرة حسابات بلا حد للمستويات | Al-Ameen, Wakeed |
| ACC-03 | Collective accounts and distribution accounts with percentages | حسابات تجميعية وتوزيعية | Al-Ameen, Wakeed (partial) |
| ACC-04 | Multi-currency journal entry requiring exact balance | قيد يومية متعدد العملات | Al-Ameen, Wakeed |
| ACC-05 | Recurring and scheduled entries | قيود متكررة ومجدولة | new |
| ACC-06 | Reusable entry templates | قوالب قيود جاهزة | new |
| ACC-07 | Prepaid, accrued and deferred amounts spread over periods automatically | مصاريف وإيرادات مقدمة ومستحقة | Al-Ameen |
| ACC-08 | Posted documents are reversed, never erased | قيد عكسي بدل الحذف | Wakeed (partial) |
| ACC-09 | Continuous years in one database; reports span years | سنوات متصلة في قاعدة واحدة | Wakeed |
| ACC-10 | One-click year close with retained earnings; reopening needs permission | إقفال سنوي بضغطة | Al-Ameen, Wakeed |
| ACC-11 | Period locks by month, module or document type with logged exceptions | قفل الفترات | Al-Ameen, Wakeed |
| ACC-12 | Multi-dimensional cost centres on each line | توزيع المصروف على أكثر من جهة | Al-Ameen, Wakeed |
| ACC-13 | Profit centres with their own results | مراكز ربحية | Al-Ameen |
| ACC-14 | Account reconciliation to a date, with signed confirmation | مطابقة حساب | Al-Ameen, Wakeed |
| ACC-15 | Move account activity to another account with preview and log | نقل حركة حساب إلى آخر | Al-Ameen, Wakeed |
| ACC-16 | Guided opening balances for accounts, parties, stock, cheques, assets | أرصدة افتتاحية بمعالج | Al-Ameen, Wakeed |
| ACC-17 | Journal and ledger with drill-down to the source document; editing only before posting | دفتر اليومية والأستاذ | Al-Ameen, Wakeed |
| ACC-18 | Default accounts by user, branch, document type and item group | حسابات افتراضية مرنة | Al-Ameen, Wakeed |
| ACC-19 | Multi-company consolidation with intercompany elimination | تجميع عدة شركات | new |
| ACC-20 | Partner capital, shares, drawings and profit distribution | حسابات الشركاء | Al-Ameen (partial) |
| ACC-21 | Optional zakat estimate from balances using a chosen method | حساب الزكاة | new |
| ACC-22 | Bad-debt write-off with approval and doubtful-debt provision from ageing | ديون معدومة ومخصص الديون المشكوك فيها | Al-Ameen (partial) |
| ACC-23 | Partner profit share and separate loss share, each with a start date, for the company or per department | نسب الشركاء بتاريخ وقسم | new |

<a id="vch"></a>
## VCH Vouchers and cash (السندات والصندوق)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| VCH-01 | Receipt and payment vouchers with several lines, currencies and methods | سند قبض ودفع | Al-Ameen, Wakeed |
| VCH-02 | Configurable voucher types: fields, locked accounts, print layout | سند يومية وسند قيد | Al-Ameen, Wakeed |
| VCH-03 | Discounts given and taken inside the voucher | حسم ممنوح ومكتسب داخل السند | Wakeed |
| VCH-04 | Allocate receipts to invoices automatically or by hand | توزيع القبض على الفواتير | Al-Ameen, Wakeed |
| VCH-05 | Several cash boxes per branch and user with live balance per currency | عدة صناديق لكل فرع ومستخدم | Al-Ameen, Wakeed |
| VCH-06 | Cash count by banknote denomination, posting shortage or overage | جرد الصندوق بالفئات | Al-Ameen (partial), Wakeed (partial) |
| VCH-07 | Transfer between boxes confirmed by the receiver | مناقلة بين الصناديق | new |
| VCH-08 | Petty cash and employee advances settled with expense receipts | سلف وعهد نقدية | new |
| VCH-09 | Fast expense capture on the phone with photo | مصاريف سريعة من الهاتف | Wakeed (partial) |
| VCH-10 | Payment requests with approval before payment | طلبات صرف بموافقة | Al-Ameen (partial) |
| VCH-11 | On-screen signature on vouchers, copy sent to the party | سند بتوقيع إلكتروني | Al-Ameen |
| VCH-12 | Numbering per branch, type and year | أرقام مستندات مضبوطة | Al-Ameen, Wakeed |
| VCH-13 | Daily cash report with opening, closing and count match | كشف حركة الصندوق اليومي | Al-Ameen, Wakeed |
| VCH-14 | Cash forecast from due invoices, cheques, orders and payroll | توقع السيولة | Al-Ameen |
| VCH-15 | One named keeper per cash box, answerable for shortages, with a signed handover record on change | مسؤول لكل صندوق | new |
| VCH-16 | Maximum balance per cash box and currency, with an alert to move the surplus to the main box or bank | حد أعلى لكل صندوق وعملة | new |

<a id="bnk"></a>
## BNK Banks, cheques and wallets (البنوك والشيكات والمحافظ)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| BNK-01 | Full cheque lifecycle: receive, deposit, collect, endorse, bounce, return | شيكات واردة وصادرة | Al-Ameen, Wakeed |
| BNK-02 | Promissory notes and trust receipts with due dates | كمبيالات وسندات أمانة | Al-Ameen |
| BNK-03 | Cheque portfolio calendar with reminders | محفظة شيكات بالاستحقاق | Al-Ameen, Wakeed |
| BNK-04 | Print cheques on bank stationery | طباعة الشيك | Al-Ameen |
| BNK-05 | Cheque images attached to the record | صورة الشيك | Al-Ameen, Wakeed |
| BNK-06 | Bank accounts per currency with fees and charges | حسابات بنكية متعددة | Al-Ameen, Wakeed |
| BNK-07 | Bank statement import and automatic matching | مطابقة كشف البنك | new |
| BNK-08 | Wallets such as Sham Cash and Syriatel Cash as payment methods with transaction number | مدفوعات المحافظ | new |
| BNK-09 | Match wallet statement with sales; flag missing or duplicated transaction numbers | مطابقة مدفوعات المحافظ | new |
| BNK-10 | Card terminals with commission and settlement tracking | بطاقات مصرفية وأجهزة دفع | Al-Ameen |
| BNK-11 | Payment QR on the invoice where the provider supports it | رمز دفع على الفاتورة | new |
| BNK-12 | Letters of credit and guarantees with expense allocation | اعتمادات وكفالات بنكية | Al-Ameen (partial) |

<a id="fin"></a>
## FIN Financial statements and budgets (القوائم المالية والموازنات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| FIN-01 | Trial balance by totals, balances, level, month, year and classification | ميزان المراجعة | Al-Ameen, Wakeed |
| FIN-02 | Income statement by month, branch, cost centre with comparison | قائمة الدخل | Al-Ameen, Wakeed |
| FIN-03 | Balance sheet with variance and drill-down | المركز المالي | Al-Ameen, Wakeed |
| FIN-04 | Cash flow, direct and indirect | التدفقات النقدية | Al-Ameen, Wakeed |
| FIN-05 | Statement of changes in equity | التغير في حقوق الملكية | Al-Ameen, Wakeed |
| FIN-06 | Trading and operating accounts in the local layout | المتاجرة والتشغيل | Al-Ameen |
| FIN-07 | Statement designer with custom lines, groups and notes | إيضاحات ومصمم للقوائم | Al-Ameen |
| FIN-08 | Budgets by account, centre and month with overrun alerts | موازنات تقديرية | Al-Ameen, Wakeed |
| FIN-09 | Ratios with a plain explanation of each | النسب المالية | Al-Ameen, Wakeed |
| FIN-10 | Break-even and margin analysis | تحليل التعادل والربحية | new |
| FIN-11 | Auditor pack: statements, ledgers and attachments in one export | ملف جاهز للمدقق | new |
| FIN-12 | Budget reservations deducted by vouchers, with overrun block | حجز من الموازنة | Wakeed |
| FIN-13 | Cash movement by contra account | حركة النقد حسب الحساب المقابل | Al-Ameen |
| FIN-14 | Show how reclassifying an account changes the statements | أثر تغيير التصنيف | Al-Ameen |

<a id="pty"></a>
## PTY Customers, suppliers and debts (الزبائن والموردون والديون)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PTY-01 | One card can be both customer and supplier, with several contacts and addresses | بطاقة موحدة | Al-Ameen |
| PTY-02 | Detailed and simple statements, with invoice items, across years and currencies | كشف حساب مفصل ومبسط | Al-Ameen, Wakeed |
| PTY-03 | Share statements by secure link or PDF, no login needed | مشاركة الكشف برابط أو PDF | Al-Ameen (partial) |
| PTY-04 | Aged receivables and payables with custom buckets | أعمار الذمم | Al-Ameen |
| PTY-05 | Credit limit by amount and days: warn, block or request approval | حد ائتمان ذكي | Al-Ameen, Wakeed (partial) |
| PTY-06 | Block party from credit sales while still allowing receipts | حجب الزبون المتعثر | Al-Ameen |
| PTY-07 | Simple debt notebook for small shops that posts correctly behind the scenes | دفتر ديون للمحل الصغير | new |
| PTY-08 | Scheduled payment reminders with current balance | تذكير بالدفع | Al-Ameen |
| PTY-09 | Promise-to-pay tracking and follow-up list | وعود الدفع | new |
| PTY-10 | Daily collection list with route for collectors | قائمة التحصيل اليومية | new |
| PTY-11 | Customer score from payment behaviour, margin and volume | تقييم الزبون | new |
| PTY-12 | Offset balances between parties, including third-party settlement | مقاصة بين الذمم | new |
| PTY-13 | Special prices and discounts per party or group | أسعار وحسومات خاصة | Al-Ameen, Wakeed |
| PTY-14 | Groups, regions, routes and assigned representative | تصنيف ومناطق | Al-Ameen, Wakeed (partial) |
| PTY-15 | New, active and lapsed customers | زبائن جدد ومتوقفون | Al-Ameen |
| PTY-16 | Special occasions reminders | مناسبات خاصة | Al-Ameen |
| PTY-17 | Portal for customers and suppliers: invoices, balance, orders, proof of payment | بوابة الزبون والمورد | Wakeed (partial) |
| PTY-18 | Detect and merge duplicate parties | كشف البطاقات المكررة | Wakeed (partial) |
| PTY-19 | Collection rate and average days per customer and rep | نسبة التحصيل وأيامه | Al-Ameen |
| PTY-20 | One credit limit measured across all of a party's currency balances at a chosen rate, without merging the balances | سقف دين واحد لكل العملات | new |

<a id="ins"></a>
## INS Instalments (البيع بالتقسيط)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| INS-01 | Instalment contract with down payment, schedule and mark-up | عقد تقسيط | Al-Ameen (partial), Wakeed |
| INS-02 | Reschedule, merge or settle early with discount | جدول أقساط مرن | new |
| INS-03 | Instalment linked to a reference currency as agreed in the contract, collected in SYP | قسط بعملة مرجعية | new |
| INS-04 | Guarantors and documents | كفلاء ووثائق | new |
| INS-05 | Overdue list and reminders | متابعة المتأخرين | Wakeed |
| INS-06 | Print contracts and instalment receipts | طباعة العقد وإيصالات الأقساط | Wakeed |
| INS-07 | Instalment profit recognised over the contract | أرباح التقسيط | new |

<a id="itm"></a>
## ITM Items and pricing (المواد والأسعار)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| ITM-01 | Item and group tree with automatic codes and instant search | شجرة مجموعات ومواد | Al-Ameen, Wakeed |
| ITM-02 | Unlimited units with fixed or variable conversion | وحدات غير محدودة | Wakeed |
| ITM-03 | Several barcodes per unit, with generation | باركود متعدد | Al-Ameen, Wakeed |
| ITM-04 | Scale barcodes with embedded weight or price | باركود الميزان | Al-Ameen, Wakeed |
| ITM-05 | Variants matrix for size, colour and other attributes | مقاسات وألوان | Al-Ameen |
| ITM-06 | Serial and IMEI tracking from purchase to warranty | أرقام تسلسلية وIMEI | Al-Ameen |
| ITM-07 | Batches and expiry with first-expired-first-out | دفعات وتواريخ صلاحية | Al-Ameen, Wakeed |
| ITM-08 | Substitutes and compatible items | مواد بديلة ومتوافقة | Al-Ameen |
| ITM-09 | Kits and bundles that consume components | مواد مجمعة وعروض مركبة | Al-Ameen |
| ITM-10 | Services and non-stock items | خدمات ومواد غير مخزنية | Al-Ameen |
| ITM-11 | Unlimited price levels per unit | مستويات أسعار غير محدودة | Al-Ameen, Wakeed |
| ITM-12 | Dated price lists per customer class, branch or season | قوائم أسعار بتواريخ | Al-Ameen, Wakeed |
| ITM-13 | Price from cost plus margin, updated when cost or rate changes | تسعير بنسبة ربح | Al-Ameen |
| ITM-14 | Minimum price and margin guard with approval | حد أدنى للسعر والربح | Al-Ameen, Wakeed (partial) |
| ITM-15 | Spreadsheet-like bulk edit with preview and undo | تعديل جماعي للمواد والأسعار | Al-Ameen |
| ITM-16 | Price and cost history with chart | سجل تغير الأسعار والكلفة | Al-Ameen, Wakeed |
| ITM-17 | Images, descriptions and custom attributes | صور ووصف ومواصفات | Al-Ameen, Wakeed |
| ITM-18 | Shareable picture catalogue and price list | كتالوج وعروض أسعار بصور | new |
| ITM-19 | Shared library of common local products with barcodes | مكتبة مواد جاهزة | new |
| ITM-20 | Serial reports: missing, negative, count and profit per serial | تقارير الأرقام التسلسلية | Al-Ameen |
| ITM-21 | Block selling expired stock unless specially permitted | منع بيع المنتهي | Al-Ameen, Wakeed |
| ITM-22 | Brand tree independent of item groups: brand, series, model | ماركات وموديلات متفرعة | new |
| ITM-23 | Attributes defined once on a group and inherited by its subgroups and items | خصائص تنتقل من القسم إلى فروعه | Al-Ameen (partial) |
| ITM-24 | Bulk image upload matched to items by barcode in the file name | رفع صور جماعي بالباركود | Al-Ameen (partial), Wakeed (partial) |
| ITM-25 | Quantity price tiers per item, group or customer class | سعر ينخفض حسب الكمية | Al-Ameen |

<a id="stk"></a>
## STK Warehouses and stock (المستودعات والجرد)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| STK-01 | Warehouses with zones, shelves and bins | مستودعات متعددة المستويات | Al-Ameen (partial), Wakeed (partial) |
| STK-02 | Moving average that recalculates later costs and entries after back-dated documents | كلفة وسطية تصحح نفسها | Al-Ameen (partial) |
| STK-03 | Costing methods: average, FIFO, batch or serial actual cost | طرق كلفة متعددة | Al-Ameen |
| STK-04 | Parallel cost in a reference currency for real margins | كلفة بعملة مرجعية | new |
| STK-05 | Transfers with request, shipment, in-transit stock and receipt | مناقلات مع طلب واستلام | Al-Ameen, Wakeed |
| STK-06 | Mobile stock count with barcode, several counters, no sales stop | جرد من الهاتف | Al-Ameen (partial) |
| STK-07 | Cycle counting plan | جرد جزئي دوري | new |
| STK-08 | Stock adjustments with reason codes | تسويات بأسبابها | Al-Ameen, Wakeed (partial) |
| STK-09 | Quantity reservation for orders, instalment contracts and production | حجز الكميات | Al-Ameen, Wakeed |
| STK-10 | Min, max and reorder point computed from sales speed | حدود طلب ذكية | Al-Ameen, Wakeed (partial) |
| STK-11 | Negative stock policy per warehouse and user, with a correction list | منع السالب أو السماح به | Al-Ameen, Wakeed |
| STK-12 | Consignment stock, inbound and outbound | بضاعة الأمانة | Al-Ameen |
| STK-13 | Slow-moving and near-expiry items with suggested action | مواد راكدة وقريبة الانتهاء | Al-Ameen, Wakeed |
| STK-14 | Packages, containers and packing lists | أوزان وطرود وقوائم تعبئة | Al-Ameen |
| STK-15 | Pick, pack and ship lists ordered by shelf | تحضير الطلبات | Al-Ameen |
| STK-16 | Stock quantity and value as of any past date | جرد حتى تاريخ | Al-Ameen, Wakeed |
| STK-17 | Cost explanation: every document that changed an item's cost | تغيرات الكلفة مفسرة | new |
| STK-18 | Movement by customer, warehouse, price, unit and batch | تقارير حركة المادة | Al-Ameen, Wakeed |
| STK-19 | Move all activity from one item or warehouse to another, with preview and log | نقل حركة مادة أو مستودع | Al-Ameen, Wakeed |
| STK-20 | Generate a replenishment transfer from what a sales warehouse sold | تعويض مبيعات المستودع | Al-Ameen |
| STK-21 | Pool branch and sales requests and choose the supplying warehouse | تجميع طلبات الفروع | Wakeed |
| STK-22 | Bulk repricing of past bills that are neither locked nor sent to the tax authority; preview, approval, entries regenerated | إعادة تسعير فواتير سابقة | Al-Ameen |
| STK-23 | Fixed monthly weighted average cost stored per item | كلفة شهرية ثابتة | Al-Ameen |
| STK-24 | Stock ageing by days in warehouse | أعمار البضاعة | Al-Ameen |
| STK-25 | Disassemble or repack an item into others with cost split | تفكيك وإعادة تعبئة | Al-Ameen |

<a id="sal"></a>
## SAL Sales (المبيعات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| SAL-01 | Quotations with images, terms and expiry, convertible to order or invoice | عرض سعر | Al-Ameen |
| SAL-02 | Sales orders with stages, partial delivery and back-orders | طلبية بيع بمراحل | Al-Ameen, Wakeed |
| SAL-03 | Keyboard-first invoice entry | فاتورة بلوحة المفاتيح | Al-Ameen |
| SAL-04 | Live balance, last price, stock and cost while typing, subject to permission | معلومات لحظية عند الإدخال | Al-Ameen, Wakeed |
| SAL-05 | Configurable document types through a guided setup | أنماط فواتير قابلة للضبط | Al-Ameen, Wakeed |
| SAL-06 | Line and document discounts and charges, limited per user | حسم وإضافة على السطر والفاتورة | Al-Ameen, Wakeed |
| SAL-07 | Free quantities with visible cost | هدايا وكميات مجانية | Al-Ameen |
| SAL-08 | Returns linked to the original invoice, price and cost | مرتجع مرتبط بفاتورته | Al-Ameen, Wakeed |
| SAL-09 | Credit and debit notes, single or bulk | إشعار دائن ومدين | Al-Ameen |
| SAL-10 | Split payment across cash, cheque, wallet and credit | دفعات متعددة على الفاتورة | Al-Ameen, Wakeed |
| SAL-11 | Payment terms with early-payment discount | شروط دفع | Al-Ameen |
| SAL-12 | Recurring invoices and subscriptions | فواتير متكررة | new |
| SAL-13 | Merge, copy and split documents with links kept | دمج ونسخ وتجزئة المستندات | Al-Ameen |
| SAL-14 | Delivery notes separate from invoices, with receiver signature | إشعار تسليم | Al-Ameen (partial) |
| SAL-15 | Visual document chain from quote to payment | سلسلة المستندات | Al-Ameen, Wakeed (partial) |
| SAL-16 | Invoice margin before and after saving, permission-based | أرباح الفاتورة | Al-Ameen, Wakeed |
| SAL-17 | Lost-sale reasons and unmet demand | أسباب خسارة البيع | Al-Ameen, Wakeed (partial) |
| SAL-18 | Drafts and autosave every few seconds; after a power cut the bill returns as of the last autosave | مسودات وحفظ تلقائي | Wakeed (partial) |
| SAL-19 | Pre-sale against incoming shipments | بيع بضاعة لم تصل | new |

<a id="pur"></a>
## PUR Purchasing and import (المشتريات والاستيراد)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PUR-01 | Internal purchase requisition with approval | طلب شراء داخلي بموافقة | Al-Ameen, Wakeed (partial) |
| PUR-02 | Request for quotation and supplier comparison | طلب عروض ومقارنة الموردين | Al-Ameen (partial) |
| PUR-03 | Purchase orders with partial receipt and delay tracking | أمر شراء بمراحل | Al-Ameen, Wakeed |
| PUR-04 | Goods receipt before the supplier invoice | استلام قبل الفاتورة | new |
| PUR-05 | Three-way matching of order, receipt and invoice | مطابقة الأمر والاستلام والفاتورة | new |
| PUR-06 | Import file: shipment, container, customs declaration, documents, dates | ملف الاستيراد | new |
| PUR-07 | Landed cost allocation by value, weight, volume or quantity | توزيع كلفة الاستيراد | Al-Ameen |
| PUR-08 | Configurable customs tariff per item with effective dates | رسوم جمركية قابلة للضبط | new |
| PUR-09 | Late charges correct cost of remaining and already sold stock | مصاريف لاحقة على الشحنة | new |
| PUR-10 | Purchase returns linked to invoice and batch | مرتجع مشتريات | Al-Ameen, Wakeed |
| PUR-11 | Purchase suggestions from stock, sales speed and lead time | اقتراح الشراء | Al-Ameen |
| PUR-12 | Supplier rating and sample testing | تقييم الموردين والعينات | Al-Ameen |
| PUR-13 | Alert when purchase price rises versus history and other suppliers | تنبيه ارتفاع سعر المورد | Al-Ameen |
| PUR-14 | Purchases from unregistered sellers with a simple record | مشتريات من موردين بلا فاتورة | new |
| PUR-15 | Exclusive agency contract: term, territory, targets, renewal alert | عقد الوكالة الحصرية | new |
| PUR-16 | Report for the represented company: sales, stock and expected orders, without exposing margins | تقرير للشركة الأم | new |
| PUR-17 | Profit per import shipment: full cost, sold part, remaining part | ربح كل شحنة | new |
| PUR-18 | Supplier claim for short or damaged goods: receipt difference, photos, follow-up until compensated | مطالبة المورد بالنقص والتالف | new |

<a id="prm"></a>
## PRM Promotions, loyalty and commissions (العروض والولاء والعمولات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PRM-01 | Promotions: discount, buy-X-get-Y, basket, time window | عروض بأنواعها | Al-Ameen |
| PRM-02 | Simulate promotion margin before launch | محاكاة ربح العرض | new |
| PRM-03 | Coupons and gift cards with single-use codes | قسائم وبطاقات هدايا | Al-Ameen (partial) |
| PRM-04 | Loyalty points earned and spent in all branches | نقاط ولاء | Al-Ameen |
| PRM-05 | Discount cards with types and validity | بطاقات حسم | Al-Ameen |
| PRM-06 | Conditional supplier rebates tracked against targets | حسومات الموردين المشروطة | Al-Ameen |
| PRM-07 | Commissions on sales, margin or collection with tiers | عمولات البائعين والمندوبين | Al-Ameen |
| PRM-08 | Sales targets per seller, field rep, branch and item, daily and monthly | أهداف المبيعات | Al-Ameen |
| PRM-09 | Cross-sell and up-sell suggestions while selling | اقتراح مادة مكملة | Al-Ameen |
| PRM-10 | Broker commission recorded on the bill and settled by voucher | عمولة السمسار | new |
| PRM-11 | Authorised dealers with territory, prices, targets and approval period | موزعون معتمدون | new |

<a id="pos"></a>
## POS Point of sale (نقاط البيع)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| POS-01 | Full offline selling with later synchronisation | بيع دون إنترنت | Al-Ameen |
| POS-02 | Touch and keyboard interface on PC, tablet and phone | واجهة لمس ولوحة مفاتيح | Al-Ameen, Wakeed |
| POS-03 | Drag-and-drop item buttons with images | مجموعات وأزرار بصور | Al-Ameen |
| POS-04 | Shifts with opening float, count, variance and supervisor approval | ورديات | Al-Ameen, Wakeed |
| POS-05 | Hold and recall sales | تعليق الفاتورة واسترجاعها | Al-Ameen |
| POS-06 | Mixed tender and currency where rules allow, change in SYP | دفع بعدة طرق وعملات | Al-Ameen |
| POS-07 | Returns and exchanges with receipt or store credit | إرجاع واستبدال | Al-Ameen, Wakeed (partial) |
| POS-08 | Customer display with items, total and payment QR | شاشة الزبون | Al-Ameen |
| POS-09 | Price checker device or customer phone page | قارئ أسعار | Al-Ameen, Wakeed |
| POS-10 | Receipt by thermal printer, WhatsApp or QR | إيصال ورقي أو رقمي | new |
| POS-11 | Scales, cash drawers and printers with automatic setup | موازين وأدراج وطابعات | Al-Ameen |
| POS-12 | Credit sale to a customer account with limit | بيع آجل على دفتر الزبون | Al-Ameen |
| POS-13 | Collect debts and record expenses from the till | قبض دين أو تسجيل مصروف من الكاشير | Al-Ameen, Wakeed |
| POS-14 | Cashier control: voids, discounts and drawer openings | رقابة الكاشير | Al-Ameen |
| POS-15 | Supervisor approval by PIN or remotely | صلاحيات المشرف برمز | Al-Ameen |
| POS-16 | Central management of tills, prices and offers | إدارة مركزية لنقاط البيع | Al-Ameen, Wakeed |
| POS-17 | Customer blacklist for credit and returns | لائحة منع زبائن | Al-Ameen |
| POS-18 | Goods reserved against a deposit, with balance, expiry and cancellation | حجز بضاعة بعربون | Al-Ameen |
| POS-19 | Stock and balances including shifts not yet closed | أرصدة تشمل الورديات المفتوحة | Al-Ameen |

<a id="mfg"></a>
## MFG Manufacturing (التصنيع والإنتاج)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| MFG-01 | Multi-level bill of materials with labour, overhead and waste | نموذج تصنيع بمستويات | Al-Ameen, Wakeed |
| MFG-02 | Raw-material substitutes with cost impact | بدائل المواد الخام | Al-Ameen |
| MFG-03 | Production orders with stages, work centres and workers | أمر إنتاج بمراحل | Al-Ameen |
| MFG-04 | Production plan from orders and stock | خطة إنتاج | Al-Ameen |
| MFG-05 | Material requirements planning | احتياج المواد | Al-Ameen |
| MFG-06 | Producible quantity from current stock | فحص إمكانية التصنيع | Al-Ameen |
| MFG-07 | Actual versus standard cost with variances | كلفة فعلية ومعيارية | Al-Ameen, Wakeed |
| MFG-08 | Co-products and by-products with cost split | إنتاج مشترك وثانوي | Al-Ameen |
| MFG-09 | Subcontracting with materials sent out | تصنيع لدى الغير | new |
| MFG-10 | Make-on-sale that consumes components | تصنيع عند البيع | Al-Ameen (partial), Wakeed (partial) |
| MFG-11 | Quality checks: accept, reject, rework | مراقبة الجودة | new |
| MFG-12 | Batch traceability in both directions | تتبع الدفعات | new |
| MFG-13 | Piece-rate wages feeding payroll | أجور بالقطعة | new |
| MFG-14 | Machine maintenance schedule and downtime cost | صيانة الآلات | new |
| MFG-15 | Energy and generator fuel cost allocated to production | طاقة ومحروقات | new |
| MFG-16 | Move materials between production orders with their cost | نقل مواد بين أوامر الإنتاج | Al-Ameen |

<a id="dst"></a>
## DST Field sales and distribution (التوزيع والمندوبون)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| DST-01 | Offline rep app: sell, collect, return, print | تطبيق المندوب دون إنترنت | Al-Ameen (partial) |
| DST-02 | Van stock: load, count, unload, variance | مستودع السيارة | Al-Ameen |
| DST-03 | Routes and visits with no-sale reasons | خطوط السير والزيارات | Al-Ameen |
| DST-04 | Location tracking during working hours with employee consent | تتبع الموقع | Al-Ameen |
| DST-05 | Pre-sales and van-sales modes | طلبات مسبقة أو بيع مباشر | Al-Ameen |
| DST-06 | Daily rep settlement of cash, goods and invoices | تسوية المندوب اليومية | Al-Ameen |
| DST-07 | Surveys, shelf share and competitor photos | استبيانات وصور الرف | Al-Ameen (partial) |
| DST-08 | Customer map with coverage gaps | خريطة الزبائن | Al-Ameen |
| DST-09 | Cash limit per rep with alert | حد نقد مع المندوب | Al-Ameen (partial) |
| DST-10 | Rep performance: strike rate, collection, margin | أداء المندوبين | Al-Ameen |
| DST-11 | Suggested replenishment per van or distribution centre | إمداد السيارات والمراكز | Al-Ameen |
| DST-12 | Stock counted at the customer's shop before ordering | جرد رف الزبون | Al-Ameen |
| DST-13 | Visits logged far from the customer, and hours in the field | زيارات بعيدة وساعات الميدان | Al-Ameen |
| DST-14 | Van loading templates per route, adjusted by the storekeeper and signed by the rep | قوالب تحميل السيارات | new |
| DST-15 | Van load ceiling by value and capacity, exceeded only with approval | سقف لحمولة السيارة | Al-Ameen (partial) |
| DST-16 | Smaller credit ceiling enforced by the rep app while it cannot see the current balance | سقف دين دون اتصال | Al-Ameen (partial) |

<a id="exc"></a>
## EXC Exchange and remittances (الصرافة والحوالات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| EXC-01 | Currency trading with profit per deal and currency | شراء وبيع العملات | Wakeed |
| EXC-02 | Live currency position and average cost | مركز العملات اللحظي | Wakeed |
| EXC-03 | Outgoing and incoming remittances with code and delivery status | حوالة صادرة وواردة | Wakeed |
| EXC-04 | Offices and agents with mutual balances and commissions | شبكة مكاتب ووكلاء | Wakeed |
| EXC-05 | Reconciliation between offices | مطابقة بين المكاتب | Wakeed |
| EXC-06 | Beneficiary identity, photo and signature | وثائق المستفيد | new |
| EXC-07 | Compliance limits, repetition alerts and watch lists | حدود وتنبيهات امتثال | new |
| EXC-08 | Undelivered remittances, expiry and cancellation | حوالات غير مسلّمة | Wakeed |
| EXC-09 | Daily close per currency, counted versus book | إقفال يومي بكل عملة | new |
| EXC-10 | Rate board display controlled by the manager | نشرة أسعار وشاشة عرض | new |
| EXC-11 | Remittance fee calculator with slices by amount and destination | حاسبة أجور الحوالات | Wakeed |

<a id="ast"></a>
## AST Fixed assets (الأصول الثابتة)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| AST-01 | Asset register with groups, photos, location and barcode | سجل الأصول | Al-Ameen |
| AST-02 | Automatic depreciation with several methods | اهتلاك آلي | Al-Ameen |
| AST-03 | Additions, improvements and revaluation | إضافات وتحسينات وإعادة تقييم | Al-Ameen |
| AST-04 | Employee custody with handover | عهد الموظفين | Al-Ameen |
| AST-05 | Disposal with gain or loss | بيع واستبعاد | Al-Ameen |
| AST-06 | Transfer between branches and centres | نقل بين الفروع والمراكز | Al-Ameen |
| AST-07 | Rental of vehicles, equipment and other assets: contracts, meters, deposits, dues | تأجير السيارات والمعدات | Al-Ameen |
| AST-08 | Maintenance and running cost per vehicle, machine or generator | صيانة وكلفة تشغيل | Al-Ameen |
| AST-09 | Mobile asset audit | جرد الأصول من الهاتف | new |

<a id="srv"></a>
## SRV Workshops and services (الصيانة والخدمات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| SRV-01 | Repair intake with fault, accessories, photos and estimate | استلام جهاز للصيانة | Al-Ameen |
| SRV-02 | Repair stages with customer messages | مراحل ورسالة للزبون | Al-Ameen (partial) |
| SRV-03 | Parts and labour, with technician share | قطع وأجور | Al-Ameen (partial) |
| SRV-04 | Warranties on sales and repairs by serial number | كفالات | Al-Ameen |
| SRV-05 | Maintenance contracts with scheduled visits and invoices | عقود صيانة دورية | new |
| SRV-06 | Technician app with tasks, parts and signature | تطبيق الفني | new |
| SRV-07 | Customer vehicles with mileage and history | سيارات الزبائن | new |
| SRV-08 | Most common faults and cancellation reasons | أكثر الأعطال وأسباب الإلغاء | Al-Ameen |
| SRV-09 | Service order without a device: installation, inspection, visit | طلب خدمة دون جهاز | Al-Ameen |
| SRV-10 | Supplier warranty: send the faulty item back and track the replacement or credit | كفالة على المورد | new |

<a id="prj"></a>
## PRJ Projects and contracting (المشاريع والمقاولات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PRJ-01 | Projects with budget, phases and progress | مشروع بميزانية ومراحل | Wakeed |
| PRJ-02 | Bill of quantities with prices and completion | جدول كميات | new |
| PRJ-03 | Progress billing with retention and advances | مستخلصات | new |
| PRJ-04 | Subcontractor contracts, claims and deductions | مقاولو الباطن | new |
| PRJ-05 | Actual project cost: materials, labour, equipment, expenses | كلفة المشروع الفعلية | Wakeed |
| PRJ-06 | Site stock and consumption | مستودع الموقع | new |
| PRJ-07 | Change orders with approval | أوامر تغيير | new |
| PRJ-08 | Site diary with labour, equipment and photos | يوميات الورشة | new |
| PRJ-09 | Tasks, calendar and Gantt schedule | مهام وتقويم وجدول زمني | Wakeed |
| PRJ-10 | Time logs billed or costed | تسجيل الوقت | Wakeed |
| PRJ-11 | Company goals and measurable results | أهداف وخطط للشركة | Wakeed |
| PRJ-12 | Risks and issues with owner and date | مخاطر ومشكلات | Wakeed |
| PRJ-13 | Resource workload and plan-versus-actual baselines | ضغط العمل ومقارنة التنفيذ بالخطة | Wakeed |
| PRJ-14 | Client access to permitted project progress and documents | دخول الزبون إلى مشروعه | Wakeed |
| PRJ-15 | Product releases and quality tickets for software firms | إصدارات وتذاكر جودة | Wakeed |

<a id="hrp"></a>
## HRP HR and payroll (الموارد البشرية والرواتب)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| HRP-01 | Employee file with contract, documents and expiry alerts | ملف الموظف | Wakeed |
| HRP-02 | Organisation chart with reporting lines | هيكل تنظيمي وأقسام | Wakeed |
| HRP-03 | Fixed, rotating and flexible shifts | دوام ومناوبات | Wakeed |
| HRP-04 | Attendance by fingerprint device, phone location or QR | بصمة وهاتف ورمز | Wakeed |
| HRP-05 | Leave balances, requests, approvals and public holidays | إجازات وأذونات | Wakeed |
| HRP-06 | Salary structure with allowances, deductions, overtime and lateness | راتب بعناصر مرنة | Wakeed |
| HRP-07 | Salary set in a reference currency and paid in SYP at a defined rate | راتب بعملة مرجعية ودفع بالليرة | new |
| HRP-08 | Syrian salary tax with exemption and brackets as dated settings | ضريبة الرواتب السورية | new |
| HRP-09 | Social insurance shares, floor and ceiling as dated settings, with forms | التأمينات الاجتماعية | new |
| HRP-10 | Advances and loans recovered from salary | سلف وقروض الموظفين | Wakeed (partial) |
| HRP-11 | Payslip by private link or print | كشف راتب للموظف | Wakeed |
| HRP-12 | Pay by cash, bank or wallet with bulk file | صرف الرواتب | Wakeed (partial) |
| HRP-13 | Automatic payroll entry split by branch and centre | قيد الرواتب الآلي | Wakeed (partial) |
| HRP-14 | End-of-service accrual and settlement | تعويض نهاية الخدمة | new |
| HRP-15 | Performance reviews and indicators | تقييم الأداء | Wakeed |
| HRP-16 | Employee self-service on the phone | بوابة الموظف | Wakeed |
| HRP-17 | Recruitment pipeline | توظيف | new |
| HRP-18 | Daily and weekly workers with simple payment | عمال مياومون | new |
| HRP-19 | Benefit packages with budget: medical insurance, allowances, tickets | حزم مزايا | Wakeed |
| HRP-20 | Attendance correction and shift-swap requests | تصحيح دوام وتبديل ورديات | Wakeed |
| HRP-21 | Payroll grievances with follow-up | اعتراض على الراتب | Wakeed |
| HRP-22 | Coaching notes between manager and employee | ملاحظات المدير لتطوير الموظف | Wakeed |

<a id="crm"></a>
## CRM Customer relationships (متابعة الزبائن)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| CRM-01 | Leads and pipeline from first contact to sale | زبائن محتملون ومراحل | Wakeed (partial) |
| CRM-02 | Appointments and reminders | مواعيد وتذكيرات | Wakeed (partial) |
| CRM-03 | One timeline of calls, messages and invoices | سجل تواصل واحد | Wakeed (partial) |
| CRM-04 | Shared inbox for WhatsApp, Facebook and Instagram where platforms allow | صندوق رسائل موحد | Wakeed (partial) |
| CRM-05 | Campaigns to segments, with opt-in and sales attribution | حملات | Wakeed (partial) |
| CRM-06 | Complaints and tickets with deadline and owner | شكاوى وتذاكر | Wakeed (partial) |
| CRM-07 | Satisfaction survey after sale or repair | استبيان رضا | Al-Ameen (partial), Wakeed (partial) |
| CRM-08 | Follow-up templates and sequences | قوالب متابعة | Wakeed (partial) |
| CRM-09 | Knowledge base for customer service | قاعدة معرفة | Wakeed (partial) |
| CRM-10 | Ad conversion reporting to platforms such as Meta, with consent | قياس الإعلانات | Wakeed (partial) |
| CRM-11 | Customer card on incoming call: name, balance, last order, and a missed-call list | بطاقة الزبون عند اتصاله | Al-Ameen (partial) |

<a id="ecm"></a>
## ECM Online store and delivery (المتجر والتوصيل)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| ECM-01 | Store built from your items, prices and branding | متجر جاهز من موادك | Wakeed |
| ECM-02 | WhatsApp cart that arrives as an order | طلب عبر واتساب | new |
| ECM-03 | Live stock and price | كمية وسعر لحظيان | Al-Ameen, Wakeed |
| ECM-04 | Cash on delivery or wallet, optional deposit | دفع عند الاستلام أو بالمحفظة | new |
| ECM-05 | Delivery zones and fees | مناطق وأجور توصيل | Al-Ameen |
| ECM-06 | Drivers and order tracking for the customer | سائقون وتتبع | new |
| ECM-07 | Courier settlement of collected cash and returned orders | تحصيل شركات الشحن | new |
| ECM-08 | Shopify and WooCommerce integration | ربط متاجر خارجية | Al-Ameen |
| ECM-09 | Private wholesale store with per-customer prices | متجر جملة مغلق | new |
| ECM-10 | Order preparation, packing and shipping label | تجهيز الطلبات | Al-Ameen |
| ECM-11 | Safety quantity hidden from the store so the same piece is not sold twice | كمية احتياط للمتجر | new |
| ECM-12 | Deposit or phone confirmation for customers who refused deliveries a set number of times | حد لمن يرفض استلام طلباته | new |
| ECM-13 | Back-in-stock alert for customers who asked for an item | تنبيه عند توفر المادة | new |

<a id="tax"></a>
## TAX Syrian tax and e-invoicing (الضرائب والفوترة السورية)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| TAX-01 | Tax engine with dated rates, exemptions and scopes; no hard-coded law | محرك ضرائب مرن | Al-Ameen, Wakeed |
| TAX-02 | Sales tax with general and special rates per item, activated when in force | ضريبة المبيعات | new |
| TAX-03 | Consumption tax and local surcharges for periods when they applied | رسم الإنفاق والإضافات المحلية | Al-Ameen |
| TAX-04 | Syrian e-invoice integration: unique identifier, submission and QR per the authority's rules | ربط الفاتورة الإلكترونية | Al-Ameen, Wakeed |
| TAX-05 | Built to pass the tax authority's software approval | اعتماد البرنامج لدى الهيئة | new |
| TAX-06 | Issued tax invoices are immutable; corrections use returns or notes | فاتورة لا تُعدّل بعد إصدارها | Wakeed (partial) |
| TAX-07 | Reprints are labelled duplicate with copy number | نسخة مكررة معلّمة ومرقمة | new |
| TAX-08 | Program name and approved version shown on screens and reports | اسم الإصدار المعتمد | new |
| TAX-09 | Report of sent, returned and net e-invoices versus the books | تقرير المرسل والمرتجع والصافي | new |
| TAX-10 | Returns and expenses in e-invoicing, when the authority's phase allows | مرتجعات ومصاريف إلكترونية | new |
| TAX-11 | Submission queue with Arabic rejection reason, fix action and offline retry | قائمة انتظار الإرسال | Al-Ameen (partial) |
| TAX-12 | Clearly separated test and live modes | وضع تجريبي ووضع حقيقي | Al-Ameen |
| TAX-13 | Stations and establishments with own credentials | محطات ومنشآت متعددة | Al-Ameen |
| TAX-14 | Income tax estimate from books under the rules in force | ضريبة الدخل | new |
| TAX-15 | Withholding tax where applicable | اقتطاع من المنبع | new |
| TAX-16 | Statutory journal printing | مسك دفاتر نظامية | new |
| TAX-17 | Tax return figures with supporting documents | إقرارات وجداول جاهزة | Al-Ameen |
| TAX-18 | Tax calendar with reminders | تقويم المواعيد الضريبية | new |
| TAX-19 | Pre-return check for missing tax data and unsent invoices | مراجعة ما قبل الإقرار | Al-Ameen |
| TAX-20 | Legal invoice layout with tax number, registry and required fields | نسخة فاتورة نظامية | Al-Ameen, Wakeed |
| TAX-21 | Legal retention of issued invoices; destruction only as the rules allow | حفظ الفواتير للمدة النظامية | new |
| TAX-22 | Round tax and fees up to the new pound, as a dated setting (published requirement, not officially confirmed) | تقريب الضريبة إلى الليرة | new |

<a id="sec"></a>
## SEC Industry editions (حلول حسب النشاط)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| SEC-01 | Pharmacy: composition, indication, substitutes, official price, batches | صيدلية | Al-Ameen (partial) |
| SEC-02 | Drug warehouse: discounts, bonuses, batch tracking, e-invoicing | مستودع أدوية | new |
| SEC-03 | Jewellery: karat, weight, making charge, live gram price, scrap | ذهب ومجوهرات | new |
| SEC-04 | Phones and electronics: IMEI, instalments, warranty, repair, used trade-in | موبايل وإلكترونيات | Al-Ameen (partial) |
| SEC-05 | Fashion: size, colour, season, clearance | ألبسة وأحذية | Al-Ameen (partial) |
| SEC-06 | Building materials: ton, metre, bag, site delivery, contractor accounts | مواد بناء | new |
| SEC-07 | Auto parts: OEM number, compatibility, model, substitutes | قطع سيارات | new |
| SEC-08 | Grocery: fast barcode, scales, debt notebook, expiry | سوبر ماركت وبقالة | new |
| SEC-09 | Fuel and gas: meters, tanks, natural loss | محروقات وغاز | new |
| SEC-10 | Agriculture: seasons, weighbridge, purity and moisture deductions, farmer finance | زراعة وحبوب | new |
| SEC-11 | Wholesale produce market: commission sales, farmer account, returnable crates | سوق الهال | new |
| SEC-12 | Real estate: units, leases, dues, shared expenses | عقارات وإيجارات | new |
| SEC-13 | Schools and institutes: fees, instalments, transport | مدارس ومعاهد | new |
| SEC-14 | Clinics and labs: appointments, visits, doctor share | عيادات ومخابر | new |
| SEC-15 | Hotels and apartments: bookings, rooms, room charges | فنادق وشقق | new |
| SEC-16 | Transport: trips, vehicles, drivers, trip cost | نقل وشحن | new |
| SEC-17 | Non-profits: grants, projects, donor reports | جمعيات ومنظمات | new |
| SEC-18 | Garment workshops: cutting, outsourcing, piece rates | خياطة ومعامل ألبسة | new |
| SEC-19 | Prescriptions: image, full or partial dispensing | وصفات طبية | new |
| SEC-20 | Controlled-drug register with doctor, patient and quantity | سجل الأدوية المراقبة | new |
| SEC-21 | Health-insurance claims: patient share, insurer share, collection | مطالبات شركات التأمين | new |
| SEC-22 | Sell by strip or tablet with correct remaining stock | بيع الدواء بالظرف | new |
| SEC-23 | Expired-stock returns by supplier policy and deadline | إرجاع المنتهي إلى المورد | new |
| SEC-24 | Phone credit and bill payment sales with commission and distributor balance match | رصيد الهاتف وفواتير الخدمات | new |
| SEC-25 | Generator subscriptions by ampere or meter with weekly or monthly collection | اشتراكات المولدات | new |
| SEC-26 | Two IMEI numbers per device, with its network registration status | رقما IMEI وحالة الشبكة | new |
| SEC-27 | Device condition (new, used, refurbished) and trade-in: seller details recorded, value deducted from the new device | حالة الجهاز واستبدال المستعمل | new |

<a id="aud"></a>
## AUD Error detection (كشف الأخطاء)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| AUD-01 | One error board: what, where, impact, fix action | لوحة أخطاء واحدة | Wakeed |
| AUD-02 | Exchange-rate outliers | سعر صرف شاذ | Al-Ameen, Wakeed |
| AUD-03 | Negative stock by date with the first causing document | مخزون سالب بالتاريخ | Al-Ameen, Wakeed |
| AUD-04 | Amount posted in an unexpected currency | مبلغ بعملة لا تناسب الحساب | Al-Ameen (partial), Wakeed |
| AUD-05 | Unusual price: below cost or statistical outlier | سعر بيع شاذ | Al-Ameen, Wakeed |
| AUD-06 | Duplicate supplier invoices and vouchers | مستندات مكررة | new |
| AUD-07 | Gaps in document numbering | أرقام مفقودة | Al-Ameen |
| AUD-08 | Stock value versus stock account | مطابقة المخزون مع الحساب | Al-Ameen |
| AUD-09 | Invoice profits versus income statement | مطابقة الأرباح | Wakeed |
| AUD-10 | Implausible returns | مرتجعات غير منطقية | Wakeed |
| AUD-11 | Manual entries on system-controlled accounts | قيود يدوية على حسابات النظام | Wakeed |
| AUD-12 | Fraud indicators: repeated voids or discounts by one user | مؤشرات احتيال | new |
| AUD-13 | Month-end checklist required before closing | فحص قبل إقفال الشهر | new |
| AUD-14 | Books health score | درجة سلامة الدفاتر | new |
| AUD-15 | Cheque portfolio versus its ledger accounts | مطابقة محفظة الشيكات | Al-Ameen |
| AUD-16 | Verify that each bill has correct sales and cost entries | مطابقة قيود الفواتير والكلفة | Al-Ameen |
| AUD-17 | Working days with nothing recorded | أيام بلا حركة | Al-Ameen |
| AUD-18 | Dormant accounts | حسابات راكدة | Al-Ameen |

<a id="rpt"></a>
## RPT Reports and dashboards (التقارير ولوحات المعلومات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| RPT-01 | Report viewer with columns, grouping, filters, computed fields and conditional formatting | عارض تقارير متقدم | Al-Ameen |
| RPT-02 | Pivot tables and charts from any report | جدول محوري ورسوم | Al-Ameen, Wakeed (partial) |
| RPT-03 | Drill from figure to entry, document and attachment | تتبع إلى المستند | Al-Ameen, Wakeed |
| RPT-04 | Saved and shared report views | عروض محفوظة ومشتركة | Al-Ameen, Wakeed |
| RPT-05 | Scheduled reports by message or email | تقارير مجدولة | Al-Ameen, Wakeed (partial) |
| RPT-06 | Owner dashboard: profit, cash, debts and what needs attention | لوحة صاحب العمل | Al-Ameen, Wakeed |
| RPT-07 | Role-based dashboards | لوحات لكل دور | Al-Ameen, Wakeed |
| RPT-08 | Compare branches and periods | مقارنة الفروع والفترات | Al-Ameen |
| RPT-09 | Profit by item, customer, invoice, seller and branch | أرباح من كل زاوية | Al-Ameen, Wakeed |
| RPT-10 | Top and bottom items, customers and suppliers | الأكثر والأقل حركة | Al-Ameen |
| RPT-11 | No-code report builder | منشئ تقارير دون برمجة | new |
| RPT-12 | Export to Excel, PDF and CSV | تصدير | Al-Ameen, Wakeed |
| RPT-13 | KPIs with targets and alerts | مؤشرات بهدف | Al-Ameen |
| RPT-14 | User-built chart panels on dashboards | رسوم من تصميمك | Wakeed |

<a id="prn"></a>
## PRN Printing and labels (الطباعة واللصاقات)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PRN-01 | Drag-and-drop print designer | مصمم طباعة بالسحب | Al-Ameen, Wakeed |
| PRN-02 | Ready templates for A4, A5 and thermal | قوالب جاهزة | Al-Ameen, Wakeed |
| PRN-03 | Multi-language print templates | عربي وإنكليزي وتركي | Al-Ameen |
| PRN-04 | Amount in words | المبلغ كتابة | Al-Ameen, Wakeed |
| PRN-05 | Label design and printing from a purchase bill | لصاقات وباركود | Al-Ameen, Wakeed |
| PRN-06 | Shelf labels, reprinting only changed prices | ملصقات رفوف وأسعار | new |
| PRN-07 | Batch printing | طباعة جماعية | Al-Ameen |
| PRN-08 | Direct printing from phone to Bluetooth or network printers | طباعة دون إعداد | Al-Ameen (partial), Wakeed |

<a id="gov"></a>
## GOV Permissions, approvals and audit log (الصلاحيات والموافقات والسجل)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| GOV-01 | Ready roles, ready in under a minute | أدوار جاهزة | Wakeed |
| GOV-02 | Fine permissions by branch, warehouse, cash box and document type | صلاحيات دقيقة | Al-Ameen, Wakeed |
| GOV-03 | Hide cost and profit per role everywhere, including exports | إخفاء الكلفة والربح | Al-Ameen, Wakeed |
| GOV-04 | Per-user limits: discount, price, amount, date | حدود لكل مستخدم | Al-Ameen |
| GOV-05 | Multi-level approvals by amount and type, with substitutes | موافقات بمستويات | Al-Ameen, Wakeed (partial) |
| GOV-06 | Mobile approval with rejection reason | موافقة من الهاتف | Al-Ameen |
| GOV-07 | Always-on audit log with before and after values | سجل تغييرات لا يُعطّل | Al-Ameen (partial), Wakeed (partial) |
| GOV-08 | Owner alerts for sensitive actions | تنبيه المالك | Al-Ameen (partial) |
| GOV-09 | Preview the app as another user | معاينة صلاحيات موظف | new |
| GOV-10 | Confidentiality levels for documents and accounts | سرية المستندات | Al-Ameen |
| GOV-11 | Sessions and devices: remote sign-out, allowed hours | جلسات وأجهزة | Al-Ameen (partial), Wakeed (partial) |
| GOV-12 | Reviewer marks documents or lines audited, which locks them | تدقيق المستندات | Al-Ameen, Wakeed |
| GOV-13 | Admin-defined mandatory fields per card and document | حقول إجبارية | Al-Ameen |

<a id="doc"></a>
## DOC Documents and archive (الأرشفة والوثائق)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| DOC-01 | Attachments and notes on every record, including entries | مرفقات لكل سجل | Al-Ameen, Wakeed |
| DOC-02 | Document types with custom fields | أنواع وثائق وحقول | Al-Ameen |
| DOC-03 | Expiry reminders for documents | تنبيه انتهاء الوثائق | new |
| DOC-04 | Search inside documents and images | بحث في محتوى الوثائق | new |
| DOC-05 | Phone scanning with crop and clean-up | مسح من الهاتف | new |
| DOC-06 | Contract and letter templates filled from records | قوالب عقود ورسائل | new |
| DOC-07 | Required document types per bill type, with a list of incomplete bills | وثائق مطلوبة لكل فاتورة | Al-Ameen |

<a id="com"></a>
## COM Notifications and messaging (الإشعارات والتواصل)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| COM-01 | WhatsApp, Telegram, SMS, email and push, with fallback | قنوات متعددة | Al-Ameen (partial), Wakeed (partial) |
| COM-02 | Rule-based automatic messages | رسائل تلقائية بقواعد | Al-Ameen, Wakeed |
| COM-03 | Message templates with variables | قوالب رسائل | Al-Ameen, Wakeed |
| COM-04 | Delivery log with failure reason | سجل الإرسال | Al-Ameen, Wakeed (partial) |
| COM-05 | Daily owner summary in one message | ملخص يومي للمالك | Al-Ameen |
| COM-06 | Internal comments and mentions on documents | محادثة داخلية | Wakeed |
| COM-07 | Tasks and reminders linked to records | مهام وتذكيرات | Wakeed |
| COM-08 | Send one-time codes to customers by WhatsApp or SMS | رموز تحقق للزبائن | Wakeed |

<a id="aix"></a>
## AIX Artificial intelligence (الذكاء الاصطناعي)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| AIX-01 | Voice and Syrian-dialect entry into a draft document | إدخال بالصوت والعامية | Wakeed |
| AIX-02 | Photo of a supplier invoice or receipt becomes a draft for review, with item matching | قراءة الفواتير والإيصالات | Wakeed |
| AIX-03 | Ask your data in Arabic, answers cite their documents | اسأل بياناتك | Al-Ameen, Wakeed |
| AIX-04 | Explain a report: what changed and why | شرح التقرير | Al-Ameen, Wakeed |
| AIX-05 | Suggest account and category from past entries | اقتراح الحساب والتصنيف | new |
| AIX-06 | Fuzzy matching of item names on import | مطابقة أسماء المواد | new |
| AIX-07 | Sales and stock-out forecast by season, trend and speed | توقع المبيعات والنفاد | Al-Ameen |
| AIX-08 | Never saves alone; respects user permissions; logged | موافقة قبل الحفظ دائمًا | Wakeed |
| AIX-09 | Explicit consent, full off switch, cost cap | خصوصية واختيار | Al-Ameen, Wakeed |
| AIX-10 | Approved company knowledge the assistant uses, editable by the owner | ذاكرة الشركة | Al-Ameen |
| AIX-11 | Customer-facing sales bot with limits, human handoff and quality review | موظف مبيعات آلي | Wakeed |

<a id="off"></a>
## OFF Offline work and sync (العمل دون إنترنت)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| OFF-01 | Create bills, vouchers, items and parties offline; edit them offline until posted | إنشاء وتعديل دون اتصال | Al-Ameen, Wakeed (partial) |
| OFF-02 | Core reports offline | تقارير أساسية دون اتصال | Al-Ameen |
| OFF-03 | Visible sync state per document | مزامنة واضحة الحالة | Wakeed (partial) |
| OFF-04 | Conflict resolution showing both versions; nothing is lost | حل التعارض | new |
| OFF-05 | Per-device numbering to avoid duplicates | تسلسل أرقام لكل جهاز | Wakeed |
| OFF-06 | Branch devices cooperate over the local network when the internet is down | شبكة محلية عند انقطاع الإنترنت | Al-Ameen |
| OFF-07 | Low data use for slow or metered links | استهلاك إنترنت قليل | new |
| OFF-08 | Crash-safe local storage: saved data survives sudden power loss | حماية من انقطاع الكهرباء | new |
| OFF-09 | Optional on-premises server | خادم داخل الشركة | Al-Ameen |

<a id="mig"></a>
## MIG Migration and import (الانتقال والاستيراد)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| MIG-01 | Import from the customer's own Al-Ameen data: items, parties, accounts, balances, stock | استيراد من الأمين | new |
| MIG-02 | Import from Wakeed exports or API with the customer's account | استيراد من وكيد | new |
| MIG-03 | Excel import with saved column mapping | استيراد من إكسل | Al-Ameen, Wakeed |
| MIG-04 | Pre-import validation per row | فحص قبل الاستيراد | Wakeed (partial) |
| MIG-05 | Post-migration match report against the old trial balance | تقرير مطابقة بعد النقل | new |
| MIG-06 | Full rollback of an import | تراجع كامل | new |
| MIG-07 | Parallel-run comparison with the old system | تشغيل متوازٍ | new |
| MIG-08 | Import all previous years into one continuous set of books, keeping original document numbers; running it again adds no duplicates | نقل كل السنوات السابقة | new |
| MIG-09 | Import from the customer's own Al-Idari data: items, parties, balances | استيراد من «الإداري» | new |

<a id="api"></a>
## API Integrations (الربط والتكامل)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| API-01 | Documented public API with scoped keys | واجهة برمجية عامة | Wakeed |
| API-02 | Webhooks | إبلاغ البرامج الأخرى تلقائيًا | Wakeed |
| API-03 | MCP server for AI assistants, read and draft only | ربط مساعد ذكي خارجي | Wakeed |
| API-04 | Devices: fingerprint, scale, printer, scanner | ربط أجهزة | Al-Ameen, Wakeed |
| API-05 | Extension marketplace for local developers | سوق إضافات | new |
| API-06 | Bank feeds when banks offer them | ربط محاسبي مع البنوك | new |

<a id="plt"></a>
## PLT Platform, branches and security (المنصة والفروع والأمان)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| PLT-01 | Windows, web, Android and iOS with one account | ويندوز وويب وأندرويد وآيفون | Wakeed |
| PLT-02 | Branches with shared or separate data | فروع متعددة | Al-Ameen, Wakeed |
| PLT-03 | Several companies under one login | شركات متعددة بحساب واحد | Al-Ameen, Wakeed |
| PLT-04 | Custom fields and forms on items, parties and documents without code | حقول وشاشات مخصصة | Al-Ameen, Wakeed |
| PLT-05 | If-this-then-that automation rules | أتمتة بقواعد | Wakeed |
| PLT-06 | Automatic encrypted backup plus a copy you keep | نسخ احتياطي تلقائي | Al-Ameen, Wakeed |
| PLT-07 | Point-in-time restore | استعادة إلى لحظة | new |
| PLT-08 | Encryption, two-factor sign-in and strict tenant isolation | تشفير وتحقق بخطوتين | Wakeed (partial) |
| PLT-09 | Full export at any time in open formats | تصدير كل بياناتك | new |
| PLT-10 | Recycle bin for cards and unposted drafts | سلة محذوفات | new |
| PLT-11 | Public service status page | حالة الخدمة | new |
| PLT-12 | Shop with separate books selling head-office goods, daily reconciliation and cross-shop item search | محل بدفاتر مستقلة يبيع بضاعة المركز | Al-Ameen |
| PLT-13 | Scheduled jobs and system health alerts: failed job, unsent message, old backup | مهام مجدولة وصحة النظام | Al-Ameen |
| PLT-14 | Move documents entered in the wrong branch, with log | نقل مستندات بين الفروع | Wakeed |

<a id="uxp"></a>
## UXP Usability (سهولة الاستخدام)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| UXP-01 | Ready in five minutes from an activity template | بداية خلال خمس دقائق | new |
| UXP-02 | Simple mode and accountant mode over the same data | وضع مبسط ووضع محاسب | Wakeed (partial) |
| UXP-03 | Universal search for commands, documents and parties | بحث شامل | Al-Ameen, Wakeed (partial) |
| UXP-04 | Familiar, customisable shortcuts | اختصارات لوحة مفاتيح | Al-Ameen, Wakeed |
| UXP-05 | Work tabs | تبويبات عمل | Al-Ameen, Wakeed |
| UXP-06 | Plain Arabic errors: what happened, what to do, reference | رسائل خطأ مفهومة | new |
| UXP-07 | In-context help and short video per screen | مساعدة داخل الشاشة | Al-Ameen |
| UXP-08 | Demo company with sample data | شركة تجريبية ببيانات | Al-Ameen |
| UXP-09 | Undo before posting | تراجع | new |
| UXP-10 | Arabic, English, Kurdish and Turkish interface | عربي وإنكليزي وكردي وتركي | Al-Ameen, Wakeed (partial) |
| UXP-11 | Light, dark and large-text modes; works on old hardware | وضع فاتح وداكن وخط كبير | Al-Ameen, Wakeed |
| UXP-12 | Personal quick access | وصول سريع مخصص | Al-Ameen, Wakeed |
| UXP-13 | Rename terms and fields per company | تخصيص المصطلحات | Al-Ameen |

<a id="acp"></a>
## ACP Accounting-office portal (بوابة مكاتب المحاسبة)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| ACP-01 | All client companies on one screen with status | كل زبائن المكتب في شاشة | new |
| ACP-02 | Accountant access by invitation, revocable by the owner | دخول المحاسب بدعوة | new |
| ACP-03 | Missing-document requests answered by phone photo | طلب المستندات الناقصة | new |
| ACP-04 | Month-end status across all clients, using the AUD closing checklist | متابعة إقفال كل الزبائن | new |
| ACP-05 | Comments between accountant and client on entries | ملاحظات على القيود | new |
| ACP-06 | Partner pricing or commission | عمولة أو سعر للشركاء | new |

<a id="sub"></a>
## SUB Subscription and support (الاشتراك والدعم)

| ID | Requirement | Arabic name | Exists in |
|---|---|---|---|
| SUB-01 | Published price | سعر معلن | Wakeed |
| SUB-02 | Read, print and export forever after expiry | قراءة وتصدير بعد الانتهاء | Wakeed (partial) |
| SUB-03 | No dongle and no shutdown deadline | تفعيل دون قطعة USB | Wakeed |
| SUB-04 | Local payment by cash, wallet or agent | دفع محلي | Wakeed (partial) |
| SUB-05 | In-app support: ticket, chat, consented screen sharing | دعم داخل البرنامج | Al-Ameen (partial), Wakeed |
| SUB-06 | Training centre and certificate for accountants | مركز تدريب وشهادة | Wakeed (partial) |
| SUB-07 | Agent network with own dashboard | شبكة وكلاء | new |
| SUB-08 | Release notes in Arabic inside the app | ملاحظات الإصدار | Al-Ameen |
| SUB-09 | Feature voting and public roadmap | تصويت على الميزات | new |

## Deliberately left out

| Left out | Why |
|---|---|
| Restaurants and cafes (the former RST module, IDs RST-01 to RST-18, never reused) | Owner decision of 2026-12-28: they get a separate system, with no link to Mustawfi. Kept in [../handoff/fox-drop-restaurants.md](../handoff/fox-drop-restaurants.md) |
| Tax connections for Egypt, Saudi Arabia, the Emirates, Jordan, Turkey and Senegal | The target is Syria. The tax engine is configurable, so a country can be added later |
| USB protection key and shutdown deadline | Works against trust; replaced by online activation and permanent read access |
| Database repair, re-indexing and rebuild commands for users | The system must keep itself correct; checks live in AUD |
| Publisher and subscriber replication | Replaced by offline sync (OFF) |
| One database per year | Replaced by continuous years and period locks |
| Publishing or fixing exchange rates for the market | Legal risk; the system only records the rate the owner chooses |
| Lending, card storage and holding customer money | Need licences; only recording and matching are in scope |

## Facts to settle before specifying some features

- TAX: the authority's current specification and approval procedure, and whether the sales tax and income tax laws are in force.
- CUR: a lawyer's view on receiving foreign currency in domestic trade (December 2026 circulars, Decree 5 of 2024).
- COM: test WhatsApp delivery to Syrian numbers before promising it; the research found most official messages blocked. Keep SMS and Telegram as fallbacks.
- CRM, HRP, PRJ: Wakeed tags come from permission keys and texts; those screens were locked in the trial.
- HRP: insurance shares and salary tax brackets. Sources conflict.
- BNK: whether any Syrian wallet offers an API that confirms a payment.
- EXC: licence conditions for exchange offices.
- MIG: a lawyer's view on reading a customer's own Al-Ameen or Al-Idari database, and the file formats customers can export. Al-Idari has not been studied at all.
