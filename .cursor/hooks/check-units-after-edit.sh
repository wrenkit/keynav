#!/usr/bin/env bash
# Fail-open: never block edits if the checker crashes.
set -u
INPUT=$(cat || true)
FILE=$(python3 -c "import json,sys; d=json.loads(sys.argv[1] or '{}'); print(d.get('file_path') or d.get('path') or d.get('file') or '')" "$INPUT" 2>/dev/null || true)

if [ -z "${FILE}" ]; then
  echo '{}'
  exit 0
fi

case "$FILE" in
  *.ts|*.tsx|*.css.ts) ;;
  *) echo '{}'; exit 0 ;;
esac

if [ ! -f scripts/check-unit-structure.mjs ]; then
  echo '{}'
  exit 0
fi

OUT=$(node scripts/check-unit-structure.mjs --changed "$FILE" 2>&1 || true)
if echo "$OUT" | grep -q '^ok unit-structure'; then
  echo '{}'
  exit 0
fi

# Compact message for the agent
MSG=$(echo "$OUT" | head -n 20 | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))' 2>/dev/null || echo '""')
python3 - <<PY
import json
msg = ${MSG}
if not msg.strip():
    print('{}')
else:
    print(json.dumps({
      "additional_context": f"Unit-structure violations detected. Run npm run lint:units.\\n{msg}"
    }))
PY
exit 0
