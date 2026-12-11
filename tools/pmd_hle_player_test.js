#!/usr/bin/env node
// .M (PMD) の再生を pmd-hle に置き換えた部分の回帰 (2026-12-11)。
//
// 何を確かめるか (web/player/pmdhle.js と pmdmeta.js の pcmFile):
//   ① pmd-hle の鳴らすだけの wasm (web/assets/pmd-hle/、tools/setup_pmd_player.sh が作る) を pmdhle.js で
//      立ち上げ、PMD86.COM (web/assets/pmd/) + PMDPLAY.COM で曲を鳴らすと音が出る。2 曲目を同じ player で
//      鳴らしても音が出る (機械のリセット無しの差し替え)
//   ② 音量 (volume) を下げると小さくなる。volToDb は設定の 128 を pmd-hle の標準 0 に合わせる
//   ③ QBPmd.pcmFile (.P86 を探す名前) が pmd-hle の play_pcm_file と同じ名前を返す (有り・無し)
//
// 曲は pmd-hle のチェックアウトの tests/expected/*.M (PMD_HLE、既定 ../pmd-hle)。
// pmd-player か曲が無ければ SKIP。使い方: node tools/pmd_hle_player_test.js
const path = require('path');
const fs   = require('fs');
const ROOT = path.join(__dirname, '..');
const WEB  = path.join(ROOT, 'web');
const PLAYER_JS = path.join(WEB, 'assets', 'pmd-hle', 'pmd-player.js');
const PMDPLAY   = path.join(WEB, 'assets', 'pmd-hle', 'PMDPLAY.COM');
const PMD86     = path.join(WEB, 'assets', 'pmd', 'PMD86.COM');
const PMD_HLE   = process.env.PMD_HLE || path.join(ROOT, '..', 'pmd-hle');
const SONGS     = ['HELLO_V.M', 'TOUR_V.M'].map((n) => path.join(PMD_HLE, 'tests', 'expected', n));
function skip(msg) { console.log('SKIP — ' + msg); process.exit(0); }
for (const f of [PLAYER_JS, PMDPLAY, PMD86, ...SONGS]) if (!fs.existsSync(f)) skip(f + ' が無い');

const QBPmdHle = require(path.join(WEB, 'player', 'pmdhle.js'));
const QBPmd    = require(path.join(WEB, 'player', 'pmdmeta.js'));
const createPmdPlayer = require(PLAYER_JS);

let pass = 0, fail = 0;
const check = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
const rms = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length); };
const RATE = 48000;

(async () => {
    const rhythm = ['bd', 'sd', 'top', 'hh', 'tom', 'rim'].map((n) => ({ name: n, bytes: new Uint8Array(fs.readFileSync(path.join(WEB, 'assets', 'rhythm', '2608_' + n + '.wav'))) }));
    const factory = (opts) => createPmdPlayer(Object.assign({}, opts, { wasmBinary: fs.readFileSync(PLAYER_JS.replace(/\.js$/, '.wasm')) }));
    const p = await QBPmdHle.create(factory, {
        baseUrl: 'file://' + PLAYER_JS, rate: RATE,
        driver: new Uint8Array(fs.readFileSync(PMD86)), player: new Uint8Array(fs.readFileSync(PMDPLAY)), rhythm,
    });
    const play = (song, sec) => {                 // sec 秒ぶん作って RMS (int16)
        const out = [];
        for (let n = Math.round(RATE * sec / 1024); n > 0; n--) out.push(...p.render(1024));
        return rms(out);
    };

    // ① 2 曲を続けて
    for (const f of SONGS) {
        const song = new Uint8Array(fs.readFileSync(f));
        const r = p.load(song, null);
        check(r.r === 0 && r.pcm === null, `${path.basename(f)}: load r=${r.r} pcm=${r.pcm}`);
        const level = play(song, 3);
        check(level > 300, `${path.basename(f)}: 音が出る (rms=${level.toFixed(0)})`);
    }

    // ② 音量
    check(QBPmdHle.volToDb(128) === 0 && QBPmdHle.volToDb(undefined) === 0, `volToDb(128)=${QBPmdHle.volToDb(128)} (0 = 標準)`);
    check(QBPmdHle.volToDb(64) < 0 && QBPmdHle.volToDb(0) === -192, `volToDb(64)=${QBPmdHle.volToDb(64)} volToDb(0)=${QBPmdHle.volToDb(0)}`);
    const song = new Uint8Array(fs.readFileSync(SONGS[0]));
    p.volume(0, 0, 0); p.load(song, null); const loud = play(song, 3);
    p.volume(-40, -40, -40); p.load(song, null); const soft = play(song, 3);
    p.volume(0, 0, 0);
    check(soft < loud * 0.3, `音量 -40 (約 -20dB) で小さくなる (${loud.toFixed(0)} → ${soft.toFixed(0)})`);

    // ③ #PCMFile の名前。無い曲は '' (pmd-hle も NULL)。有る曲はメモ表の 0 番に名前を差して作る
    const P = await createPmdPlayer({ wasmBinary: fs.readFileSync(PLAYER_JS.replace(/\.js$/, '.wasm')), print: () => {}, printErr: () => {} });
    const pcmName = (m) => {
        const ptr = P._malloc(m.length); P.HEAPU8.set(m, ptr);
        const s = P._play_pcm_file(ptr, m.length); P._free(ptr);
        if (!s) return '';
        let out = ''; for (let i = s; P.HEAPU8[i]; i++) out += String.fromCharCode(P.HEAPU8[i]);
        return out;
    };
    check(QBPmd.pcmFile(song) === '' && pcmName(song) === '', `${path.basename(SONGS[0])}: #PCMFile 無し`);
    // メモ表の 0 番 (#PCMFile) の指す先を、末尾に足した "TEST.P86" に替える
    const base = song[0] === 0x1a ? 0 : 1;
    const w16 = (o) => song[o] | (song[o + 1] << 8);
    const P18 = w16(base + 0x18), ver = song[base + P18 - 2], table = base + w16(base + P18 - 4);
    const slot = table + 2 * ((ver >= 0x42 ? 1 : 0) + (ver >= 0x48 ? 1 : 0));
    const name = Buffer.from('TEST.P86\0', 'latin1');
    const withPcm = new Uint8Array(song.length + name.length);
    withPcm.set(song); withPcm.set(name, song.length);
    const off = song.length - base;
    withPcm[slot] = off & 0xff; withPcm[slot + 1] = off >> 8;
    for (let k = table; k < slot; k += 2) if (!(withPcm[k] | withPcm[k + 1])) { withPcm[k] = off & 0xff; withPcm[k + 1] = off >> 8; }
    check(QBPmd.pcmFile(withPcm) === 'TEST.P86' && pcmName(withPcm) === 'TEST.P86',
          `#PCMFile 有り: pmdmeta=${JSON.stringify(QBPmd.pcmFile(withPcm))} pmd-hle=${JSON.stringify(pcmName(withPcm))}`);

    console.log(`\npmd_hle_player_test: pass=${pass} fail=${fail}`);
    process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
