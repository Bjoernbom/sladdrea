#!/usr/bin/env bash
# Gör en ny molnmaskin redo att bygga och prova Sladdrea. Går att köra om.
# SessionStart-hooken kör den i vanliga molnsessioner. Trådar i Projects kör
# inga hooks, så där körs den för hand (se CLAUDE.md).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
log=$(mktemp); trap 'status=$?; [ $status = 0 ] || { echo "cloud-setup misslyckades:"; tail -40 "$log"; }; rm -f "$log"' EXIT
if ! cmp -s package-lock.json node_modules/.cloud-setup; then
  PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-audit --no-fund >"$log" 2>&1
  cp package-lock.json node_modules/.cloud-setup
fi
echo "Sladdrea är redo. Kontrollera med: npm run build && npm test. Webbläsarproven står i .claude/skills/verify/SKILL.md"
