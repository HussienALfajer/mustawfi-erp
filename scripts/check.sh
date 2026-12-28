#!/usr/bin/env bash
# The one definition of "passing": run locally, in the cloud and in CI.
# Extend it as code arrives; never skip a step to make it pass.
set -euo pipefail
cd "$(dirname "$0")/.."
PY=$(command -v python3 || command -v python)
# On Windows python3 can be a store stub that does nothing.
"$PY" -c '' 2>/dev/null || PY=python
"$PY" scripts/check_docs.py
echo "All checks passed."
