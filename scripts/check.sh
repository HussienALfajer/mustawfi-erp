#!/usr/bin/env bash
# The one definition of "passing": run locally, in the cloud and in CI.
# Extend it as code arrives; never skip a step to make it pass.
#
# Needs Python 3, Node.js 22.18 or later and the programs of PostgreSQL 16 or later. The tests start
# database servers of their own in temporary folders and use nothing from the internet.
set -euo pipefail
cd "$(dirname "$0")/.."
PY=$(command -v python3 || command -v python)
# On Windows python3 can be a store stub that does nothing.
"$PY" -c '' 2>/dev/null || PY=python
"$PY" scripts/check_docs.py
"$PY" scripts/check_money.py

npm ci --no-audit --no-fund --loglevel=error
npx tsc --noEmit
npx biome lint --error-on-warnings
npm test
echo "All checks passed."
