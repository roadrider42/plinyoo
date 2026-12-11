#!/usr/bin/env bash
# Alle Prüfungen von .github/workflows/pruefungen.yml lokal, vor dem Push.
#   npm run pruefungen:lokal            alles (Bau, dann Menü, Hydration, Kontaktformular parallel)
#   npm run pruefungen:lokal -- schnell nur die kurzen: Bau, Menü, Impressum, Sitemap, Kontakt-Grenze
# Playwright: PLAYWRIGHT_MODUL oder ein Ordner mit passendem Chromium, sonst "nicht messbar" (Exit 2).
# Ergebnis: je Prüfung eine Zeile, Exit 0 nur wenn alles grün ist. Protokolle in $TMPDIR/pruefungen-lokal/.
set -u
cd "$(dirname "$0")/.."
LOG="${TMPDIR:-/tmp}/pruefungen-lokal"
mkdir -p "$LOG"
MODUS="${1:-alles}"
rot=0

lauf() { # lauf <name> <befehl...>
  local name="$1"; shift
  local t0=$SECONDS
  if "$@" >"$LOG/$name.log" 2>&1; then echo "GRUEN $name ($((SECONDS - t0)) s)"; else echo "ROT   $name ($((SECONDS - t0)) s) -- $LOG/$name.log"; return 1; fi
}

if [ -z "${PLAYWRIGHT_MODUL:-}" ]; then
  for k in ../crew/node_modules/playwright ../SpoonUp/node_modules/playwright ./node_modules/playwright; do
    [ -d "$k" ] && export PLAYWRIGHT_MODUL="$(cd "$k" && pwd)" && break
  done
fi

KONTAKT_OHNE_SPOONUP=1 lauf kontakt-grenze npm run pruefung:kontakt-grenze || rot=1
lauf impressum-hrb npm run pruefung:impressum-hrb || rot=1
lauf sitemap npm run pruefung:sitemap || rot=1
VITE_BASE=/ lauf bau npm run build || { echo "Ohne Bau keine Browser-Prüfung."; exit 1; }
lauf menue-schliessen npm run pruefung:menue-schliessen || rot=1
[ "$MODUS" = "schnell" ] && exit $rot

# Die langen zwei gleichzeitig (wie die Jobs in der CI).
( lauf hydration npm run pruefung:hydration ) &
p1=$!
( lauf kontaktformular npm run pruefung:kontaktformular ) &
p2=$!
wait $p1 || rot=1
wait $p2 || rot=1
[ $rot -eq 0 ] && echo "ALLES GRUEN" || echo "MINDESTENS EINE PRUEFUNG ROT"
exit $rot
