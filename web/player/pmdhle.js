// PMD (.M) の再生 — pmd-hle の「鳴らすだけの wasm」(pmd-player) を包む。worker (emu-worker.js) と
// メインスレッド経路 (bridge.js の ?local) の両方で使う。
//
// pmd-hle は自作の 8086 + HLE-DOS の上で本物の PMD86.COM と PMDPLAY.COM を動かし、fmgen で音を作る。
// NP2kai とは別の小さな wasm なので、曲を鳴らすのに PC-98 の機械をリセットしない (2026-12-11 に置き換え。
// 以前は NP2kai の上で PMD86.COM 常駐 + PMP.COM の音楽セッションを起動していた)。
// 配るファイル (web/assets/pmd-hle/、gitignore) は tools/setup_pmd_player.sh が作る。
//
// QBPmdHle.create(factory, opts) → player
//   factory: pmd-player.js が定義する createPmdPlayer (MODULARIZE)
//   opts: { baseUrl (pmd-player.js の URL。wasm を同じ場所から読む), rate, driver (PMD86.COM),
//           player (PMDPLAY.COM), rhythm: [{ name: 'BD', bytes }] (2608_*.WAV。無ければリズムは鳴らない), log }
// player.load(song, pcm) → { r (0 = 鳴らし始めた), pcm (P86 の結果: 0 = 載せた / -1 = 形が違う / null = 無し) }
// player.render(frames)  → Int16Array (L,R の組 × frames。次の render までの間だけ有効)
// player.volume(fm, psg, rhythm) — fmgen の約 0.5dB 単位 (0 が標準)。volToDb で設定の 0..128 から換える
(function (root) {
    'use strict';

    async function create(factory, o) {
        const log = o.log || (() => {});
        const M = await factory({
            locateFile: (p) => new URL(p, o.baseUrl).href,
            print: log, printErr: log,
        });
        try { M.FS.mkdir('/drv'); } catch (_) {}
        try { M.FS.mkdir('/rhythm'); } catch (_) {}
        M.FS.writeFile('/drv/PMD86.COM', o.driver);
        M.FS.writeFile('/drv/PMDPLAY.COM', o.player);
        for (const f of o.rhythm || []) M.FS.writeFile('/rhythm/2608_' + f.name.toUpperCase() + '.WAV', f.bytes);
        if (M._play_init(o.rate | 0) !== 0) throw new Error('pmd-hle: play_init failed');

        let buf = 0, bufFrames = 0;
        const put = (u8) => { const p = M._malloc(Math.max(1, u8.length)); M.HEAPU8.set(u8, p); return p; };
        return {
            load(song, pcm) {
                let pr = null;
                if (pcm && pcm.length) { const p = put(pcm); pr = M._play_load_pcm(p, pcm.length); M._free(p); }
                else M._play_load_pcm(0, 0);                 // 前の曲の J の音色を外す
                const p = put(song);
                const r = M._play_song(p, song.length);       // PMD が写して持つので、すぐ放してよい
                M._free(p);
                return { r, pcm: pr };
            },
            render(frames) {
                if (frames > bufFrames) { if (buf) M._free(buf); buf = M._malloc(frames * 4); bufFrames = frames; }
                M._play_render(buf, frames);
                return new Int16Array(M.HEAP16.buffer, buf, frames * 2);   // メモリが育つと buffer が替わるので毎回作る
            },
            volume(fm, psg, rhythm) { M._play_volume(fm | 0, psg | 0, rhythm | 0); },
            loops() { return M._play_loops(); },
        };
    }

    // 設定の音量 (0..128、既定 128) → fmgen の dB。NP2kai の qb_vol_to_db (native/bridge.c) と同じ曲線で、
    // 128 を pmd-hle の標準 (0) に合わせる (NP2kai は 128 で +20 = pmd-hle より約 10dB 大きく作る)。
    function volToDb(v) {
        if (v == null) v = 128;
        v = Math.max(0, Math.min(128, v | 0));
        return Math.max(-192, Math.trunc(Math.pow(v / 128, 0.12) * (20 + 192) - 192) - 20);
    }

    const api = { create, volToDb };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.QBPmdHle = api;
})(typeof self !== 'undefined' ? self : (typeof globalThis !== 'undefined' ? globalThis : this));
