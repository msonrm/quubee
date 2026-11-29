#!/usr/bin/env node
// csi_rawdigit_test.js — エスケープシーケンスの数を「文字の数字」ではなく 00h〜09h の生バイトで
// 送るソフトの回帰 (2026-11-29)。
//
// PC98PLAYER 261105 の修正からの取り込み: 実機の CON は CSI の数字を下位 4 ビットで読むので、
// "ESC [ 3" + 07h + "m" は ESC[37m (白) と同じに効く。QuuBee の tty は '0'〜'9' しか数字と見ず、
// 生バイトの数字が来ると終端文字と誤認していた (「m」が文字として残る・色が変わらない・位置がずれる)。
//
// RAWDIG.COM が AH=09h で次を出し、テキスト VRAM の文字と属性 (0xA2000) を検める:
//   ESC[2J                         画面クリア
//   ESC [ '3' 03h m  'A'           文字の数字 + 生の数字が混ざる → 33 = 黄 (0xC1)
//   ESC [ 03h 02h m  'B'           全部が生の数字 → 32 = 緑 (0x81)
//   ESC [ 01h 00h ; 02h 00h H 'C'  カーソル位置 10 行 20 桁 (1 起点) → VRAM の 9 行 19 桁
//   ESC [ m  'D'                   リセット (0xE1)。生バイト対応で普通の SGR が壊れていないこと
// 使い方: node tools/csi_rawdigit_test.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Machine } = require('./lib/machine');

let pass = 0, fail = 0;
function chk(ok, msg) { console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${msg}`); ok ? pass++ : fail++; }

const ESC = 0x1b;
const MSG = [
    ESC, 0x5b, 0x32, 0x4a,                                   // ESC[2J
    ESC, 0x5b, 0x33, 0x03, 0x6d, 0x41,                       // ESC [ '3' 03h m 'A'
    ESC, 0x5b, 0x03, 0x02, 0x6d, 0x42,                       // ESC [ 03h 02h m 'B'
    ESC, 0x5b, 0x01, 0x00, 0x3b, 0x02, 0x00, 0x48, 0x43,     // ESC [ 01h 00h ; 02h 00h H 'C'
    ESC, 0x5b, 0x6d, 0x44,                                   // ESC[m 'D'
    0x24,                                                    // '$'
];
// org 100h / mov ah,09 / mov dx,010Ch / int 21h / mov ax,4C00h / int 21h / msg:
const CODE = [0xB4, 0x09, 0xBA, 0x0C, 0x01, 0xCD, 0x21, 0xB8, 0x00, 0x4C, 0xCD, 0x21];
const COM = Buffer.from([...CODE, ...MSG]);

(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csiraw_'));
    fs.writeFileSync(path.join(dir, 'RAWDIG.COM'), COM);
    fs.writeFileSync(path.join(dir, 'T.BAT'), 'RAWDIG\r\n');
    const m = await Machine.boot({ dir, bat: 'T.BAT' });
    m.runUntil((mm) => mm.batchDone(), 1500);
    m.runFrames(10);

    const cell = (r, c) => {
        const a = 0xA0000 + (r * 80 + c) * 2;
        return { ch: m._fn.peek8(m.h, a), attr: m._fn.peek8(m.h, a + 0x2000) };
    };
    const hex = (v) => '0x' + v.toString(16).toUpperCase().padStart(2, '0');
    const row0 = m.textVram(1)[0];

    const a = cell(0, 0), b = cell(0, 1);
    chk(a.ch === 0x41 && a.attr === 0xC1, `'3' + 03h → 33 (黄): 0 行 0 桁 = '${String.fromCharCode(a.ch)}' ${hex(a.attr)} (期待 'A' 0xC1)`);
    chk(b.ch === 0x42 && b.attr === 0x81, `03h 02h → 32 (緑): 0 行 1 桁 = '${String.fromCharCode(b.ch)}' ${hex(b.attr)} (期待 'B' 0x81)`);
    chk(!/m/.test(row0), `「m」が文字として残っていない (0 行目 = "${row0}")`);
    const c = cell(9, 19), d = cell(9, 20);
    chk(c.ch === 0x43, `ESC [ 01h 00h ; 02h 00h H → 10 行 20 桁: 9 行 19 桁 = '${String.fromCharCode(c.ch)}' (期待 'C')`);
    chk(d.ch === 0x44 && d.attr === 0xE1, `ESC[m は従来どおりリセット: 9 行 20 桁 = '${String.fromCharCode(d.ch)}' ${hex(d.attr)} (期待 'D' 0xE1)`);

    console.log(`\n${fail === 0 ? 'OK' : 'NG'} — PASS ${pass} / FAIL ${fail}`);
    process.exit(fail === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
