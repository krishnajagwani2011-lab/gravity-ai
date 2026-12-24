#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
BUILD_DIR="$ANDROID_DIR/build"
SDK_DIR="${ANDROID_HOME:-/opt/android-sdk}"
BUILD_TOOLS="$SDK_DIR/build-tools/35.0.0"
PLATFORM_JAR="$SDK_DIR/platforms/android-35/android.jar"

rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR/gen" "$BUILD_DIR/obj" "$BUILD_DIR/dex" "$BUILD_DIR/assets/www" "$BUILD_DIR/apk"

# 1. Stage offline web bundle into assets/www
cp "$ROOT_DIR/index.html" "$ROOT_DIR/manifest.json" "$ROOT_DIR/sw.js" "$BUILD_DIR/assets/www/"
cp -r "$ROOT_DIR/css" "$ROOT_DIR/js" "$ROOT_DIR/icons" "$BUILD_DIR/assets/www/"

# 2. Compile & link resources with aapt2
"$BUILD_TOOLS/aapt2" compile --dir "$ANDROID_DIR/src/main/res" -o "$BUILD_DIR/compiled_res.zip"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD_DIR/apk/unsigned.apk" \
  -I "$PLATFORM_JAR" \
  --manifest "$ANDROID_DIR/src/main/AndroidManifest.xml" \
  --java "$BUILD_DIR/gen" \
  -A "$BUILD_DIR/assets" \
  --auto-add-overlay \
  "$BUILD_DIR/compiled_res.zip"

# 3. Compile Java sources
javac --release 11 \
  -cp "$PLATFORM_JAR" \
  -d "$BUILD_DIR/obj" \
  "$ANDROID_DIR/src/main/java/com/gravityai/app/MainActivity.java" \
  "$BUILD_DIR/gen/com/gravityai/app/R.java"

# 4. Convert class files to DEX
"$BUILD_TOOLS/d8" --min-api 24 --output "$BUILD_DIR/dex" \
  --lib "$PLATFORM_JAR" \
  $(find "$BUILD_DIR/obj" -name '*.class')

# 5. Add classes.dex to APK (using Python zipfile so zip binary isn't required)
python3 -c "
import zipfile
with zipfile.ZipFile('$BUILD_DIR/apk/unsigned.apk', 'a', compression=zipfile.ZIP_DEFLATED) as z:
    z.write('$BUILD_DIR/dex/classes.dex', 'classes.dex')
"

# 6. Align APK
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD_DIR/apk/unsigned.apk" "$BUILD_DIR/apk/aligned.apk"

# 7. Sign APK with ephemeral or provided keystore
KEYSTORE="${GRAVITY_KEYSTORE:-$BUILD_DIR/release-debug.keystore}"
KS_PASS="${GRAVITY_KEYSTORE_PASS:-$(python3 -c 'import secrets; print(secrets.token_urlsafe(18))')}"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass "$KS_PASS" \
    -keypass "$KS_PASS" \
    -alias gravity \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Gravity AI, OU=Dev, O=GravityAI, L=IN, S=IN, C=IN" >/dev/null 2>&1
fi

OUT_APK="$BUILD_DIR/GravityAI-v1.0.0.apk"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$KEYSTORE" \
  --ks-pass "pass:$KS_PASS" \
  --key-pass "pass:$KS_PASS" \
  --ks-key-alias gravity \
  --out "$OUT_APK" \
  "$BUILD_DIR/apk/aligned.apk"

"$BUILD_TOOLS/apksigner" verify --verbose "$OUT_APK"
ls -lh "$OUT_APK"
