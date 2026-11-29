#!/bin/bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Emscripten は 3.1.69 を前提にしている (apt 版)。手順書 (2026-09 の調査) によれば 6.0 系では
# NP2kai 5939e0c6 の cbus/boardlol.c が incompatible-pointer でエラーになる。違う版でも止めはしない。
EMCC_WANT="3.1.69"
EMCC_HAVE="$(emcc --version 2>/dev/null | head -1 | grep -oE '[0-9]+\.[0-9]+\.[0-9]+' | head -1 || true)"
if [ "$EMCC_HAVE" != "$EMCC_WANT" ]; then
    echo "WARNING: emcc ${EMCC_HAVE:-not found} (想定は $EMCC_WANT)。ビルドや挙動が変わる可能性があります。" >&2
fi

# パッチの適用と native/qb_build_id.h の生成 (ネイティブ版と共通の下ごしらえ)
bash tools/prepare_core.sh

# --clean で再configure
if [[ "${1:-}" == "--clean" ]]; then
    rm -rf build/wasm
fi

# Makefileがなければconfigureから実行
if [ ! -f build/wasm/Makefile ]; then
    emcmake cmake -S native -B build/wasm
fi

emmake make -C build/wasm -j"$(nproc)"

mkdir -p web
cp build/wasm/np2kai_core.js   web/
cp build/wasm/np2kai_core.wasm web/

echo "Build OK → web/np2kai_core.{js,wasm}"
echo "Run: emrun --no_browser --port 8080 web/index.html"
