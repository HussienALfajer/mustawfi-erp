"""Builds ../feature-list.md and ../features.html from features.txt and page-template.html.
Run: python build.py
Line format: Arabic name | Arabic description | English requirement | tags
Tags: A Al-Ameen, W Wakeed, lowercase = partial, N = found in neither.
IDs come from the line order: add only at the end of a module. To drop a feature, keep its line and say it is removed. A dropped module is listed under "Deliberately left out"."""
import json,collections,os
HERE=os.path.dirname(os.path.abspath(__file__)); P=os.path.dirname(HERE)
def load():
    M=[]
    for i in (1,):
        for l in open(HERE+'/features.txt',encoding='utf8'):
            l=l.strip()
            if not l: continue
            if l.startswith('## '):
                k,a,e,d=[x.strip() for x in l[3:].split(' | ')]; M.append(dict(k=k,ar=a,en=e,d=d,f=[])); continue
            p=[x.strip() for x in l.split(' | ')]
            assert len(p)==4,(len(p),l)
            assert set(p[3].split(','))<=set('AWNaw'),l
            m=M[-1]; m['f'].append((f"{m['k']}-{len(m['f'])+1:02d}",p[0],p[1],p[2],p[3]))
    return M
M=load(); F=[f for m in M for f in m['f']]
c=collections.Counter(f[4] for f in F)
n=len(F); new=c['N']; a=sum('A' in f[4] for f in F); w=sum('W' in f[4] for f in F); pa=sum('a' in f[4] for f in F); pw=sum('w' in f[4] for f in F); both=0
L1={'N':'new','A':'Al-Ameen','W':'Wakeed','a':'Al-Ameen (partial)','w':'Wakeed (partial)'}
lab={t:', '.join(L1[x] for x in t.split(',')) for t in c}
o=[f'''# Mustawfi ERP: complete feature list

Written on 2026-12-28. **{n} features in {len(M)} modules.** This is the full target scope the owner asked for. It has **no phases and no priorities** on purpose. Nothing here is approved for building until the owner says so.

- Generated, together with the owner's Arabic page `features.html`, by `source/build.py` from `source/features.txt`. Edit the source, then run the script; do not edit the outputs by hand.
- IDs are stable: quote them in specifications, tasks and commits (for example `CUR-01`). Never reuse a removed ID; add new features at the end of a module.
- "Exists in" says where the study found the feature: Al-Ameen fully ({a}) or partly ({pa}), Wakeed fully ({w}) or partly ({pw}), `new` ({new}) = not found in either. `(partial)` = only a part or a weaker form was found. It comes from documentation, permission keys and app texts, not from using each feature, so `new` means "not found", not "proven absent".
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
|---|---|---|---|''']
for m in M: o.append(f"| [{m['k']}](#{m['k'].lower()}) | {m['en']} ({m['ar']}) | {len(m['f'])} | {sum(f[4]=='N' for f in m['f'])} |")
for m in M:
    o.append(f"\n<a id=\"{m['k'].lower()}\"></a>\n## {m['k']} {m['en']} ({m['ar']})\n\n| ID | Requirement | Arabic name | Exists in |\n|---|---|---|---|")
    for f in m['f']: o.append(f"| {f[0]} | {f[3]} | {f[1]} | {lab[f[4]]} |")
o.append('''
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
''')
open(P+'/feature-list.md','w',encoding='utf8').write('\n'.join(o))
D=[[m['k'],m['ar'],m['d'],[[f[0],f[1],f[2],f[4]] for f in m['f']]] for m in M]
t=open(HERE+'/page-template.html',encoding='utf8').read()
for k,v in {'@@DATA@@':json.dumps(D,ensure_ascii=False,separators=(',',':')).replace('],["','],\n["').replace('</','<\\/'),'@@N@@':str(n),'@@M@@':str(len(M)),'@@NEW@@':str(new),'@@BOTH@@':str(both),'@@A@@':str(a),'@@W@@':str(w)}.items(): t=t.replace(k,v)
assert '@@' not in t
open(P+'/features.html','w',encoding='utf8').write(t)
print(n,len(M),dict(c))
