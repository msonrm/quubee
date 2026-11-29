#!/bin/bash
# コアを焼く前の下ごしらえ (ブラウザ版 emscripten/build.sh とネイティブ版 (iPad の CI 等) で共通)。
#   1. NP2kai サブモジュールへ QuuBee 固有のパッチ (tools/np2kai_patches/*.patch) を per-patch 冪等で当てる
#   2. native/qb_build_id.h (ステートセーブの互換識別子と QuuBee の版) を生成する
# 使い方: bash tools/prepare_core.sh   (何度呼んでもよい)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# 詳細は tools/np2kai_patches/README.md を参照。
echo "Applying NP2kai patches..."
for p in tools/np2kai_patches/*.patch; do
    [ -f "$p" ] || continue
    if (cd core/np2kai && git apply --reverse --check "../../$p") 2>/dev/null; then
        echo "  skip (already applied): $(basename "$p")"
    elif (cd core/np2kai && git apply --check "../../$p") 2>/dev/null; then
        (cd core/np2kai && git apply "../../$p")
        echo "  applied: $(basename "$p")"
    else
        # 正典の再現経路。パッチが当たらないまま続行すると、その修正を欠いた
        # バイナリが黙って出来てしまう (例: RTC Y2K クランプ漏れ)。必ず hard fail させる。
        echo "  ERROR: cannot apply (conflict?): $(basename "$p")" >&2
        echo "  → core/np2kai が想定 base からズレています。サブモジュールを確認してください。" >&2
        exit 1
    fi
done

# ステートセーブの互換識別子 (フェーズ 2)。NP2kai の statsave は構造体をそのまま書くので、NP2kai の
# コミットかパッチ一式が変われば古いセーブは読めない (読めても誤読しうる)。その組を識別子にして
# セーブのヘッダに書き、合わないセーブは読み込み前に断る。QB_BUILD_REV は表示・調査用の QuuBee の版。
# 中身が変わったときだけ書き換える (毎回書くと bridge.c が毎回再コンパイルされる)。
NP2_COMMIT="$(git -C core/np2kai rev-parse HEAD 2>/dev/null || echo unknown)"
# macOS (iPad 版の CI) には sha256sum が無く shasum -a 256 になる。出力の 16 進は同じ
if command -v sha256sum >/dev/null 2>&1; then SHA256="sha256sum"; else SHA256="shasum -a 256"; fi
PATCH_HASH="$(cat tools/np2kai_patches/*.patch | $SHA256 | cut -c1-16)"
QB_REV="$(git rev-parse --short=12 HEAD 2>/dev/null || echo unknown)$(git diff --quiet HEAD -- native web tools/np2kai_patches 2>/dev/null || echo -dirty)"
BUILD_ID_NEW="$(printf '/* 生成物 (tools/prepare_core.sh)。コミットしない */\n#define QB_NP2KAI_COMPAT_ID \"np2kai-%s+p%s\"\n#define QB_BUILD_REV \"%s\"\n' "${NP2_COMMIT:0:12}" "$PATCH_HASH" "$QB_REV")"
if [ "$(cat native/qb_build_id.h 2>/dev/null)" != "$BUILD_ID_NEW" ]; then
    printf '%s\n' "$BUILD_ID_NEW" > native/qb_build_id.h
fi
