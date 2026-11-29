#!/bin/bash
# コアをネイティブの静的ライブラリに焼き、tools/native_smoke/main.c をリンクして走らせる。
# iPad 版と同じ「静的ライブラリ + bridge.h」の形を Linux で確かめる (SDL 不要)。
#   bash tools/native_smoke/run.sh        # 結果の行と終了コード 0/1
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
BUILD="${BUILD:-build/host}"
bash tools/prepare_core.sh > /dev/null
[ -f "$BUILD/Makefile" ] || cmake -S native -B "$BUILD" -DCMAKE_BUILD_TYPE=Release > /dev/null
if ! make -C "$BUILD" -j"$(nproc)" > "$BUILD/make.log" 2>&1; then
    grep -E "error" "$BUILD/make.log" | head -40 >&2; echo "ビルド失敗 ($BUILD/make.log)" >&2; exit 1
fi
SMOKE="$BUILD/native_smoke"
${CC:-cc} -O2 -fsigned-char -Inative -c tools/native_smoke/main.c -o "$BUILD/native_smoke.o"
# fmgen が C++ なのでリンクは C++ で
${CXX:-c++} "$BUILD/native_smoke.o" "$BUILD/libnp2kai_core.a" -lm -lpthread -o "$SMOKE"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/data" "$WORK/run"
cp web/assets/font.bmp "$WORK/data/FONT.BMP"
cp web/assets/loader.d88 "$WORK/loader.d88"
"$SMOKE" "$WORK/data" "$WORK/run" "$WORK/loader.d88" 2>/dev/null
