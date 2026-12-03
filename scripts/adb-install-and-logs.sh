#!/usr/bin/env bash
set -euo pipefail

# Install the debug APK onto a connected Android device via ADB, launch the app,
# and tail filtered logcat output (Capacitor, ArCore, Chromium/WebView, AndroidRuntime).

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APK_PATH="$ROOT_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
APP_ID="com.emstudios.tornadoalley"
ADB="${ADB:-/home/eric/Android/Sdk/platform-tools/adb}"

if [[ ! -x "$ADB" ]]; then
  ADB="$(command -v adb || true)"
fi
if [[ -z "$ADB" ]]; then
  echo "Error: adb not found. Ensure Android SDK platform-tools is installed." >&2
  exit 1
fi

if [[ ! -f "$APK_PATH" ]]; then
  echo "Error: Debug APK not found at $APK_PATH" >&2
  echo "Run: cd android && ./gradlew assembleDebug" >&2
  exit 1
fi

echo "==> Checking connected ADB devices..."
"$ADB" wait-for-device
"$ADB" devices

echo "==> Installing $APK_PATH..."
"$ADB" install -r "$APK_PATH"

echo "==> Clearing logcat & launching $APP_ID..."
"$ADB" logcat -c
"$ADB" shell am start -n "$APP_ID/.MainActivity"

sleep 1
APP_PID="$("$ADB" shell pidof -s "$APP_ID" || true)"

echo "==> Tailing logs (Ctrl+C to stop)..."
if [[ -n "$APP_PID" ]]; then
  echo "    Filtering for PID $APP_PID + ArCore / Capacitor / WebView / crashes"
  "$ADB" logcat --pid="$APP_PID" -v time
else
  "$ADB" logcat -v time Capacitor:V ArCore:V chromium:W AndroidRuntime:E *:S
fi
