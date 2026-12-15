#!/bin/bash
# setup_pmd_player.sh — .M (PMD) の再生に使う pmd-hle の「鳴らすだけの wasm」を web/assets/pmd-hle/ に置く。
#
# pmd-hle (msonrm/pmd-hle、非公開) は自作の 8086 + HLE-DOS の上で本物の PMD86.COM を動かし、fmgen で音を
# 作るエンジン。QuuBee はその再生専用ビルド (make player = pmd-player.js / pmd-player.wasm) と、
# pmd-hle 自作の演奏プログラム PMDPLAY.COM を配る。**リポジトリには入れない** (.gitignore。np2kai_core と
# 同じく手元でビルドして deploy.sh が dist/ に同梱する。2026-12-11 に決めた方針)。
#
# 使い方:
#   bash tools/setup_pmd_player.sh [pmd-hle のチェックアウト]      # 既定は ../pmd-hle
# 前提: Emscripten (emcc) と、pmd-hle の build/drivers/PMDPLAY.COM (無ければ `make drivers` を試す)。
#
# ビルドは PIN のコミット (以降) で行う。HEAD が PIN を含まなければ止まる。PIN と違えば警告だけ出す。
# 作ったファイルのコミットと SHA-256 は web/assets/pmd-hle/BUILD_INFO.txt に残す。
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PMD_HLE="${1:-$ROOT/../pmd-hle}"
PIN=ce0640e6337048cb594886dbe4b64ca5bfbcd34d   # pmd-hle: 鳴らすだけの wasm (make player) を足したコミット (PR #5)
OUT="$ROOT/web/assets/pmd-hle"

[ -d "$PMD_HLE/.git" ] || { echo "pmd-hle が見つかりません: $PMD_HLE (引数で場所を渡してください)" >&2; exit 1; }
HEAD="$(git -C "$PMD_HLE" rev-parse HEAD)"
if ! git -C "$PMD_HLE" merge-base --is-ancestor "$PIN" HEAD 2>/dev/null; then
    echo "pmd-hle の HEAD ($HEAD) が $PIN を含みません。git fetch して $PIN 以降を checkout してください。" >&2
    exit 1
fi
case "$HEAD" in "$PIN"*) ;; *) echo "注意: pmd-hle の HEAD は $PIN ではなく ${HEAD:0:8} です (そのままビルドします)。" ;; esac

make -C "$PMD_HLE" player
if [ ! -f "$PMD_HLE/build/drivers/PMDPLAY.COM" ]; then
    echo "PMDPLAY.COM が無いので make drivers を実行します..."
    make -C "$PMD_HLE" drivers
fi

mkdir -p "$OUT"
cp -f "$PMD_HLE/build/player/pmd-player.js"   "$OUT/pmd-player.js"
cp -f "$PMD_HLE/build/player/pmd-player.wasm" "$OUT/pmd-player.wasm"
cp -f "$PMD_HLE/build/drivers/PMDPLAY.COM"    "$OUT/PMDPLAY.COM"
# 配る wasm に入る部品の条件を一緒に置く (CREDITS.md から指す)。pmd-hle 自作部分の MIT と、
# fmgen 008 の readme (改変せず添付するのが cisc 氏の条件) と改変の一覧 (改変の明示も条件)。
cp -f "$PMD_HLE/LICENSE"                                  "$OUT/LICENSE.txt"
cp -f "$PMD_HLE/third_party/fmgen/readme.txt"             "$OUT/fmgen-readme.txt"
cp -f "$PMD_HLE/third_party/fmgen/PMD-HLE-CHANGES.txt"    "$OUT/PMD-HLE-CHANGES.txt"

# PMD86.COM は QuuBee が自分でビルドしたもの (web/assets/pmd/) を使う。pmd-hle の docs/build.md の
# ハッシュと同じであることを確かめる (違えば pmd-hle の答え合わせと別物を鳴らしていることになる)。
want=704a40c518032b5758d76db79772dba9c79e2c2d05eda4a22fd340a46d7a43f0
have="$(sha256sum "$ROOT/web/assets/pmd/PMD86.COM" | cut -d' ' -f1)"
[ "$have" = "$want" ] || echo "注意: web/assets/pmd/PMD86.COM の SHA-256 が期待値と違います ($have)" >&2

{
    echo "pmd-hle commit: $HEAD"
    echo "built: $(date -u +%Y-%m-%dT%H:%M:%SZ)  emcc: $(emcc --version 2>/dev/null | head -1 || echo '?')"
    (cd "$OUT" && sha256sum pmd-player.js pmd-player.wasm PMDPLAY.COM LICENSE.txt fmgen-readme.txt PMD-HLE-CHANGES.txt)
} > "$OUT/BUILD_INFO.txt"
cat "$OUT/BUILD_INFO.txt"
echo "OK: $OUT"
