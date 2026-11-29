/* SPDX-License-Identifier: MIT */
/*
 * ネイティブ版 (静的ライブラリ・実行ファイル) だけで要るスタブ。NP2kai 5939e0c6 の sse2.c は USE_SSE2 無しの側に
 * SSE2_PSxx{W,D,Q}imm のスタブを持たないが、inst_table.c (USE_MMX) は参照する。
 * wasm のリンカは通してしまうが、ld は落ちる。ほかのスタブと同じく #UD にする。
 * (NP2kai 本体へのパッチにしないのは、パッチ集合が変わるとステートセーブの互換 ID が変わるため)
 */
#include <compiler.h>
#include <ia32/cpu.h>

void SSE2_PSxxWimm(void) { EXCEPTION(UD_EXCEPTION, 0); }
void SSE2_PSxxDimm(void) { EXCEPTION(UD_EXCEPTION, 0); }
void SSE2_PSxxQimm(void) { EXCEPTION(UD_EXCEPTION, 0); }
