#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
html=${1:?Passe o HTML gerado pelo build da Academy.}
output=${2:?Passe o caminho do APK de saída.}
tools=${ACADEMY_ANDROID_BUILD_TOOLS:-${ANDROID_HOME:-}/build-tools/35.0.0}
jar=${ACADEMY_ANDROID_JAR:-${ANDROID_HOME:-}/platforms/android-35/android.jar}
key=${ACADEMY_ANDROID_KEYSTORE:?Configure o caminho do keystore.}
: "${ACADEMY_ANDROID_SIGN_PASSWORD:?Configure a senha do keystore.}"
export ACADEMY_ANDROID_SIGN_PASSWORD
alias=${ACADEMY_ANDROID_KEY_ALIAS:-academy}
build=$(mktemp -d)
trap 'rm -rf "$build"' EXIT

mkdir -p "$build"/{assets,classes,dex} "$(dirname "$output")"
cp "$root/android/app/assets/native-export.js" "$build/assets/"
python3 - "$html" "$build/assets/index.html" <<'PY'
from pathlib import Path
import sys
source = Path(sys.argv[1]).read_text(encoding="utf8")
if source.count("</head>") != 1:
    raise SystemExit("A origem precisa ser um HTML da Academy.")
Path(sys.argv[2]).write_text(
    source.replace("</head>", '<script defer src="/native-export.js"></script>\n</head>', 1), encoding="utf8"
)
PY

"$tools/aapt2" compile --dir "$root/android/app/res" -o "$build/resources.zip"
link_flags=()
if [[ ${ACADEMY_ANDROID_DEBUG:-0} == 1 ]]; then link_flags+=(--debug-mode); fi
"$tools/aapt2" link "${link_flags[@]}" -I "$jar" --manifest "$root/android/app/AndroidManifest.xml" \
    -A "$build/assets" -o "$build/package.apk" "$build/resources.zip"

mapfile -d '' java_sources < <(find "$root/android/app/src" -name '*.java' -print0)
if [[ -n ${ACADEMY_ECJ_JAR:-} ]]; then
    java -jar "$ACADEMY_ECJ_JAR" -nowarn -source 8 -target 8 -encoding UTF-8 \
        -classpath "$jar" -d "$build/classes" "${java_sources[@]}"
else
    javac -encoding UTF-8 -source 8 -target 8 -classpath "$jar" -d "$build/classes" "${java_sources[@]}"
fi
mapfile -d '' classes < <(find "$build/classes" -name '*.class' -print0)
"$tools/d8" --lib "$jar" --min-api 26 --output "$build/dex" "${classes[@]}"
python3 - "$build/package.apk" "$build/dex/classes.dex" <<'PY'
import sys
from zipfile import ZipFile, ZIP_DEFLATED
with ZipFile(sys.argv[1], "a", compression=ZIP_DEFLATED) as archive:
    archive.write(sys.argv[2], "classes.dex")
PY
"$tools/zipalign" -P 16 -f 4 "$build/package.apk" "$build/aligned.apk"
"$tools/apksigner" sign --ks "$key" --ks-key-alias "$alias" \
    --ks-pass env:ACADEMY_ANDROID_SIGN_PASSWORD --out "$output" "$build/aligned.apk"
"$tools/zipalign" -c -P 16 4 "$output"
"$tools/apksigner" verify --print-certs "$output"
rm -f "$output.idsig"
