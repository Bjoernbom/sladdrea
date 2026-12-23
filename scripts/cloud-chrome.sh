#!/usr/bin/env bash
# Chrome for tests on a cloud machine, which runs as root and has no GPU.
# Use it through CHROME_BIN. Never needed on a Mac.
set -euo pipefail
for real in /opt/pw-browsers/chromium /usr/bin/google-chrome /usr/bin/chromium; do [ -x "$real" ] && [ ! -d "$real" ] && break; real=; done
[ -n "$real" ] || { echo "cloud-chrome: no Chrome on this machine" >&2; exit 1; }
args=(--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader)
for a in "$@"; do case $a in --use-angle=*|--use-gl=*) ;; *) args+=("$a") ;; esac; done
exec "$real" "${args[@]}"
