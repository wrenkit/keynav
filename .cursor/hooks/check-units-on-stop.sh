#!/usr/bin/env bash
set -u
if [ ! -f scripts/check-unit-structure.mjs ]; then
  echo '{}'
  exit 0
fi

OUT=$(node scripts/check-unit-structure.mjs --changed 2>&1 || true)
if echo "$OUT" | grep -q '^ok unit-structure'; then
  echo '{}'
  exit 0
fi

if echo "$OUT" | grep -q 'fail unit-structure'; then
  MSG=$(echo "$OUT" | head -n 30 | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))' 2>/dev/null || echo '""')
  python3 - <<PY
import json
msg = ${MSG}
print(json.dumps({
  "followup_message": f"Unit-structure gate still failing. Fix before finishing:\\n{msg}\\nRun: npm run lint:units"
}))
PY
  exit 0
fi

echo '{}'
exit 0
