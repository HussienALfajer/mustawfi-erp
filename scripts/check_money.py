"""Money never touches a binary fraction (docs/engineering/stack.md, lesson 1).

Amounts, prices, quantities and rates go through the Decimal class of packages/books, travel as text
in JSON and are `numeric` in the database. This rejects, in the program's code, the usual ways of making,
declaring or calculating with a JavaScript number, unless the line says `// not money: <what it is>`. In
migrations it rejects inexact and fixed-scale types. It reads lines, not types: the compiler does the rest,
because amounts are text or Decimal everywhere, and it refuses arithmetic on both.
"""
import re
import subprocess
import sys

TS = {
    "the number type": r"(?:[:|<=]|\bas|=>)\s*number\b|,\s*number\s*>|\bnumber\[\]",
    "a conversion to a number": r"\b(Number|parseFloat|parseInt)\b\s*[.(]|\bas(Int|Uint)N\b|\bMath\.",
    "a conversion with +": r"(?:^|[=(,:?\[{>]|=>|return)\s*\+\s*[A-Za-z_(]",
    # Rows as the driver gives them have no types, and the compiler would allow `b.total - b.paid`.
    # select() in packages/server/src/database.ts makes the caller name the types.
    "a row without types": r"\.rows\b|\{\s*rows\b",
    "arithmetic outside Decimal": r"(?<!select)(?<!export)(?<=[\w)\]!])\s*(?:(?<!\*)\*\*?|(?<!/)/(?!/)|%)=?\s*[\w(]|[\w)\]!]\s+-=?\s+[\w(]",
    "a decimal fraction": r"(?<![\w.])\d+\.\d+",
    "number formatting": r"\.(toFixed|toPrecision|toLocaleString)\(|\bNumberFormat\b",
    "a number in a request": r"\bz\.(number|coerce|float32|float64|int)\b",
}
SQL = {
    "an inexact type": r"\b(real|float\d?|double precision|money)\b",
    "a fixed scale, which rounds silently": r"\b(numeric|decimal)\s*\(",
}


def problems(path, text):
    rules, comment = (SQL, r"--.*") if path.endswith(".sql") else (TS, r"//.*|/\*.*?\*/")
    if path == "packages/books/src/decimal.ts":  # the one place for arithmetic, on whole bigints
        rules = {what: rule for what, rule in rules.items() if what != "arithmetic outside Decimal"}
    if path == "packages/server/src/database.ts":
        rules = {what: rule for what, rule in rules.items() if what != "a row without types"}
    # Comments and texts may say anything. Newlines stay, so that the line numbers are right.
    code = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group()), text, flags=re.S)
    for number, (raw, line) in enumerate(zip(text.split("\n"), code.split("\n")), 1):
        if re.search(r"// not money: \w", raw):
            continue
        if not path.endswith(".sql"):
            line = re.sub(r"'(?:[^'\\]|\\.)*'", "''", line)
            line = re.sub(r"\(/(?:[^/\\]|\\.)+/[a-z]*", "(''", line)
        line = re.sub(comment, "", line)
        for what, rule in rules.items():
            if re.search(rule, line):
                yield f"{path}:{number}: {what}: {raw.strip()[:120]}"


# The check itself is checked: each of these must be caught, and none of those below.
BAD = ["let a: number", "f(x: number, y)", "x as number", "Number(a)", "Number.parseFloat(a)", "parseFloat(a)", "Math.round(a)", "const a = +b",
       "return +total", "f(+a)", "const a = 0.1", "a.toFixed(2)", "price: z.number()", "z.coerce", "Record<string, number>", "number[]",
       "String(b.total - b.paid)", "b.total * b.rate", "a.x / b.y", "total -= paid", "b.rate ** two",
       "(await db.query(sql)).rows[0]", "const { rows } = await db.query(sql)"]
GOOD = ["const a = b + c", "'0.10'", "// about a number", "let port: number // not money: a port", "billNumber(b)", "device.number", "f(number)", "(id, number, name)", "{ number: 1 }", "Decimal.of('4.15')", "a.minus(b)", "'select * from bills'"]
missed = [s for s in BAD if not list(problems("x.ts", s))] + [s for s in GOOD if list(problems("x.ts", s))]
missed += [s for s in ["a real,", "a numeric(12,2)", "a double precision", "a money"] if not list(problems("x.sql", s))]
if missed:
    sys.exit(f"check_money.py does not work on: {missed}")

files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard", "packages"], capture_output=True, text=True,
                       encoding="utf8", check=True).stdout.splitlines()
files = [f for f in files if re.search(r"/src/.*\.tsx?$|/migrations/.*\.sql$", f)]
found = []
for path in files:
    with open(path, encoding="utf8") as f:
        found += problems(path, f.read())
for line in found:
    print("FAIL", line)
print(f"{len(files)} files of code, {len(found)} places where money could become inexact")
sys.exit(1 if found or not files else 0)
