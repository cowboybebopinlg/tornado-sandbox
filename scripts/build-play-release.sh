#!/usr/bin/env bash
set -euo pipefail

# Build a signed Android App Bundle (.aab) for Google Play Store upload.
# Works both locally (using android/keystore.properties) and in CI/GitHub Actions
# (using ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD).

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
KEYSTORE_PROPS="$ANDROID_DIR/keystore.properties"
DEFAULT_KEYSTORE="$ANDROID_DIR/upload-keystore.jks"
AAB_PATH="$ANDROID_DIR/app/build/outputs/bundle/release/app-release.aab"

export PATH="/home/eric/.local/node/bin:$PATH"
export ANDROID_HOME="${ANDROID_HOME:-/home/eric/Android/Sdk}"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"

cd "$ROOT_DIR"

if [[ -f "$ROOT_DIR/version.json" ]]; then
  echo "==> Release Version: $(tr -d '\n' < "$ROOT_DIR/version.json")"
fi

# 1. Ensure signing credentials exist (either env vars for CI or local keystore.properties)
if [[ -z "${ANDROID_KEYSTORE_PATH:-}" && ! -f "$KEYSTORE_PROPS" ]]; then
  echo "No signing configuration found."
  echo "Generating a new Google Play Upload Keystore at: $DEFAULT_KEYSTORE"
  echo ""
  read -r -p "Key alias [upload]: " KEY_ALIAS
  KEY_ALIAS="${KEY_ALIAS:-upload}"

  read -r -s -p "Keystore password (min 6 chars): " STORE_PASS
  echo ""
  read -r -s -p "Confirm keystore password: " STORE_PASS_CONFIRM
  echo ""

  if [[ "$STORE_PASS" != "$STORE_PASS_CONFIRM" || ${#STORE_PASS} -lt 6 ]]; then
    echo "Error: Passwords must match and be at least 6 characters." >&2
    exit 1
  fi

  keytool -genkeypair \
    -v \
    -keystore "$DEFAULT_KEYSTORE" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -alias "$KEY_ALIAS" \
    -storepass "$STORE_PASS" \
    -keypass "$STORE_PASS"

  cat > "$KEYSTORE_PROPS" <<EOF
storeFile=upload-keystore.jks
storePassword=$STORE_PASS
keyAlias=$KEY_ALIAS
keyPassword=$STORE_PASS
EOF
  chmod 600 "$KEYSTORE_PROPS" "$DEFAULT_KEYSTORE"
  echo ""
  echo "Saved gitignored signing config to $KEYSTORE_PROPS."
  echo "IMPORTANT: Back up $DEFAULT_KEYSTORE and its password safely!"
  echo ""
fi

# 2. Run tests & linter
echo "==> Running unit tests and linter..."
npm test
npm run lint

# 3. Build production Play Store web bundle (free launch: paywall OFF, custom content hidden)
echo "==> Building production Play Store web bundle..."
VITE_ENABLE_PAYWALL=false VITE_ENABLE_CUSTOM_CONTENT=false npm run build

# 4. Sync Capacitor Android assets
echo "==> Syncing Capacitor Android project..."
npx cap sync android

# 5. Build signed Release .aab
echo "==> Building signed Release AAB..."
cd "$ANDROID_DIR"
./gradlew bundleRelease --no-daemon

echo ""
echo "============================================================"
echo "Signed Play Store bundle ready:"
echo "  $AAB_PATH"
ls -lh "$AAB_PATH"
echo "============================================================"
echo ""
echo "For future GitHub Actions CI, encode your keystore with:"
echo "  base64 -w0 android/upload-keystore.jks"
