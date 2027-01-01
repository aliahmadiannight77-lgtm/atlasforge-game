#!/usr/bin/env bash
# Local direct fallback when Gradle cannot resolve AGP. Requires checked official
# SDK/platform 35, build-tools 35.0.0 and Kotlin 2.0.21 compiler jars.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
: "${ANDROID_HOME:?set ANDROID_HOME}"
: "${PRISM_KOTLIN_DIR:?set PRISM_KOTLIN_DIR}"
: "${PRISM_KEYSTORE:?set PRISM_KEYSTORE}"
: "${PRISM_KEYSTORE_PASS_FILE:?set PRISM_KEYSTORE_PASS_FILE}"
SDK="$ANDROID_HOME/platforms/android-35/android.jar"
BT="$ANDROID_HOME/build-tools/35.0.0"
K="$PRISM_KOTLIN_DIR"
OUT="${1:-$ROOT/android/AtlasForge-Prism-Android.apk}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/assets" "$WORK/dex" "$WORK/classes" "$(dirname "$OUT")"
# Static game assets only, never a development workspace or signing material.
cp -a "$ROOT/arcade" "$WORK/assets/arcade"
if [[ -n "${PRISM_CLASSES_DIR:-}" ]]; then
  cp -a "$PRISM_CLASSES_DIR/." "$WORK/classes/"
else
  java -Xmx1024m -cp "$K/*" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler \
    -no-stdlib -no-reflect -jvm-target 17 \
    -classpath "$SDK:$K/kotlin-stdlib-2.0.21.jar:$K/annotations-13.0.jar" \
    -d "$WORK/classes" "$ROOT/android/app/src/main/java/com/atlasforge/prism/MainActivity.kt"
fi
(cd "$WORK/classes" && zip -q -r "$WORK/classes.jar" .)
"$BT/d8" --min-api 24 --lib "$SDK" --release --output "$WORK/dex" \
  "$WORK/classes.jar" "$K/kotlin-stdlib-2.0.21.jar"
"$BT/aapt2" compile --dir "$ROOT/android/app/src/main/res" -o "$WORK/resources.zip"
"$BT/aapt2" link -I "$SDK" --manifest "$ROOT/android/app/src/main/AndroidManifest.xml" \
  --min-sdk-version 24 --target-sdk-version 35 --version-code 10000 --version-name 1.0.0 \
  --compile-sdk-version-code 35 --compile-sdk-version-name 15 \
  -A "$WORK/assets" -o "$WORK/unsigned.apk" "$WORK/resources.zip"
zip -q -j -0 "$WORK/unsigned.apk" "$WORK/dex/"*.dex
"$BT/zipalign" -f -P 16 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign --ks "$PRISM_KEYSTORE" --ks-key-alias atlasforge-prism \
  --ks-pass "file:$PRISM_KEYSTORE_PASS_FILE" \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$WORK/release.apk" "$WORK/aligned.apk"
"$BT/apksigner" verify --verbose --print-certs "$WORK/release.apk"
"$BT/zipalign" -c -P 16 4 "$WORK/release.apk"
mv -f "$WORK/release.apk" "$OUT"
"$BT/aapt2" dump badging "$OUT" | head -22
sha256sum "$OUT"
