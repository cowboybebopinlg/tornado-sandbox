#!/usr/bin/env bash
set -euo pipefail

# Bump or set the app version using the schema:
#   YYYY.MM.DD.RevisionMajor.RevisionMinor
# Computes a strictly increasing Google Play versionCode:
#   YYYYMMDD * 100 + RevisionMajor * 10 + RevisionMinor  (<= 2,147,483,647)
#
# Usage:
#   ./scripts/bump-version.sh                  # Same day: +0.1 minor; new day: .1.0
#   ./scripts/bump-version.sh --major          # Same day: +1.0 major; new day: .1.0
#   ./scripts/bump-version.sh 2026.12.02.1.2   # Set explicit version

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION_FILE="$ROOT_DIR/version.json"

TODAY_DOT="$(date +%Y.%m.%d)"
MODE="minor"
EXPLICIT=""

if [[ "${1:-}" == "--major" ]]; then
  MODE="major"
elif [[ -n "${1:-}" ]]; then
  EXPLICIT="$1"
fi

if [[ -n "$EXPLICIT" ]]; then
  NEW_VERSION="$EXPLICIT"
else
  CUR_VERSION="0000.00.00.1.0"
  if [[ -f "$VERSION_FILE" ]]; then
    CUR_VERSION="$(node -e "console.log(JSON.parse(require('fs').readFileSync('$VERSION_FILE','utf8')).versionName)")"
  fi
  IFS='.' read -r CUR_Y CUR_M CUR_D CUR_MAJ CUR_MIN <<< "$CUR_VERSION"
  CUR_DATE="$CUR_Y.$CUR_M.$CUR_D"

  if [[ "$CUR_DATE" == "$TODAY_DOT" ]]; then
    if [[ "$MODE" == "major" ]]; then
      NEW_MAJ=$((CUR_MAJ + 1))
      NEW_MIN=0
    else
      NEW_MAJ="$CUR_MAJ"
      NEW_MIN=$((CUR_MIN + 1))
    fi
  else
    NEW_MAJ=1
    NEW_MIN=0
  fi
  NEW_VERSION="$TODAY_DOT.$NEW_MAJ.$NEW_MIN"
fi

if [[ ! "$NEW_VERSION" =~ ^([0-9]{4})\.([0-9]{2})\.([0-9]{2})\.([0-9]+)\.([0-9]+)$ ]]; then
  echo "Error: Version '$NEW_VERSION' must match YYYY.MM.DD.RevisionMajor.RevisionMinor" >&2
  exit 1
fi

Y="${BASH_REMATCH[1]}"
M="${BASH_REMATCH[2]}"
D="${BASH_REMATCH[3]}"
MAJ="${BASH_REMATCH[4]}"
MIN="${BASH_REMATCH[5]}"

if (( MAJ > 9 || MIN > 9 )); then
  echo "Error: RevisionMajor ($MAJ) and RevisionMinor ($MIN) must be 0..9 to fit Google Play versionCode." >&2
  exit 1
fi

VERSION_CODE=$((10#${Y}${M}${D} * 100 + MAJ * 10 + MIN))

cat > "$VERSION_FILE" <<EOF
{
  "versionName": "$NEW_VERSION",
  "versionCode": $VERSION_CODE
}
EOF

echo "Updated version.json -> versionName: $NEW_VERSION, versionCode: $VERSION_CODE"
