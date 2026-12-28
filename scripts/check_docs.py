"""Checks what the repository holds before there is code: documents, feature list, settings.

Fails on: a broken internal link or heading, an unknown feature ID, generated files that do not
match their source, invalid JSON, a skill without a name or description, and files or personal
details that must not be in a public repository.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

errors = []
files = subprocess.run(["git", "ls-files", "-co", "--exclude-standard"], capture_output=True, text=True,
                       encoding="utf8", check=True).stdout.splitlines()
files = [f for f in files if os.path.exists(f)]


def read(path):
    with open(path, encoding="utf8") as f:
        return f.read()


def anchors(text):
    heads = re.findall(r"^#+ (.+)$", text, re.M)
    slugs = {re.sub(r"[^\w\- ]", "", h.lower()).strip().replace(" ", "-") for h in heads}
    return slugs | set(re.findall(r'id="([^"]+)"', text))


def is_private_study(path):
    """The competitor study lives in a private repository, so links to it may not resolve here."""
    return path.startswith("docs/research/") and path != "docs/research/syria-market-facts.md"


feature_ids = set(re.findall(r"^\| ([A-Z]{3}-\d\d) ", read("docs/product/feature-list.md"), re.M))

for path in (f for f in files if f.endswith(".md")):
    text = read(path)
    for link in re.findall(r"\]\(([^)\s]+)\)", text):
        if re.match(r"[a-z]+:", link):
            continue
        target, _, anchor = link.partition("#")
        full = os.path.normpath(os.path.join(os.path.dirname(path), target)).replace("\\", "/") if target else path
        if is_private_study(full):
            continue
        if not os.path.exists(full):
            errors.append(f"{path}: broken link {link}")
        elif anchor and full.endswith(".md") and anchor not in anchors(read(full)):
            errors.append(f"{path}: no heading for {link}")
    if not path.startswith("docs/handoff/"):
        for fid in re.findall(r"`([A-Z]{3}-\d\d)`", text):
            if fid not in feature_ids:
                errors.append(f"{path}: unknown feature ID {fid}")
    if path.endswith("SKILL.md"):
        head = text.split("---")[1] if text.startswith("---") else ""
        for key in ("name:", "description:"):
            if key not in head:
                errors.append(f"{path}: missing {key}")

for path in (f for f in files if f.endswith(".json")):
    try:
        json.loads(read(path))
    except ValueError as e:
        errors.append(f"{path}: invalid JSON, {e}")

with tempfile.TemporaryDirectory() as tmp:
    copy = os.path.join(tmp, "product")
    shutil.copytree("docs/product", copy)
    built = subprocess.run([sys.executable, "-X", "utf8", os.path.join(copy, "source", "build.py")],
                           capture_output=True, text=True, encoding="utf8")
    if built.returncode:
        errors.append("docs/product/source/build.py failed: " + built.stderr.strip()[-400:])
    for name in ("feature-list.md", "features.html"):
        if read(os.path.join(copy, name)) != read(f"docs/product/{name}"):
            errors.append(f"docs/product/{name} does not match its source: run python docs/product/source/build.py")

private = re.compile(r"[\w.+-]+@(gmail|hotmail|outlook|yahoo)\.com|-----BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_\w{30}|sk-ant-\w")
for path in files:
    if is_private_study(path):
        errors.append(f"{path}: the competitor study must not be in this public repository")
    if re.search(r"(^|/)\.env($|\.(?!example))|\.(pem|pfx|key|bak|mdf|ldf|dump|sqlite3?)$", path):
        errors.append(f"{path}: this kind of file must not be committed")
    try:
        if private.search(read(path)):
            errors.append(f"{path}: contains a personal address or a secret")
    except UnicodeDecodeError:
        pass

for e in errors:
    print("FAIL", e)
print(f"{len(files)} files, {len(feature_ids)} feature IDs, {len(errors)} problems")
sys.exit(1 if errors else 0)
