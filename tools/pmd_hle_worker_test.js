#!/usr/bin/env node
// emu-worker.js の .M 再生 (pmd-hle) の流れの回帰 (2026-12-11)。
//
// worker をそのまま node の vm で動かし、NP2kai 本体は空の stub に差し替える (np2kai_core.wasm 不要)。
// AudioWorklet の代わりにこのテストがリングを実時間で読む。確かめること:
//   ① musicStart で曲の間に入ると、エミュレータ (run_frame) を進めずに pmd-hle の音がリングに届き、
//      audioActive (計時の開始) が 1 度来る
//   ② setPaused(true) で音が止まる (リングに残った分を読み切ると無音)。setPaused(false) で続きが鳴る
//   ③ musicStop ですぐ無音 (リングを空にする)。2 曲目の musicStart でまた鳴る (setup は初回だけ)
//   ④ musicEnd でエミュレータ (run_frame) が動き出す
// pmd-player (tools/setup_pmd_player.sh) か曲 (PMD_HLE/tests/expected) が無ければ SKIP。
// 使い方: node tools/pmd_hle_worker_test.js
const path = require('path');
const fs   = require('fs');
const vm   = require('vm');
const ROOT = path.join(__dirname, '..');
const WEB  = path.join(ROOT, 'web');
const PLAYER_JS = path.join(WEB, 'assets', 'pmd-hle', 'pmd-player.js');
const PMD_HLE   = process.env.PMD_HLE || path.join(ROOT, '..', 'pmd-hle');
const SONG      = path.join(PMD_HLE, 'tests', 'expected', 'TOUR_V.M');
function skip(msg) { console.log('SKIP — ' + msg); process.exit(0); }
for (const f of [PLAYER_JS, SONG, path.join(WEB, 'assets', 'pmd-hle', 'PMDPLAY.COM')]) if (!fs.existsSync(f)) skip(f + ' が無い');

let pass = 0, fail = 0;
const check = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- worker の環境 ----
let runFrames = 0;
const posted = [];
const replies = new Map();
const ctx = {
    console: { log() {}, warn() {}, error: console.error, debug() {} },
    performance, setTimeout, clearTimeout, Atomics, SharedArrayBuffer, URL, Uint8Array, Int16Array, Int32Array, Float32Array,
    TextDecoder, TextEncoder, Promise, Math, Date, JSON, Error, Map, Set, Object, Array, String, Number, Buffer, WebAssembly,
};
ctx.self = ctx;
ctx.location = { href: 'file://' + path.join(WEB, 'player', 'emu-worker.js') };   // 本物の worker と同じく self.location がある
ctx.postMessage = (m) => { posted.push(m); if (m.type === 'reply' && replies.has(m.id)) { replies.get(m.id)(m); replies.delete(m.id); } };
ctx.importScripts = (url) => {
    if (url === 'stub://np2kai') {       // NP2kai 本体の代わり
        ctx.NP2KaiModule = async () => {
            const heap = new Uint8Array(1 << 20); let brk = 16;
            const fns = { np2kai_run_frame: () => { runFrames++; } };
            return {
                HEAPU8: heap, FS: { writeFile() {}, mkdir() {} },
                cwrap: (n) => fns[n] || (() => 0),
                ccall: (n) => (n === 'np2kai_create' ? 1 : n === 'np2kai_audio_get_bufsize' ? 1024 : 0),
                _malloc: (n) => { const p = brk; brk += (n + 15) & ~15; return p; }, _free() {}, getValue: () => 0,
            };
        };
        return;
    }
    const file = url.startsWith('file://') ? url.slice(7) : path.join(WEB, 'player', url);
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
    if (file === PLAYER_JS) {            // wasm は fetch せずに渡す
        const orig = ctx.createPmdPlayer, bin = fs.readFileSync(PLAYER_JS.replace(/\.js$/, '.wasm'));
        ctx.createPmdPlayer = (o) => orig(Object.assign({}, o, { wasmBinary: bin }));
    }
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(WEB, 'player', 'emu-worker.js'), 'utf8'), ctx, { filename: 'emu-worker.js' });

let nextId = 1;
const send = (m) => ctx.onmessage({ data: m });
const call = (m) => new Promise((resolve) => { const id = nextId++; replies.set(id, resolve); send(Object.assign({ id }, m)); });

// ---- AudioWorklet の代わり: リングを実時間 (48kHz) で読む ----
const RING = 16384, RATE = 48000;
const sab = new SharedArrayBuffer(8 + RING * 2 * 4);
const ctrl = new Int32Array(sab, 0, 2), data = new Float32Array(sab, 8, RING * 2);
let heard = [];
const consumer = setInterval(() => {
    let r = Atomics.load(ctrl, 1); const w = Atomics.load(ctrl, 0);
    let n = Math.min((w - r) | 0, RATE / 50);       // 20ms ぶん
    while (n-- > 0) { const i = (r & (RING - 1)) * 2; heard.push(Math.abs(data[i]) + Math.abs(data[i + 1])); r = (r + 1) | 0; }
    Atomics.store(ctrl, 1, r);
}, 20);
const level = () => { const a = heard; heard = []; return a.length ? a.reduce((x, y) => Math.max(x, y), 0) : 0; };

(async () => {
    const ri = await call({ type: 'init', coreUrl: 'stub://np2kai', audioRate: RATE, audioSab: sab, ringFrames: RING });
    check(!ri.error, 'init' + (ri.error ? ' ' + ri.error : ''));
    send({ type: 'run', on: true }); send({ type: 'audioOn', on: true });
    await sleep(200);
    check(runFrames > 0, `曲の前はエミュレータが動く (run_frame ${runFrames} 回)`);

    const setup = {
        playerUrl: 'file://' + PLAYER_JS,
        driver: new Uint8Array(fs.readFileSync(path.join(WEB, 'assets', 'pmd', 'PMD86.COM'))),
        player: new Uint8Array(fs.readFileSync(path.join(WEB, 'assets', 'pmd-hle', 'PMDPLAY.COM'))),
        rhythm: [],
    };
    const song = new Uint8Array(fs.readFileSync(SONG));
    const r1 = await call({ type: 'musicStart', song, pcm: null, vol: { fm: 0, psg: 0, rhythm: 0 }, setup });
    check(r1.r === 0 && !r1.error, `musicStart r=${r1.r}${r1.error ? ' ' + r1.error : ''}`);
    const f0 = runFrames; level();
    await sleep(1500);
    const lv1 = level();
    check(runFrames === f0, `曲の間はエミュレータを進めない (run_frame +${runFrames - f0})`);
    check(lv1 > 0.05, `曲の音がリングに届く (peak=${lv1.toFixed(3)})`);
    check(posted.filter((m) => m.type === 'audioActive').length === 1, '計時の開始 (audioActive) が 1 度来る');

    send({ type: 'setPaused', on: true });
    await sleep(600); level(); await sleep(400);
    check(level() === 0, '一時停止で無音');
    send({ type: 'setPaused', on: false });
    await sleep(800);
    check(level() > 0.05, '一時停止を解くと続きが鳴る');

    send({ type: 'musicStop' });
    await sleep(60); level(); await sleep(400);
    check(level() === 0, '止めるとすぐ無音');

    const r2 = await call({ type: 'musicStart', song, pcm: null });   // 2 曲目: setup 無し
    check(r2.r === 0 && !r2.error, `2 回目の musicStart (setup 無し) r=${r2.r}${r2.error ? ' ' + r2.error : ''}`);
    await sleep(1200);
    check(level() > 0.05, '2 回目も鳴る');
    check(posted.filter((m) => m.type === 'audioActive').length === 2, '2 回目の計時の開始も来る');

    send({ type: 'musicStop' });
    await call({ type: 'musicEnd' });
    send({ type: 'setPaused', on: false });
    const f1 = runFrames;
    await sleep(300);
    check(runFrames > f1, `musicEnd でエミュレータが続きから動く (run_frame +${runFrames - f1})`);

    clearInterval(consumer);
    send({ type: 'run', on: false });
    console.log(`\npmd_hle_worker_test: pass=${pass} fail=${fail}`);
    process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
