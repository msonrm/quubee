#!/usr/bin/env node
// text_ssl_carry_test.js — テキスト画面のスムーズスクロールと画面分割の境目 (patch 14、2026-12-02)。
//
// NP21/W rev106 の「特定条件下のテキスト画面スクロールがおかしかったのを修正」の取り込み。
// CRTC のスムーズスクロール (SSL = 表示開始を何ラスタずらすか、SUR = 0 で画面の上から効く) が
// 掛かっている最中に GDC の画面分割 (SCROLL パラメータの 2 番目の領域) へ切り替わると、
// 実機では切り替わった時点の文字行内の位相 + SSL が 1 文字行を超えたぶんだけ次の領域の
// 開始アドレスが繰り上がる。旧版はこの繰り上がりを持たず、2 番目の領域が 1 行ずれて見えた。
//
// SSLCAR.COM (ソースは下) が次を作り、テキスト面の色の帯を縦にたどって検める:
//   テキスト VRAM 行 r = 空白 + 反転 + 色 (r % 7) + 1 → 行ごとに色の付いた帯
//   CRTC SSL = 4・SUR = 0・SDR = 24 / GDC 領域 1 = 0 行目から 142 ラスタ・領域 2 = 16 行目から
//   表示: 行 0 は 4 ラスタずれて 12 ラスタ、行 1〜8 は 16 ラスタずつ、行 9 は 2 ラスタで領域 2 へ。
//   切り替わりの位相 14 + SSL 4 = 18 ≥ 16 → 繰り上がり 1 → 領域 2 は 16 行目ではなく 17 行目から。
//   期待: 帯の 145 ラスタ目 = 行 17 の色 (= 行 3 と同じ色 4)。旧版は行 16 の色 (= 行 9 と同じ色 3)。
//
// 使い方: node tools/text_ssl_carry_test.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Machine } = require('./lib/machine');

// 告知の期間中はパッチが tools/np2kai_patches/pending/ にあり、ビルドに入っていない → SKIP
if (!fs.existsSync(path.join(__dirname, 'np2kai_patches', '14_text_ssl_scroll_carry.patch'))) {
    console.log('SKIP — 14_text_ssl_scroll_carry.patch は pending (有効化前)'); process.exit(0);
}

let pass = 0, fail = 0;
function chk(ok, msg) { console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${msg}`); ok ? pass++ : fail++; }

// nasm -f bin (cpu 386, org 100h):
//   テキスト VRAM 0〜31 行を空白で埋め、属性 = ((r % 7) + 1) << 5 | RV | ST
//   out 76h,4 (SSL) / out 78h,0 (SUR) / out 7Ah,24 (SDR)
//   out 62h,70h (SCROLL) + 60h へ SAD1=0, LEN1=142<<4, SAD2=1280, LEN2=400<<4 / jmp $
const COM = Buffer.from([
    0xb8, 0x00, 0xa0, 0x8e, 0xc0, 0x31, 0xff, 0xb9, 0x00, 0x0a, 0xb8, 0x20, 0x00, 0xf3, 0xab, 0xb8,
    0x00, 0xa2, 0x8e, 0xc0, 0x31, 0xff, 0x31, 0xdb, 0x89, 0xd8, 0xb1, 0x07, 0xf6, 0xf1, 0x88, 0xe0,
    0xfe, 0xc0, 0xc0, 0xe0, 0x05, 0x0c, 0x05, 0xb9, 0x50, 0x00, 0x26, 0x88, 0x05, 0x83, 0xc7, 0x02,
    0xe2, 0xf8, 0x43, 0x83, 0xfb, 0x20, 0x72, 0xe0, 0xb0, 0x04, 0xe6, 0x76, 0x30, 0xc0, 0xe6, 0x78,
    0xb0, 0x18, 0xe6, 0x7a, 0xb0, 0x70, 0xe6, 0x62, 0x30, 0xc0, 0xe6, 0x60, 0xe6, 0x60, 0xb0, 0xe0,
    0xe6, 0x60, 0xb0, 0x08, 0xe6, 0x60, 0x30, 0xc0, 0xe6, 0x60, 0xb0, 0x05, 0xe6, 0x60, 0x30, 0xc0,
    0xe6, 0x60, 0xb0, 0x19, 0xe6, 0x60, 0xeb, 0xfe,
]);

(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sslcar_'));
    fs.writeFileSync(path.join(dir, 'SSLCAR.COM'), COM);
    fs.writeFileSync(path.join(dir, 'T.BAT'), 'SSLCAR\r\n');
    const m = await Machine.boot({ dir, bat: 'T.BAT' });
    m.runFrames(120);

    const { ptr, w, h } = m.framebuffer();
    const x = 79 * 8 + 4;   // 最終桁 (カーソルが来にくい)
    const px = (y) => m.M.HEAPU16[(ptr >> 1) + y * w + x];
    // 帯の先頭 = 最初に黒以外になるラスタ
    let top = -1;
    for (let y = 0; y < h; y++) if (px(y) !== 0) { top = y; break; }
    // 色の帯の並び (診断用)
    const runs = [];
    for (let y = Math.max(top, 0); y < Math.min(h, top + 200); y++) {
        const v = px(y);
        if (runs.length && runs[runs.length - 1].v === v) runs[runs.length - 1].n++;
        else runs.push({ v, n: 1 });
    }
    console.log(`  帯 (上から 200 ラスタ): ${runs.map((r) => `${r.v.toString(16)}x${r.n}`).join(' ')}`);

    chk(top >= 0, `テキスト面の帯が描かれている (先頭 ${top})`);
    const row3 = px(top + 12 + 16 * 2 + 5);   // 行 3 の色 = 4
    const row9 = px(top + 141);               // 行 9 の色 = 3 (領域 1 の最後の 2 ラスタ)
    const at145 = px(top + 145);              // 領域 2 の先頭
    chk(row3 !== row9, `行 3 と行 9 の色が見分けられる (${row3.toString(16)} / ${row9.toString(16)})`);
    chk(at145 === row3, `領域 2 は繰り上がって 17 行目から: 145 ラスタ目 = ${at145.toString(16)} (期待 = 行 3 と同色 ${row3.toString(16)}、旧版は行 9 と同色 ${row9.toString(16)})`);
    // 繰り上がりは領域 2 の先頭だけに効く: 17 行目の残り 14 ラスタの後は 18 行目
    const at157 = px(top + 157);
    const row4 = px(top + 12 + 16 * 3 + 5);   // 行 4 の色 = 5 = 行 18
    chk(at157 === row4, `その次は 18 行目: 157 ラスタ目 = ${at157.toString(16)} (期待 ${row4.toString(16)})`);

    console.log(`\n${fail === 0 ? 'OK' : 'NG'} — PASS ${pass} / FAIL ${fail}`);
    process.exit(fail === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
