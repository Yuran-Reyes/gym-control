#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
: "${ANDROID_JAR:?Set ANDROID_JAR to an Android platform jar}"
: "${ANDROID_BUILD_TOOLS:?Set ANDROID_BUILD_TOOLS to the build tools directory}"
output_dir="$(realpath -m "${1:-build}")"
temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT
mkdir -p "$output_dir" "$temp_dir/classes" "$temp_dir/dex" "$temp_dir/tests"

javac --release 8 -d "$temp_dir/tests" src/cr/gymduo/YodaWeight.java test/YodaWeightTest.java
java -cp "$temp_dir/tests" cr.gymduo.YodaWeightTest

"$ANDROID_BUILD_TOOLS/aapt2" compile --dir res -o "$temp_dir/resources.zip"
"$ANDROID_BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest AndroidManifest.xml \
  -o "$temp_dir/base.apk" "$temp_dir/resources.zip"
javac --release 8 -cp "$ANDROID_JAR" -d "$temp_dir/classes" src/cr/gymduo/*.java
jar cf "$temp_dir/classes.jar" -C "$temp_dir/classes" .
"$ANDROID_BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$temp_dir/dex" "$temp_dir/classes.jar"
zip -jq "$temp_dir/base.apk" "$temp_dir/dex/classes.dex"
"$ANDROID_BUILD_TOOLS/zipalign" -f 4 "$temp_dir/base.apk" "$output_dir/gym-control-duo-unsigned.apk"
