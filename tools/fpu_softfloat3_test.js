#!/usr/bin/env node
// fpu_softfloat3_test.js — x87 の FSCALE と F2XM1 (patch 16、2026-12-02)。
//
// NP21/W rev105 の「FSCALE等の命令実装ミス修正」の取り込み (rev107 時点の fpemul_softfloat3.cpp)。
// 旧版は FSCALE で ST(1) を整数に切り捨てずに 2 のべき乗を掛けていた (3 * 2^1.5 = 8.49 になる。実機は
// 2^trunc(1.5) = 2 倍で 6)。F2XM1 は host の double で pow(2, x) - 1 を計算するため、微小な x では
// 引き算で桁が落ちていた (x = 2^-40 で相対誤差 1e-4 程度)。
//
// FPUCHK.COM (ソースは下) が結果を 3 つの double でテキスト VRAM の 10 行目へ写し、それを検める:
//   FSCALE  3.0, ST1 = 1.5   → 6.0
//   FSCALE  3.0, ST1 = -1.5  → 1.5 (切り捨ては 0 方向 = -1)
//   F2XM1   2^-40            → expm1(ln2 * 2^-40) (相対誤差 1e-12 以内)
// 使い方: node tools/fpu_softfloat3_test.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Machine } = require('./lib/machine');

// 告知の期間中はパッチが tools/np2kai_patches/pending/ にあり、ビルドに入っていない → SKIP
if (!fs.existsSync(path.join(__dirname, 'np2kai_patches', '16_fpu_softfloat3_fixes.patch'))) {
    console.log('SKIP — 16_fpu_softfloat3_fixes.patch は pending (有効化前)'); process.exit(0);
}

let pass = 0, fail = 0;
function chk(ok, msg) { console.log(`  ${ok ? 'PASS' : 'FAIL'}: ${msg}`); ok ? pass++ : fail++; }

// nasm -f bin (cpu 386, org 100h):
//   finit / fld [1.5] / fld [3.0] / fscale / fstp qword [r1] / fstp st0
//   fld [-1.5] / fld [3.0] / fscale / fstp qword [r2] / fstp st0
//   fld qword [2^-40] / f2xm1 / fstp qword [r3]
//   es = A000h / di = 10 * 160 / si = r1 / cx = 24 / rep movsb / jmp $
const COM = Buffer.from([
    0x9b, 0xdb, 0xe3, 0xd9, 0x06, 0x3f, 0x01, 0xd9, 0x06, 0x43, 0x01, 0xd9, 0xfd, 0xdd, 0x1e, 0x53,
    0x01, 0xdd, 0xd8, 0xd9, 0x06, 0x47, 0x01, 0xd9, 0x06, 0x43, 0x01, 0xd9, 0xfd, 0xdd, 0x1e, 0x5b,
    0x01, 0xdd, 0xd8, 0xdd, 0x06, 0x4b, 0x01, 0xd9, 0xf0, 0xdd, 0x1e, 0x63, 0x01, 0xb8, 0x00, 0xa0,
    0x8e, 0xc0, 0xbf, 0x40, 0x06, 0xbe, 0x53, 0x01, 0xb9, 0x18, 0x00, 0xf3, 0xa4, 0xeb, 0xfe, 0x00,
    0x00, 0xc0, 0x3f, 0x00, 0x00, 0x40, 0x40, 0x00, 0x00, 0xc0, 0xbf, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x70, 0x3d, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
]);

(async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fpuchk_'));
    fs.writeFileSync(path.join(dir, 'FPUCHK.COM'), COM);
    fs.writeFileSync(path.join(dir, 'T.BAT'), 'FPUCHK\r\n');
    const m = await Machine.boot({ dir, bat: 'T.BAT' });
    m.runFrames(120);

    const buf = Buffer.alloc(24);
    for (let i = 0; i < 24; i++) buf[i] = m._fn.peek8(m.h, 0xA0000 + 10 * 160 + i);
    const r1 = buf.readDoubleLE(0), r2 = buf.readDoubleLE(8), r3 = buf.readDoubleLE(16);
    const want3 = Math.expm1(Math.LN2 * 2 ** -40);
    const rel3 = Math.abs(r3 - want3) / want3;

    chk(r1 === 6.0, `FSCALE 3.0, 1.5 = ${r1} (期待 6、旧版は 3 * 2^1.5 = 8.485…)`);
    chk(r2 === 1.5, `FSCALE 3.0, -1.5 = ${r2} (期待 1.5)`);
    chk(rel3 < 1e-12, `F2XM1 2^-40 = ${r3} (期待 ${want3}、相対誤差 ${rel3.toExponential(2)})`);

    console.log(`\n${fail === 0 ? 'OK' : 'NG'} — PASS ${pass} / FAIL ${fail}`);
    process.exit(fail === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
