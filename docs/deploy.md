# QuuBee デプロイ手順 (runbook)

公開サイトへ反映する一連の流れ。毎回ここを見れば迷わないことを目的にした正典。

## TL;DR — build → commit → push → deploy

コードを変更してブラウザ実機で確認できたら、この順で実行する。

```bash
# 1. ビルド (C/native を変えたとき。JS/asset だけなら不要)
bash emscripten/build.sh                    # → web/np2kai_core.{js,wasm}

# 2. コミット (自分の変更ファイルのみ明示 add。除外対象は下記)
git add <変更ファイル...>
git commit -F - <<'EOF'
<type>(<scope>): <日本語の要約>

<本文>

Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
EOF

# 3. push (GitHub・要ネットワーク)
git push origin main

# 4. dist 生成 (web/ 複製 + soundfont 分割。ネット不要)
#    .M の再生エンジンを作り直すときは先に: bash tools/setup_pmd_player.sh ../pmd-hle
bash tools/deploy.sh

# 5. Cloudflare Pages へアップロード (要ネットワーク)
npx wrangler pages deploy dist --project-name quubee --branch main \
    --commit-dirty=true --commit-message "ASCII only message"
```

deploy は git とは独立 (wrangler の直アップロード)。**git push しても Pages は自動デプロイされない** ので
手順 4-5 は必須。逆に**ドキュメントだけの変更なら deploy 不要** (理由は下記「デプロイの実体」)。

## remotes

- `origin` = https://github.com/msonrm/quubee.git — 公開・クリーン。**push 先はここ**。
- `archive` = https://github.com/msonrm/qb-archive.git — アーカイブ用。
- 旧 private `msonrm/qb` は温存 (別物)。

## デプロイの実体

- Cloudflare Pages、プロジェクト名 **`quubee`**、本番 = **https://quubee.pages.dev**。
- **git 連携ではない**。`git push` では本番は変わらず、`wrangler pages deploy` が `dist/` を直接アップロードして反映する。
- `tools/deploy.sh` は `cp -rL web/. dist/` で **`web/` だけ** を `dist/` に複製する。`docs/`・`CLAUDE.md`・
  `CHANGELOG.md`・`tools/` は dist に入らない → **ドキュメント/メモリだけの変更は deploy しても本番バンドルに
  影響しない** (commit + push だけで足りる。無駄なアップロードを避ける)。

## リモートキーボードの中継 (quubee-relay) — Pages とは別の Worker

リモートキーボード (`web/remote/`、仕様 = [remote_keyboard.md](remote_keyboard.md)) は、最初の接続情報 (SDP)
の受け渡しだけ中継を通す。中継は **Pages の外**にある Worker + Durable Object (`relay/`)。ページは
`wss://quubee-relay.msonrm.workers.dev` へ直接つなぐ (`web/remote/link.js` の `relayBase`。本番とプレビュー
`*.quubee.pages.dev` だけがこちらを使い、ローカルは devserver の代役)。

- **デプロイするのは `relay/worker.js` を変えたときだけ** (Pages のデプロイとは独立。毎回は要らない):
  ```bash
  cd relay && npx wrangler deploy        # 要ネットワーク (サンドボックス解除)
  ```
- 検証: `curl -i https://quubee-relay.msonrm.workers.dev/api/pair/AAAAAAAAAAAAAAAA` が **426** (WebSocket で
  ないので断られる = Worker が生きている)。つながるかは実機で (QuuBee の Remote → 別の端末で QR)。
- 中継は Origin を見る (`quubee.pages.dev`・`*.quubee.pages.dev`・`localhost`)。**ドメインを変えたら `allowedOrigin` も直す**。
- `wrangler dev` はこの開発機 (aarch64 / 39 ビット) では起動しない (へちま言語ラボと同じ)。ローカル検証は
  `tools/devserver.js` の代役 + `tools/browser/remote_check.js`。

## 認証 (wrangler)

- 初回のみ `npx wrangler login` (ブラウザ認証・対話)。アカウントは `.wrangler/cache/wrangler-account.json` に
  キャッシュされ、以後は非対話で deploy できる。
- **ネットワークとサンドボックス**: Claude Code の Bash は既定サンドボックスでネットワークが遮断され、
  `wrangler whoami` / `git push` / `wrangler pages deploy` が "fetch failed / connectivity error" になる。
  → **ネットを使うコマンド (push・deploy) はサンドボックス解除で実行する** (Claude harness では
  `dangerouslyDisableSandbox: true`)。2026-06-22 にこれで Claude 環境から push も wrangler deploy も成功を確認した。
  - ※ 旧メモの「wrangler upload は Claude 環境からは不可、ユーザーが自端末で実行」は**誤り**だった
    (connectivity error の正体はサンドボックスのネット遮断であって、解除すれば通る)。

## soundfont (MIDI) — deploy 前に必ず確認

- `web/assets/soundfont.sf2` (GeneralUser GS、約 32MB) は **`.gitignore`**。無ければ
  `bash tools/setup_soundfont.sh` で取得してから deploy する。
- ⚠ **これが無いまま deploy すると本番から MIDI 音源が消える** (MIDI ゲームの回帰)。`ls web/assets/soundfont.sf2`
  で存在確認してから手順 4 へ。
- `deploy.sh` が Pages の「1 ファイル 25MiB 上限」対策として 16MiB ごとに `soundfont.sf2.00`/`.01`… へ分割し、
  `soundfont.json` マニフェスト (パート数を確定) を書く。ブラウザ側は遅延 on-demand で連結取得するため、
  非 MIDI ユーザーはダウンロードしない。
- 同様にリズム音源 (`web/assets/rhythm/2608_*.wav`) と `web/assets/font.bmp` も `web/` 配下にあること。

## pmd-hle (.M の再生) — deploy 前に必ず確認

- `web/assets/pmd-hle/` (`pmd-player.js`・`pmd-player.wasm` ~140KB・`PMDPLAY.COM`・条件の写し `LICENSE.txt`・
  `fmgen-readme.txt`・`PMD-HLE-CHANGES.txt`・`BUILD_INFO.txt`) は **`.gitignore`**。pmd-hle (msonrm/pmd-hle) は
  非公開なので、公開のこのリポジトリには入れず、手元でビルドしてサイトにだけ置く (2026-12-11 に決めた方針)。
- 作り方: pmd-hle を隣 (`../pmd-hle`) に clone して `bash tools/setup_pmd_player.sh [pmd-hle の場所]`。
  Emscripten が要る。スクリプトの PIN のコミット以降でビルドし、コミットと SHA-256 を `BUILD_INFO.txt` に残す。
- ⚠ **これが無いまま deploy すると本番で .M (PMD) の曲が鳴らない**。deploy.sh も欠落時に警告を出す。
- 確かめ: `node tools/pmd_hle_player_test.js` と `node tools/pmd_hle_worker_test.js` (pmd-hle の隣置きと
  上のファイルが要る。無ければ SKIP)。

## hechima-wasm (HLE FEP のかな漢字変換) — deploy 前に必ず確認

- `web/assets/hechima-wasm.js` (~94KB) / `hechima-wasm.wasm` (~2.7MB) / `mozc.data` (辞書 ~19MB) は
  **`.gitignore`**。ビルドと正典は **logical-layout-labo の `hechima-wasm/`** (fcitx-contrib/fcitx5-mozc、
  BSD-3・powered by Mozc)。成果物は同リポの GitHub Release から取得し pin (版は Release 添付の
  `BUILD_INFO.txt`。辞書 `mozc.data` は fcitx-contrib/fcitx5-mozc release 由来)。
- ⚠ **これが無いまま deploy すると本番 FEP がカナ変換のみに縮退する** (mozc.data の fetch が
  Pages の SPA フォールバック HTML を掴むが、先頭バイト検査で弾いて failed 扱いになる)。
  `ls web/assets/hechima-wasm.js web/assets/hechima-wasm.wasm web/assets/mozc.data` で確認してから手順 4 へ。
  deploy.sh も欠落時に警告を出す。
- `mozc.data` は 25MiB 未満なので分割不要 (単一ファイルのまま)。FEP 初回 ON 時のみ遅延 fetch されるので、
  FEP を使わないユーザーはダウンロードしない。
- 実行には SharedArrayBuffer (COOP/COEP) が必要 — QuuBee は音声 Worker のため配信済み (`_headers`)。

## commit / push の注意

- git のコミットメッセージは日本語可。末尾に co-author 行を付ける (この repo の慣例)。
- **wrangler の `--commit-message` は ASCII 必須** — 日本語を渡すと Cloudflare API が `8000111` で弾く。
- **commit してはいけないもの**:
  - `core/np2kai` — `build.sh` の patch 適用で submodule の working tree が常時 dirty (` m`)。記録 commit は
    不変なので、自分の変更ファイルだけを明示 `git add` し、submodule ポインタは触らない。
  - `dist/` — `.gitignore` のビルド成果物。
  - `web/assets/soundfont.sf2` — `.gitignore` (約 32MB)。
  - ゲームデータ・テスト書庫 — `games/*` は `.gitignore`。再配布不可なので**絶対にコミットしない**
    (リポジトリ直下に作ったテスト zip 等は deploy 前に削除する)。

## ローカル確認 (deploy 前)

- `node tools/devserver.js 8080` → http://localhost:8080/ (COOP/COEP 付き。**worker モード / SharedArrayBuffer に
  必須**なので `emrun` では不可)。本番は `web/_headers` が同ヘッダを出す。
- DevTools コンソールで `crossOriginIsolated === true` を確認。

## デプロイ後の検証

- `curl -I https://quubee.pages.dev/` が `200`。
- 変更が反映されたか本番アセットを直接 grep する。例:
  `curl -s https://quubee.pages.dev/player/bridge.js | grep "<今回入れた目印の文字列>"`。
- wrangler は本番 URL に加えてこのデプロイ固有のプレビュー URL (`https://<hash>.quubee.pages.dev`) も出す。
