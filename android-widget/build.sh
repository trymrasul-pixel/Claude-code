#!/usr/bin/env bash
# Сборка APK без Android Studio.
# Нужны: aapt2, dalvik-exchange (dx), zipalign, apksigner (apt), JDK,
# и android-all.jar от Robolectric (Android 14, API 34) — вместо android.jar.
set -euo pipefail
cd "$(dirname "$0")"

TOOLS="${TOOLS:-$HOME/.cache/kestesi-sdk}"
AV=14-robolectric-10818077
ANDROID_ALL="$TOOLS/android-all-$AV.jar"
FRAMEWORK="$TOOLS/framework-res.zip"
KEYSTORE="${KEYSTORE:-$TOOLS/kestesi.keystore}"
OUT=build

mkdir -p "$TOOLS"
if [ ! -f "$ANDROID_ALL" ]; then
  curl -fsSL -o "$ANDROID_ALL" \
    "https://repo1.maven.org/maven2/org/robolectric/android-all/$AV/android-all-$AV.jar"
fi
if [ ! -f "$FRAMEWORK" ]; then
  tmp=$(mktemp -d); (cd "$tmp" && unzip -q "$ANDROID_ALL" resources.arsc AndroidManifest.xml && zip -q -0 "$FRAMEWORK" resources.arsc AndroidManifest.xml); rm -rf "$tmp"
fi
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -keystore "$KEYSTORE" -storepass kestesi -keypass kestesi \
    -alias kestesi -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Sabak Kestesi" >/dev/null 2>&1
fi

rm -rf "$OUT"; mkdir -p "$OUT/gen" "$OUT/classes"

# 1. Ресурсы
aapt2 compile --dir res -o "$OUT/res.zip"
aapt2 link -I "$FRAMEWORK" --manifest AndroidManifest.xml \
  --min-sdk-version 26 --target-sdk-version 34 \
  --version-code 5 --version-name 3.2 -A assets \
  --java "$OUT/gen" -o "$OUT/unaligned.apk" "$OUT/res.zip"

# 2. Java → class → dex
javac -nowarn --release 8 -encoding UTF-8 -cp "$ANDROID_ALL:libs/zxing-core-3.3.3.jar" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v -e 'warning: \[options\]' -e '^[0-9]* warning' | tee "$OUT/javac.log" || true
[ -f "$OUT/classes/kz/kestesi/widget/ScheduleWidget.class" ]
dalvik-exchange --dex --min-sdk-version=26 --output="$OUT/classes.dex" "$OUT/classes" libs/zxing-core-3.3.3.jar
(cd "$OUT" && zip -q -j unaligned.apk classes.dex)

# 3. Выравнивание и подпись
zipalign -f -p 4 "$OUT/unaligned.apk" "$OUT/aligned.apk"
apksigner sign --ks "$KEYSTORE" --ks-pass pass:kestesi --key-pass pass:kestesi \
  --out "$OUT/SabakKestesi.apk" "$OUT/aligned.apk"
apksigner verify --print-certs "$OUT/SabakKestesi.apk" | head -1
ls -la "$OUT/SabakKestesi.apk"
