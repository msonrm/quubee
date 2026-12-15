# CHANGELOG

## [.M (PMD) の再生を pmd-hle に替える] — 2026-12-11

- **発端** (ユーザー): QuuBee の音楽ファイル演奏も QuuBee Music (pmd-hle) のやり方にしたほうがいいのでは。方針は「置き換えで進める」、
  wasm の置き方は「C」(非公開の pmd-hle を手元でビルドしてサイトにだけ置く・リポジトリに入れない)、古い経路と画面は「両方 A」。
- **何が変わるか**: 曲を選んでもエミュレータをリセットせず、PMD86.COM の常駐や PMP.COM の起動を待たない。曲の間はエミュレータを
  止め (左の PC-98 の画面はそのまま)、pmd-hle (自作 8086 + HLE-DOS の上で同じ PMD86.COM、音は fmgen 008) の音を同じ音声リングへ流す。
  プレイヤーを閉じるとエミュレータは止めた所から続く。worker の経路 (`emu-worker.js` の musicStart/musicStop/musicVolume/musicEnd) と、
  worker を使わない古い経路 (`?local`、メインスレッドの ScriptProcessor) の両方。口は `web/player/pmdhle.js` で共用。
- **86 PCM**: 曲の `#PCMFile` (`pmdmeta.pcmFile`、pmd-hle の memo 0 と同じ読み方) の名前の `.P86` を、読み込んだファイルから
  探して渡す (同じフォルダを優先)。状態の行に `+ NAME.P86`。
- **音量**: 設定の FM・SSG・リズムを pmd-hle の dB に (NP2kai の qb_vol_to_db と同じ曲線で 128 = 0 dB)。86 PCM の音量はまだ変えられない。
  以前の経路と聴こえる大きさが少し違うことがある。
- **置き方**: `tools/setup_pmd_player.sh` が pmd-hle の PIN のコミット (PR #5、`make player`) 以降から `web/assets/pmd-hle/` を作る
  (gitignore、`BUILD_INFO.txt` にコミットと SHA-256、pmd-hle の MIT・fmgen の readme・改変の一覧の写し)。deploy.sh は欠けていると警告。
- **PMP.COM** はサイトに置かなくなり `tools/testdata/pmd/` へ (NP2kai の上の古い音楽セッションの回帰専用)。
- **C 側の音楽セッション (`stage_music`/`music_play`) は残した**: `g_music_*` がステートセーブの書式に入っていて、外すと既存の
  セーブが読めなくなり wasm の作り直しも要るため。画面からは呼ばない。
- 回帰: `pmd_hle_player_test.js` (2 曲続けて鳴る・音量・#PCMFile の読みが pmd-hle と同じ) 9/0、`pmd_hle_worker_test.js`
  (worker を vm で動かし NP2kai は空の代役: 曲の間は run_frame が進まない・音がリングに届く・一時停止・止める・2 曲目・
  musicEnd で続きから) 13/0。どちらも pmd-hle が隣に無ければ SKIP。ブラウザでの確かめはまだ。

## [NP21/W の修正 3 本 (patch 14〜16) を有効化] — 2026-12-05

- 12/2 に pending へ置き、同日から起動時に予告を出していた patch 14 (テキスト画面のスクロール)・15 (CS4231 の DMA)・16 (FPU) を本線へ。
  互換識別子は `np2kai-5939e0c6d598+pfb872865f87a5ea5` になり、それより前のステートセーブは読めない (一覧に「以前の版」の札)。
- 告知を事後の段へ (`STATE_NOTICE` phase after・既読キー `quubee_notice_seen_20261205_after`・12/19 まで。以前の版のセーブを持つ人にだけ 1 回)。
- 検証: 全回帰 96 本 PASS (`text_ssl_carry_test`・`fpu_softfloat3_test` が SKIP から実行に)・`native_smoke` PASS・`state_old_check` 全 PASS。

## [NP21/W の修正 3 本を保留で取り込み・2026-12-05 の更新の予告] — 2026-12-02

- **発端** (ユーザー): ベースを NP2kai から NP21/W へ移すか。Windows 専用のソース・パッチの移し直し・LICENSE ファイル無しで重いので
  見送り、NP2kai がまだ取り込んでいない NP21/W rev105〜107 の修正だけを個別に取り込む (案 A)。
- **patch 14〜16 を `tools/np2kai_patches/pending/` に** (14 = テキスト画面のスムーズスクロールと画面分割の繰り上がり・15 = CS4231 の
  DMA をゲストのレートで刻む・16 = FPU の FSCALE / F2XM1 / FPREM / NaN ほか)。適用した状態で全回帰 95 本 PASS・ベンチは前後で同じ・
  `native_smoke` PASS。有効にすると互換識別子が変わり既存のステートセーブが読めなくなるため、**2026-12-05 (土) に有効化**する。
  新設の回帰 `text_ssl_carry_test.js` (旧版 FAIL 2)・`fpu_softfloat3_test.js` (旧版 FAIL 3) は pending の間 SKIP。
  `Machine.boot({ audioRate })` で出力レートを変えた検査が書けるように。詳細 = `tools/np2kai_patches/README.md`。
- **更新の予告**: 起動時の告知を 2 段の設定 (`STATE_NOTICE` の phase = 予告 / 事後) に整理。予告はセーブを 1 件でも持つ人に
  12/5 まで 1 回だけ出す。`tools/browser/state_old_check.js` は文面で段を見分ける (全 PASS)。
- **見送り**: PC98PLAYER カスタムパッチの VRAM アクセス比率で動的にクロックを変える仕組み (対象は高クロックの 3D 市販ソフトで射程外)。

## [CSI の生バイト数字・ネイティブ (iPad 版) 向けのコアの整備] — 2026-11-29

- **発端** (ユーザー): iPad 版 QuuBee (ネイティブのコア + SwiftUI、App Store で無料公開) を始めるにあたり、本体の整備と
  NP2kai・PC98PLAYER の最新版の確認。仕様と調査の結果 = Claude Docs「QuuBee for iPad 仕様書 (v1)」。
  NP2kai は wx_alpha に 5939e0c6 より後のコミットが無く追随不要。PC98PLAYER (GitHub Imaha486/PC98PLAYER、最新 261120) からの
  取り込みは下の 1 件だけ (他は QuuBee が既に同じ形で実装済みか、市販ソフト向けで対象外)。
- **CSI の数を 00h〜09h の生バイトで送るソフト** (PC98PLAYER 261105 から): 実機の CON は数字を下位 4 ビットで読むので、
  `ESC [ 3` + 07h + `m` は ESC[37m と同じに効く。tty (`dos_int21.c` の TTY_CSI) は '0'〜'9' しか数字と見ず、生バイトを終端と
  誤認して「m」を文字として描いていた。回帰 = 新設 `tools/csi_rawdigit_test.js` (修正前に 5 件すべて FAIL を確認)。
- **ネイティブ向け**: PortMaster 実験 (`portmaster-depth`) の本体側の変更を main へ = `np2kai_set_run_root` (A: のルート。既定 `/run`、
  `bridge.h` に公開) と `np2kai_set_audio_delay`。`native/CMakeLists.txt` は Emscripten 以外で**静的ライブラリ**を焼くのを既定に
  (`QB_NATIVE_MAIN` を渡したときだけ SDL2 の実行ファイル)。SSE2 のスタブを `native/qb_native_stubs.c` へ。
  パッチ適用と `native/qb_build_id.h` の生成を `tools/prepare_core.sh` に切り出し、`emscripten/build.sh` はそれを呼ぶ
  (macOS の CI でも動くよう sha256sum / shasum の両対応。互換識別子は不変 = 既存のステートセーブは読める)。
- **ホストとの約束を `bridge.h` の冒頭に明記**: コアは 1 本のスレッドから呼ぶ (`np2kai_audio_fill` も。OS の音声コールバックから
  直接呼ばずリング経由)・ブロック長ちょうどで汲む・create の前に渡す要求値と Run ごとの呼び順 (これまで emu-worker.js にしか無かった)。
- **検証**: 新設 `tools/native_smoke/run.sh` = Linux で静的ライブラリを焼き、SDL なしの C の検査 (`main.c`) をリンクして本物の
  ファイルシステム上で .COM を走らせる (リンクが閉じる・SJIS の名前のファイルが latin1→UTF-8 名で実在・テキスト VRAM・音声)。
  .COM の終了フレームは wasm 版と一致 (frame 1)。全回帰 94 本 PASS。

## [以前の版のステートセーブを見分ける・更新のお知らせを事後の文面に] — 2026-10-10

- **発端** (ユーザー): patch 13 で古いセーブが読めなくなるが、起動時の告知・一覧・読み込み時の表示はどうなっているか。調べると、
  告知は予告の文面のまま 10/11 で終わり、一覧では古いセーブも普通に並んでロードボタンが出て、読むと赤いトーストの英語の行に
  互換識別子 (`np2kai-…+p… ≠ …`) がそのまま出ていた。
- **記録に互換識別子** (`statedb.js` の `compat`): 保存のたびに入れる。無い記録 (それより前の保存) は保存ファイルの先頭だけを展開して
  ヘッダから補い、書き戻す (`QBStateFmt.readHeader`、数 MB のセーブでも数 ms)。今のビルドの識別子 (`emu.stateCompat()`) と違えば
  「以前の版」。ヘッダが読めない記録は古いとは言わない (ロードで「壊れています」が出る)。次に識別子が変わったときもこのまま効く。
- **一覧**: 以前の版の枠はサムネイルを薄くして「以前の版 Old version」の札を付け、ロードボタンを出さない (上書きと削除は残す)。
- **トースト**: 利用者には理由の文だけ。互換識別子などの detail は `qbDebug.load()` 等の 1 行とコンソール (debug) にだけ出す。
- **起動時のお知らせ**: 「10月10日 (土) にQuuBeeを更新しました。…それより前に保存したステートセーブは読み込めません…一覧では
  「以前の版」と表示されます」。以前の版のセーブを持つ人にだけ、10/24 まで、1 回 (予告を閉じた人にも出るよう既読キーを
  `quubee_notice_seen_20261010_after` に変えた)。
- **検証**: 新設 `tools/browser/state_old_check.js` (TW212 のクイックセーブから古い版の記録と compat の無い記録を作り、一覧・補い・
  トースト・お知らせの出る/出ないを確かめる) 全 PASS。statesave 系の回帰 6 本 PASS。

## [fmgen SSG-EG patch 13 を有効化 (ステートセーブの互換識別子が変わる)] — 2026-10-10

- 予告どおり `tools/np2kai_patches/pending/13_fmgen_ssgeg_phase.patch` を本線へ (README の表も移動)。互換識別子
  `np2kai-5939e0c6d598+pfa31fa97a82e15ad` → **`+p450ca5ada335dc9a`** = それより前のステートセーブは読めない (告知ダイアログで 10/6 から予告済み)。
- 検証: 全回帰 93 本 PASS。New Horizons 体験版 (Deadline 2026) を headless で 60000 フレーム = デモが最後まで走って DOS に戻る
  (wasm の Abort なし。終了後の画面にはファンクションキー行が出る)。

## [リモートキーボードで FEP (日本語入力) — 段階 A] — 2026-10-10

- **発端** (ユーザー): リモートキーボードでも疑似 FEP で日本語を打ちたい。当時の作法は CTRL+XFER で切り替え、WX なら XFER で変換。
  疑似 FEP なので厳密さは求めず段階 A だけ (ユーザー判断)。仕様 = `docs/remote_keyboard.md`「FEP との連携」。
- **仕組み** (`bridge.js` の `remoteRoute`): FEP が ON の間、届いた NKEY を JIS 配列の位置 (`code`) と PC-98 の刻印 (`key`、SHIFT・CAPS は
  端末ごとに覚える) の KeyTap に組み立て直して物理キーボードと同じ `fep.feed` / `feedUp` に通し、飲まれなかったキーだけを keyHub へ。
  CTRL+XFER で ON/OFF (ゲストへは送らない)、XFER = 変換 (スペースとして渡す。NICOLA の JIS レイアウトだけは右親指なのでそのまま)、
  カナロック中は FEP を通さない (半角カナが直接入る)。押したときに FEP が飲んだキーは離すときも FEP へ。
- **途中で直したもの**: XFER を「まず Convert として渡し、使われなければスペース」としていたが、FEP は未確定中に知らないキーを飲むので
  変換にならなかった (ヘッドレスの画面で確認) → 最初からスペースとして渡す。
- **検証**: `tools/browser/remote_check.js` に 8 を追加 (CTRL+XFER で ON/OFF・ON の間は文字キーを FEP が飲む・ファンクションキーと
  カナロック中は素通し)、全項目 PASS (2 回連続)。リモートから k a n a → 「かな」の未確定表示 → XFER で変換 (反転表示) をゲスト画面で確認。

## [ファンクションキー行 (画面最下行) を描く — 既定は表示] — 2026-10-10

- **発端** (ユーザー): VZ Editor では画面下にファンクションキー表示があったはず。実機では DOS (NEC の CON ドライバ) が描くもので、
  HLE-DOS は描いていなかった (`ESC[>1h/l` で状態と `0711h/0712h` を覚えるだけ・既定は非表示 25 行)。
- **計測** (`tools/vz_fkey_probe.js`): VZ は表示を**要求しない** (`ESC[>1l` は来ず、INT DCh は CL=0Fh CTRL+Fn ソフトキー化・
  11h プリンタ・12h 製品番号だけ。意味は FreeDOS(98) の対応表 lpproj gist)。本文を 23 行目までにして最下行を空け、ラベルはキー定義表
  (CL=0Dh) のスロットに `FE` + 5 バイトで入れる = DOS が描く前提の作り。
- **既定 = 表示・24 行** (ユーザー判断。NEC MS-DOS 3.1 ユーザーズマニュアル: 既定で最下行にガイド、CTRL+f7 で 通常→SHIFT→非表示)。
  表示中は tty の行数 (`TEXT_ROWS`) を 1 減らし、カーソル・スクロール・消去・行挿入/削除・HLE FEP が最下行に触れない。
- **描画**: 幅 6 桁の反転表示の枠 10 個、開始桁 4,11,18,25,32 / 42,49,56,63,70 (VZ Editor のリポジトリ vcraftjp/VZEditor の PC-98 の
  画面写真から測定。QuuBee の描画と枠の位置が 80 桁すべて一致)。ラベルはキー定義表 (FEh 形式) / 未設定なら既定の C1 CU CA S1 SU VOID
  NWL INS REP ^Z (同マニュアルの一覧。短い機能的な略号で著作物には当たらない公算が高いが、公開資料から書き起こし IO.SYS からは取らない)。
  描く・消すのは状態が変わったとき・起動時・CL=0Dh のときだけ。
- **影響の洗い出し**: 全回帰 93 本 PASS (期待値の追随 3 本 = sgr_test `0711/0712` / lines30_test `0712` が 1 減 / fep_test の長文表示が
  23 行目まで。新設 `tools/sysline_test.js`)。東方 4 作のステートセーブ一致も無傷。bio100 の 31 本を変更前後のビルドで最後の画面まで
  比較 (`bio100_triage.js` に `QB_SHOT_DIR` を追加): 段階判定は 31 本とも同一。ラベルが見えるようになったのは **DADA と YY** (文字入力で
  進むテキストアドベンチャー = 実機でも出る)。ROLL100 はタイトルのロゴのアニメの位相だけずれた (`0712h` が 1 減って master.lib の消去が
  速くなったためとみられる。ラベルは出ず崩れなし)。その他の差は変更前のビルドどうしでも出る揺らぎ (8 本)。
- **ブラウザ実機確認** (ユーザー、プレビュー): VZ の最下行・ゲーム・ステートセーブとも問題なし。New Horizons の「DOS 画面が重なる演出」に
  ファンクションキー行が出るようになった (デモが最下行を消さないため。実機の DOS から表示オンのまま起動したのと同じ見え方)。
- **未対応**: SHIFT 中のシフト側ラベル (EZKEY 相当)・既定ラベル内の空白の位置 (推測)。

## [リモートキーボード 段階 0〜1: 別の端末に PC-98 のフルキーボードを出す] — 2026-10-09

- **発端** (ユーザー): ホストの物理キーボードに XFER 等を足すのではなく、へちま言語ラボの `/remote/` のように、同じ Wi-Fi の
  別の端末のブラウザに PC-98 準拠の仮想キーボードを出して使いたい。ペアリングは QR。最初はフルキーボード (テンキー付き)、
  いずれテンキーなし・ゲーム用の抜粋・2 台での二人プレイ。中継は案 B (QuuBee 専用の Worker) をユーザーが選んだ。
  仕様・段階計画 = `docs/remote_keyboard.md`。
- **段階 0 = キー押下の合流点 `keyHub`** (`bridge.js`): 元 (`kbd:<code>` / `pad` / `remote:<id>`) ごとに押下を覚え、最初の元で keyDown・
  最後の元で keyUp。パッドとキーボードで同じキーを押すと片方を離した時点でゲスト側も離れていた (許容していた) のを断った。
  副産物で物理キーボードの左右 Shift の片方を離しても押したままになる。FEP の編集キーは `keyHub.tap`。`qbDebug.keys()`。
- **送るのは PC-98 のキーコード (NKEY) そのもの**。受け手は `PC98_KEYMAP` を通さず keyHub へ注ぐので、XFER・NFER・カナ・GRPH・
  STOP・COPY・HELP・VF1〜5・テンキーの = , がそのまま届く。物理キーボードの経路とは独立。
- **送り手** (`web/remote/`): 盤面は `layouts/pc98-full.json` (NP2kai のキー名・刻印・かな刻印)。マルチタッチ、長押しのオートリピート
  (送り手が `r: 1` 付きの再 down)、指を滑らせると隣のキーへ、SHIFT・CTRL・GRPH の単独タップ = 次の 1 打だけラッチ、
  **CAPS・カナは機械式ロック** (1 回目で押し下げたまま・2 回目で離す。NP2kai の既定表はメカニカル扱いでないので送り手が押し続ける)。
  回線が開くたびに押し下げたままのキーを送り直す。画面の常時点灯 (Wake Lock)。
- **回線** (`web/remote/link.js`): WebRTC DataChannel で端末間を直結、SDP だけ中継。ラボの接続層を、受け手 1 対 送り手 N の宛先付き
  (`to` / `from`) に広げた。ページ読み込みごとの `sid` で「同じ端末の読み込み直し」を見分けて張り直す。
- **中継** (`relay/`、Cloudflare Worker `quubee-relay` + Durable Object): 受け手 1 + キーボード 4 まで・何も保存しない・Origin を見る・
  同じ id の入り直しは古い方を 4001 で閉じる。ローカルは `tools/devserver.js` に同じ規則の代役 (依存なしの最小 WebSocket) と、
  QR に載せる LAN の住所 `/api/dev-origin`。デプロイ手順 = `docs/deploy.md`。
- **受け手** (`web/player/remote-host.js`): 入力バーの ⌨ で QR のモーダル (状態・つながっている台数・New room・Stop)。部屋と ON/OFF を
  localStorage に覚え、QuuBee を読み込み直しても中継へつなぎ直す。モーダル中もリモートのキーは届く。回線が切れたら
  (DataChannel の close / ICE の failed) その端末の押下を全部離す。QR 生成 = qrcode-generator 1.4.4 (MIT、`web/assets/qrcode.js`、CREDITS 追記)。
- **検査で見つけて直したもの**: キーボードを閉じても受け手は ICE の時間切れまで「つながっている」と思っていた → 送り手が `pagehide` で
  回線を明示的に閉じる + 受け手は ICE の failed でも押下を離す。
- **実機確認 (ユーザー、プレビュー `remote-preview.quubee.pages.dev`)**: 機能する。盤面を実機に合わせて 9 点直した = テンキー右下の小さな
  RETURN (刻印 ↵) / テンキーの刻印は中央 / INS・DEL が上で ROLL UP・ROLL DOWN が下 / CTRL と CAPS は A の段に正方形で並ぶ
  (A の段が Q の段より 1/4 右へずれる) / STOP と COPY の間を空ける / 左下に CAPS・カナのランプ (機械式ロックなので送り手の状態そのもの) /
  テンキーの - / * + = ↵ は HELP と同じ色 / カナ刻印をカタカナに・シフト側 (ァィゥェォャュョッヲ、。・「」) を追加、英字のキーは
  下の辺の中央・記号のキーは右に 2 段。RETURN は逆 L 字 (clip-path、当たり判定も従う)。
  続けて実機の写真 (PC-9800 シリーズの標準キーボード、ユーザー提供・リポジトリには入れない) から寸法を取り直した = ファンクション
  キーは 1.25×1 の横長 (STOP・COPY・f·5 の後に 1/4 の隙間、vf·5 の右端がテンキーの右端と揃う) / 段のずれは 数字→Q 1/2・Q→A 1/4・A→Z 1/2
  (ESC 1.25・TAB 1.75・CTRL+CAPS 2・左 SHIFT 2.5) で、右端を BS 1.25・RETURN 1.75・右 SHIFT 2 で 15.5 に揃え INS の島と接する /
  カナ・GRPH は正方形、XFER の右はキーの無い板 / 大きな RETURN の刻印も ↵ / 文字・テンキー・スペース以外は全部同じ色 /
  刻印は 左辺の中央 = 英字・数字・記号、上辺の中央 = シフト側の記号、右辺の中央 = シフト側のカナ、下辺の中央 = カナ・濁点・半濁点・音引き。
  仕上げ: カーソルの矢印を太く大きく / カナ・カッコ等の刻印も他と同じ黒 / XFER の右の板は実機の構造上そう見えるだけなので描かない /
  ランプは四角い緑の発光にし、ラベルとともに少し右へ。
- **検証**: `tools/browser/remote_check.js` (ヘッドレス Chromium 2 ページ) 26 項目 PASS (2 回連続)・全回帰 92 本 PASS。
  **未確認**: 中継の本番デプロイと、実機 2 台 (同じ Wi-Fi) での直結。

## [fmgen SSG-EG patch 13 を保留 + 更新予告ダイアログ (ステートセーブ失効の 2026-10-10 告知)] — 2026-10-06

- **経緯**: New Horizons 体験版 (Deadline 2026) が途中で止まる真因は fmgen `Operator::KeyOn` の `ssg_phase_ = -1` (SSG-EG 無効でも残り、
  後から SSG-EG を有効化すると `Prepare` の assert が落ちて wasm 全体が Abort)。修正 patch 13 はブラウザ実機で確認済みだが、
  パッチを足すと互換識別子が変わり**利用者の既存ステートセーブが読めなくなる**。ユーザー判断で「予告してから 2026-10-10 (土) に有効化」。
- **patch 13 は `tools/np2kai_patches/pending/` に置く**。`build.sh` は直下の `*.patch` だけを適用し識別子のハッシュにも入れるので、
  pending は適用もハッシュ計算もされない = 予告の期間中のデプロイでセーブは失効しない (識別子 `…pfa31fa97a82e15ad` = 9/27 以降と同じ)。
  **罠**: 動作確認で `core/np2kai` の作業ツリーへ適用済みだったため `git apply --reverse` で外した。適用したまま build すると
  「識別子は旧値のままソースだけ変わったバイナリ」になる。有効化の手順は `tools/np2kai_patches/README.md`「保留中のパッチ」。
- **更新予告のモーダル** (`#notice-modal`、日英併記): ステートセーブを 1 件以上持つ人にだけ、起動時に 1 回 (閉じた時点で既読 =
  `quubee_notice_seen_20261010`)。2026-10-11 00:00 JST 以降は出さない (`STATE_NOTICE_UNTIL`)。セーブの有無は `QBStateDB.count()` (新設)。
  Esc / OK / 背景クリックで閉じ、表示中はゲームへキー・パッド入力を送らない。IndexedDB / localStorage が使えない環境では出さない。
- **検証**: ヘッドレス Chromium で 8 ケース (セーブ無し=出ない / 有り=出る・OK にフォーカス / Esc / 再訪=出ない / 390px 幅 / 10/11 以降=出ない /
  10/10 23:59=出る) を確認、全回帰 92 本 PASS。**ダイアログはデプロイしないと利用者に届かない** (コミットだけでは出ない)。
- **有効化の日 (10/10) の手順**: `git mv` で pending から本線へ → `bash emscripten/build.sh` → 全回帰 → `docs/deploy.md` の手順でデプロイ。
  次の告知に流用するなら `NOTICE_SEEN_KEY` の版数と `STATE_NOTICE_UNTIL`・文面を差し替える。

## [INT 21h の追加 (PC98PLAYER との突き合わせ): 56h・5Ah/5Bh・1Bh/1Ch・54h/2Eh・66h・67h・68h/6Ah] — 2026-10-02

- **発端**: PC98PLAYER 260930 版のソース (MIT) と比べ、QuuBee に無い INT 21h のうち実害の出うるものを選んだ。
  需要は先に `tools/compat_survey.js` で測った (80 書庫 125 対象): **INT 21h の未対応は 0 件** (AH=57h は前回実装済み)・
  EMS 0・NUL/DUP2 0。浅い計測 (無入力で数回進めるだけ) なので「呼ばれた実績はない」止まり。実装は需要待ちにせず、
  安価で実害が読めるものだけ入れた (保険)。FCB 系 (13h〜17h・24h・27h・28h) は需要待ちのまま。
- **56h Rename** (一時ファイルに書いて名前を変える保存型): 新名が既にあれば 5 / 旧名が無ければ 2 / 新名の親が無ければ 3。
  **5Ah** 一時ファイル (DS:DX のバッファを「ディレクトリ + QBnnnnnn」へ書き直す) / **5Bh** 排他作成 (既にあれば 80)。
  **1Bh/1Ch** ドライブ情報 (AL=8・CX=512・DX=7FFFh・DS:BX=メディア ID F8h) は AH=36h と同じ定数を共有 (食い違うと空き容量判定が矛盾する)。
  **54h/2Eh** ベリファイ フラグ (覚えるだけ) / **66h** コードページ (932 固定。932 以外への設定は失敗) /
  **67h** ハンドル数 (DOS_HANDLE_MAX=32 以内だけ成功・超えたら 4 = 嘘の成功にしない) / **68h・6Ah** コミット (実際に fflush)。
- 見送り: **AH=1Fh/32h の合成 DPB** (PC98PLAYER は返すが、QuuBee は A: を意図してリモートドライブ扱い = DPB なし。FD ファイラ Ver.3.13 のため)・
  **空き容量の設定 knob** (QuuBee の AH=36h は元から固定値で、ホストの容量は見せない。困るタイトルが出るまで保留)・
  5Ch/5Dh〜5Fh (PC98PLAYER も 5Dh〜5Fh はエラー)。
- 回帰 = 新設 `tools/dos_misc_calls_test.js` (23 項目。ソース `tools/dos_misc_calls/misc.asm`)。

## [INT 21h AH=6Ch・59h・65h (Issue #6 の前半) + 純正 COMMAND.COM 流リダイレクトの需要計測] — 2026-09-27

- GitHub Issue #6 (純正 MS-DOS 6.2 の COMMAND.COM で `type` が失敗し "Extended Error 1") の前半。
  **AH=6Ch** 拡張オープン/作成 (あるとき 失敗/開く/置き換える × 無いとき 失敗/作る、CX に処置)・**AH=59h** 拡張エラー
  (直近で CF=1 を返した INT 21h の AX をディスパッチの後処理で記録し、種類・推奨処置・場所を DOS の表どおりに)・
  **AH=65h** 拡張国別情報 (日本 81・コードページ 932、大文字表・ファイル名大文字表・禁止文字表・照合順序表・DBCS 表の
  ポインタ = 低位 linear 0xD00〜0xEC7、大文字化 20h〜22h/A0h〜A2h・Y/N 判定 23h)。
- 後半 (NUL 装置・DUP2 による標準ハンドル 0〜4 の差し替え = JFT 化) は見送り。ユーザー判断: ファイル入出力の土台に
  手を入れる危険に対し、フリーソフトの外部コマンド実行は COMSPEC /C (ミニシェルで対応済み) が大半のため。
  代わりに需要を測る: `np2kai_debug_stdprobe` (NUL を開いた・標準ハンドルへ DUP2 した回数) を足し、
  `tools/compat_survey.js` が記録。コーパス 80 書庫 125 対象で **どちらも 0 件** (AH=6Ch/59h/65h も 0 件 =
  効き目は未見のソフトへの保険と Issue の症状)。
- 回帰 = 新設 `tools/dos_ext_calls_test.js` (12 項目)。全 91 本 PASS。
- **AMEL の AMEL88PR.BAT を最初に Run すると無音** (ユーザー報告。AMELMIDI.BAT を一度 Run した後なら鳴る): MIDI を使うかの
  判定 (`batscript.js usesMidi`) が選んだ .bat の行しか見ておらず、AMEL88PR.BAT は `amelmidi ...` (呼び先の AMELMIDI.BAT が
  MIDRV を起動) だけなので soundfont を読まずに起動していた。呼び先の .bat (`call` あり/なし、入れ子 4 段・循環ガード) まで
  たどるように。回帰 batscript_test 20b。ヘッドレスブラウザで新しいページの最初の Run が soundfont を読むことを確認、
  ブラウザ実機で初回から鳴ることをユーザー確認。

## [.bat を C が実行時に解釈する (作り直し) + リダイレクト/パイプ + AH=57h] — 2026-09-27

- **発端**: PC98PLAYER (MIT) の取り込み候補を、手持ちのコーパスで需要を数えてから選ぶ (`tools/compat_survey.js`
  を新設: 書庫を展開し、通る .bat か実行ファイルを headless で走らせて INT 21h の未対応・XMS/EMS/INT 33h の問い合わせ・
  終了/色数を記録)。80 書庫 125 対象で INT 21h の未対応は AH=57h (2 書庫) だけ・EMS 0。.bat 52 本の静的集計では
  FOR/IF EXIST/COPY は 0 本で、実害は「実行のされ方」にあった: JS が事前に文の列へ直す方式なので `<FPENT` や
  `| LBMP` がそのまま引数に漏れる (life98 の 5 本が Usage/Read Error)・%VAR% の IF で退避・TYPE/DEL/PAUSE を黙殺。
  ユーザー判断で .bat 解釈を作り直し (見つからないコマンドはメッセージ・リダイレクト/パイプ・内部コマンドを入れる)。
- **段階 A** (`native/dos_batch.c`): シェルの「次コマンド?」のたびに C が .bat の次の行を読み、%0〜%9・%%・%VAR% を
  展開して実行。IF の後ろは任意のコマンド・GOTO/CALL/SHIFT/EXIT・CALL なしの .bat は制御を渡す・外部プログラムは
  カレント → PATH → 書庫全体の順に探し、無ければ "Bad command or file name"。.bat の置き場所をカレントにして始める。
  PAUSE のキー待ちはシェルに AX=3 (AH=08h) を足した。状態は固定長構造体 1 つ = ステートセーブの BATR 区画
  (区画の無い古いセーブは旧方式の文列で続行)。ブラウザは外部コマンド 1 つだけの単純な .bat 以外を新方式に
  (`isSimpleLaunch`)、本体の見つからない .bat も Run できる。旧/新の比較 = `tools/bat_ab_compare.js`
  (49 本中 42 本同一・差は RTC 由来の揺らぎ = 同方式 2 回でも違う・新方式でだけ走る 4 本)。
- **段階 B**: TYPE・DEL・REN・MD・RD・COPY (連結・ワイルドカード)・XCOPY・DIR・FOR (中の GOTO でループを抜ける)・
  COMMAND /C・引数なし SET。**プログラムからの COMSPEC /C** は合成スタブ (.COM/.EXE だけ) をやめ、ミニシェルを子として
  立てて同じ解釈器で 1 行を実行 (文脈に持ち主の PSP・シェルに AX=4 = 終了を追加)。
- **段階 C**: INT 21h に標準入出力の差し替え層 (積み上げ式。handle 0/1 と AH=01/02/06/07/08/09/0A/0B、IOCTL 4400h・
  AH=42h も)。解釈器は < > >> NUL を取り出し、外部プログラムには差し替えを積んで EXEC、内部コマンドの出力は直接
  ファイルへ。パイプは一時ファイル経由。**life98 のライフゲームが動く** (LBMP は標準入力を BMP として読んでみて
  違えば AH=42h で先頭へ戻して読み直す — lseek もファイルに効かせて解決)。
- **段階 D**: INT 21h AH=57h (開いたファイルの日時の取得・設定)。集計し直してコーパスの INT 21h 未対応は 0 件。
- 回帰 = 新設 `tools/bat_runtime_test.js` (40 項目・life98 は書庫があれば)。全 90 本 PASS。
  `docs/dos_hle_gaps.md` の COMMAND.COM・COMSPEC・リダイレクトの節を書き直し。**ブラウザ実機確認済** (ユーザー:
  東方 game.bat・TW212・MUAP は従来どおり、life98 と AMEL の amel88pr.bat が新しく動く)。メッセージは英語版の文言のまま。

## [ステートセーブ 段階 G — UI] — 2026-09-27

- **入力バー** (設定の歯車の手前): ⤓ クイックセーブ / ⤒ クイックロード / ▦ 一覧。セーブできるゲームの実行中だけ出す
  (readme 表示・音楽再生中は隠す)。押した後はボタンからフォーカスを外す (Space/Enter がボタンを押し直さず、ゲームへ届く)。
- **トースト** (ゲーム画面の下寄り): 結果を 5 秒。ロードには「元に戻す」(読み込む前の状態へ。消えたら worker の控えを
  捨てる)、クイックセーブの上書きには「元に戻す」(1 つ前のクイックセーブへ)。断ったとき (FEP で変換中・以前の版のセーブ等)
  は理由を出す。一覧のモーダル (backdrop-filter) の下に隠れないよう body 直下の fixed 配置にし、表示のたびにゲーム画面の
  位置へ合わせる (幅の変化にも追従・画面内に寄せる)。前のトーストの期限切れ処理は次の操作の前に済ませる (後だと、いま
  取ったロードの控えを捨ててしまう)。
- **一覧** (モーダル「State Save / Load ステートセーブ / ロード」): クイック + 手動 3 枠 (ユーザー判断。保存の仕組みは 1〜8
  を持てるが出すのは 3 まで)。各枠 = 縮小画像・日時・ロード / セーブ (手動枠の上書きは 2 度押しの確認) / 削除 (同)。
  開いている間はゲームを止める (選んでいる間に進まない)。Esc・枠外クリックで閉じる。キー・パッドはゲームへ送らない。
  幅が足りなければ 2 列。
- ブラウザ実機確認 (ユーザー): 機能する・MIDI も問題なし・記号も分かりやすい。受けて 3 点直した: 一覧の「開いている間は
  ゲームを止めています」を削除 (状況から明らか) / 枠のボタンを言語非依存のアイコンに (⤒ ロード・⤓ セーブ・× 削除、
  マウスを乗せると日英の説明。確認中は赤地の「⤓?」「×?」) / トーストと断った理由を日英併記に (「元に戻す」は Undo 併記)。
  STG でマウス操作はつらい (ユーザー) → キーボード・パッドの割り当ては次の課題。
- 確認 = 新設 `tools/browser/state_ui_check.js` (ヘッドレス Chromium で TW212 を起動して一連の操作・撮影。準備は冒頭)。
- 残り: キーボードのショートカット・ゲームパッドへの割り当て (キー選びから相談)。

## [ステートセーブ: RS-MIDI の確認 + 破棄した MIDI ハンドルの use-after-free の修正] — 2026-09-27

- **RS-MIDI (シリアル) の控え**: TW212 の TWMIDI.BAT (MIDDRV -X1) で曲が鳴っているところでセーブ → 無関係の IDLE
  セッションへ読み込み。合成器のチャンネル設定は全ハンドル・全チャンネル (32 項目) が読み込み直後に一致し、その後も
  シリアルの MIDI バイトが届いて鳴る。役割ごとの控え (段階 F) で足りていた。
- **use-after-free (普段から起きていた)**: 「MIDI 無効で起動 → ロード直前に MIDI を有効化 → 読み込み」で読み込みが
  戻らない (opna_sfload の malloc で止まる)。AddressSanitizer 入りのビルドで追うと、statsave のロードは sound_reset の
  後で mpu98ii_reset が MPU の MIDI ハンドルを作り (= 音声ストリームに vermouth_getpcm を登録)、続く COM 区画
  (flagload_com) がそれを破棄して作り直す。登録を外す API は無く、破棄したハンドルは次の sound_reset まで登録された
  まま = 次の MIDI 送信の sound_sync が解放済みメモリを読み書きしていた。**起動時から MIDI 有効の普通のケースでも同じ
  報告が出た** (たまたま壊れた領域が使われずに動いていた。解放した領域が同じ大きさの新しいハンドルに使い回されると、
  1 つのハンドルを 2 回鳴らしうる形でもあった — こちらは確かめていない)。修正は QuuBee 側だけ: 破棄では合成器等だけ
  捨てて本体を残し (midiout_get は NULL)、本体は sound.c が登録を全消去する直前に呼ぶ soundmng_reset で解放する
  (qb_midi_reap)。ASan 入りでステートセーブ系 6 本すべて報告 0。
- **ブラウザ**: IndexedDB の記録にセーブ時の設定 (音源・MIDI) を持たせ、MIDI を鳴らしていたセーブを MIDI 未ロードの
  セッションで読むときは先に soundfont を読み込む (これまでは無音。上の修正で後から有効にしても鳴るようになった)。
- テスト用の読み出し口 (np2kai_debug_midi_ch) のパン: TSF の getter が確保済みチャンネルで panOffset - 0.5 を返す
  (正しくは + 0.5・未確保は 0.5) ため、使っていないチャンネルが「未確保」と「確保済みの中央」で違う値に見えていた。
  読み出し口で正しい値を求める。
- 回帰 = 新設 `tools/statesave_rsmidi_test.js` (TW212、上の 2 ケース。修正前は MIDI 後有効化のケースが戻らない)。
  ASan の確認手順 = 新設 `tools/asan_check.sh <テスト名>...` (別ビルドを作って写しの上で回す。初回約 3.5 分)。
  全 89 本 PASS。

## [ステートセーブ 段階 F (東方 4 作) + TH02 の MIDI が Mate-X で鳴らない件の根治 (patch 12)] — 2026-09-27

- **段階 F**: `tools/statesave_touhou_test.js` = TH02〜05 を公式配布書庫から展開し、タイトル・ステージ開始直後・
  弾の多い場面・ゲームオーバーでセーブ → 無関係のセッションで読み込み、続き 400 フレームを比較。FM の 15 場面は
  画面・音声とも 1 サンプルも違わない。最初は全場面でずれた → A と B を 1 フレームずつ並走させ statsave の区画ごとに
  差を取る方法で、本家の不具合を特定して修正: **patch 11** (fmgen の SSG エンベロープのポインタ未復元 / ロード後の
  bind が控えのレジスタを fmgen へ書き直してキーオン等がやり直し / 86+CS4231 で拡張ポートの有効状態を CS4231 の旗で
  上書き) と **patch 09 の追記** (uPD4990 の bind が HRTIMER を張り直す)。MIDI の控えはハンドルの役割 (MPU/シリアル)
  で対応づけ (statsave のロードでハンドルが作り直され順番が変わる)。ボス戦はユーザー判断で確認不要に。
- **TH02 の MIDI(MPU) が Mate-X 構成・高い倍率で鳴らない (ユーザー報告: x24 以下なら鳴り x25 以上で鳴らない)**:
  ユーザーの「.bat の段階で分岐しているのでは」から追跡。`zun ongchk` の分岐は倍率によらず同じで、違ったのは
  `mmd /D /K /M12` の常駐 (x25 で code=1 終了)。MMD 2.2f のメッセージを tty から拾うと「INT2: MIDI ボード接続
  調査中... 接続されていません」→ INT1/0/5 も全滅 →「INT 番号が他の機器と重なっています」。MMD を逆アセンブルすると
  INT の判定は「ベクタとマスクを設定 → `out 5Fh` x 4000 回のループ中に Clock to Host (テンポ 250・タイムベース 48
  = 5ms 周期) の割り込みが来るか」。NP2kai の 5Fh は固定 20 クロック = 倍率を上げるほど実時間で短く、倍率 22 前後で
  5ms を切って INT2 に失敗していた。ちびおと構成は INT5 (IRQ 12 = 86 ボードの FM タイマ) に偶然便乗して鳴っており、
  Mate-X 構成ではそれが「重なり」として断られていた。**patch 12**: 5Fh を実時間 約 1.3us 分のクロックに (実機は約
  0.6us のウェイト + I/O サイクル。実測値ではなく MMD の要求 1.25us 以上を満たす妥当な値)。倍率 20〜38 で MMD が本来の
  INT2 で常駐 (割り込みベクタで確認)、**ブラウザで倍率によらず鳴ることをユーザーが確認**。速度差はばらつきの範囲、
  副作用として 5Fh で待つソフトのタイミングが実機寄りに変わる (Suika3 のベンチの画面ハッシュが変わった)。
  回帰 = 新設 `tools/th02_midi_test.js` (Mate-X・倍率 27/38)。
- 残り: RS-MIDI (シリアル) の MIDI ハンドルがロード後に作り直されて控えが届かないことがある件 / 段階 G (UI)。

## [ステートセーブ (フェーズ 2) 段階 A〜E — NP2kai statsave + HLE-DOS 区画 + 保存ファイル + IndexedDB] — 2026-09-27

目標は東方旧作 (TH02〜05 体験版) での STG の練習。形式はビルドに依存しない (NP2kai の statsave + QuuBee
独自の区画)。手順書 = `~/plan_np2kai_bump_and_statesave.md` のフェーズ 2。動機になった Win11 用アプリ
PC98PLAYER (MIT) のソースも読んで比べた (「ロード失敗時は元に戻す」を取り入れた。比較 = memory
reference_pc98player)。ブランチ `np2kai-bump` (フェーズ 1 に積む。デプロイはしない = ユーザー判断)。

- **A. NP2kai 区画**: `statsave_save()`/`_load()` は名前を控えてフラグを立てるだけで実処理はフロントエンドの
  ループが `statsave_*_d()` を呼ぶ作り → bridge で即時に呼ぶ (`np2kai_state_np2_*`)。**patch 09**: 高精度
  タイマ `NEVENT_HRTIMER` が statsave のイベント表に無く、全タイトルでロードが WARNING (0x80) になり IRQ15 と
  BDA 0x04F1 の刻みが止まっていた (HRTIMER はポート 0x128 の bind で常に動く) → 表に登録 + 関数内 static の
  分周カウンタを構造体へ。
- **B. QuuBee 区画** (`native/qb_state.{c,h}`): "QBST" + 区画 (タグ + 版 + 長さ)。変数は「大きさ + 中身」で書き、
  大きさが食い違えば読み込み失敗 (配置の変わった構造体を黙って誤読しない)。DI21 (tty・キー定義・キー待ちと行入力の
  途中経過・DTA・カレント・開いているファイル・FindFirst) / DLDR (EXEC スタック・MCB・PSP・バッチの実行位置・環境
  変数・音楽セッション・stage) / XMS_ / M33_。開いているファイルはパス・モード・位置で開き直す (書き込みモードは
  中身を消さないモードで)。FindFirst は読み進めた件数から開き直す。キー待ちは「IP を戻して次フレームで INT 21h を
  やり直す」作りなのでフレーム境界では常に INT 21h の手前 = 途中経過の値を戻せば続く。**断るのは FEP 変換中だけ**
  (手順書は XMS 確保中・FindFirst 途中・キー待ち・INT 23h 中・INT 33h 使用中も断る案だったが、どれも値の保存で足りた)。
- **C. 音声**: 先頭 ~16000 サンプル (約 0.37 秒) が食い違う原因は手順書の見立て (ホスト側バッファ) ではなかった。
  statsave のロードは既に sound_reset で溜まりを捨てている。欠けていたのは A 側の「合成済みで未再生」の分と、
  合成が CPU を追いかけていた遅れ (lastclock の付け替え)。**patch 10** (`sound_pending_get/set`) + SND_ 区画で
  差し戻す = **ロード後の音声が保存しなかった場合と 1 サンプルも違わず続く**。
- **D. MIDI の控え** (`native/qb_tsf.c`、MIDI 区画): 合成器の内部は保存せず、TSF が反映する設定 (バンク・音色・
  音量・エクスプレッション・パン・サステイン・RPN 0〜2・RPN の選択・ピッチベンド) の最後の値をハンドルごとに
  控え、ロード後に全音停止 + 初期化を送ってから送り直す。データエントリは RPN ごとに控える (生の CC6/38 は
  直前の RPN 選択で意味が変わるので再生しない)。
- **E. 保存ファイル** (`web/player/statefmt.js`、worker・メインスレッド・headless 共通): gzip(ヘッダ JSON +
  縮小画像 160x100 + NP2K + QBST + FILE (= /run の全ファイル))。**NP2K は疎な形** (ゼロだけの 4KB ページを
  省く): statsave は拡張メモリ込みで 36MB あり、そのまま gzip すると保存・読み込みで 300〜400ms ずつかかった
  → 保存ファイル ~11KB (T.COM)・**セーブ ~210ms・ロード ~170ms** (headless)。ヘッダの互換識別子 (NP2kai の
  コミット + パッチ一式のハッシュ、build.sh が `native/qb_build_id.h` に生成) が違うセーブは断る。ロードは
  「今の状態を取っておく → 適用 → 失敗したら戻す」。取っておいた状態は「元に戻す」に使う (worker が保持)。
  保存先は IndexedDB (`web/player/statedb.js`、キー = ゲームの識別子 + 枠。クイックは上書き前を quick-prev に
  1 つ残す)。ゲームの識別子 = Run したファイルの名前と中身の SHA-256。ロード後はファイル一覧を巻き戻った /run に
  追随させる。UI は段階 G なので当面は `qbDebug.save(slot)` / `load(slot)` / `undoLoad()` / `slots()`。
- 回帰: `statesave_test` (一致テスト: カウンタ・ファイル・画面・音声全区間) / `statesave_dos_test` (書き込み
  ハンドル・FindFirst 途中・行入力の打ちかけ・XMS 確保中・バッチの TSR→子→ECHO。B は無関係の IDLE セッション
  から読む = 同じプログラムで起動すると偶然一致する罠。区画を読まない版で全場面落ちることを確認) /
  `statesave_midi_test` / `statesave_file_test` (保存ファイル経由の一致・互換識別子で断る・失敗時の巻き戻し・
  元に戻す・識別子)。ビルドまたぎ = `tools/statesave_cross_build_check.sh` (無害な変更の別ビルドと双方向に読めて
  続きが一致)。全 86 本 PASS。
- 残り: F (東方 4 作の場面) / G (UI)。

## [NP2kai 追従 — 5939e0c6 (NP21/W rev.101〜104) へ・ADPCM 退行の修正・patch 07 の移し直し] — 2026-09-27

ステートセーブ (次段) の形式は NP2kai の構造体レイアウトに依存するため、公開前に最新版へ追従した。
手順書 = `~/plan_np2kai_bump_and_statesave.md` (claude.ai での事前調査) のフェーズ 1。
ブランチ `np2kai-bump`。

- **サブモジュール eebb95c0 (2026-05-09) → 5939e0c6 (2026-09-05)**。26 コミット先行・単純な遅れ。
  NP21/W rev.101〜104 の取り込みを含み、QuuBee がビルドするコア部分で約 180 ファイル。CMake は本家新設の
  `sound/ymzadpcm{c,g}.c` を `SOUND_SOURCES` に追加 (無いとリンクで未定義)。`cbus/*.c` 等は GLOB。
- **patch 04/05 を削除 = 本家で解決済み**。05 (LIO GCIRCLE の円弧・楕円) は**本家が QuuBee の実装を
  取り込んだ** (`LICENSES/LICENSE-LIO.TXT` に「参照元 QuuBee、MIT © msonrm」)。`lio_gcircle_test` PASS、
  04 (GSCREEN の表示ページ) は MIMPI + KNGNACHT.mid のミキサー画面が 04 なしで全表示されることを headless で確認。
  LIO は本家で他にも前進: GPAINT1/2 (A9h/AAh、塗り) と GROLL (AEh) が新規実装 (旧版は分岐がコメントアウトで
  塗りが無かった)、GLINE/GPUT1/GPSET も書き直し。GCOPY はファイルのみで分岐はまだコメントアウト。
- **新 patch 08 = 本家の ADPCM 退行 2 件** (rev.103/104 merge a14bb65 で混入)。症状はちびおと (86+ADPCM)
  の ADPCM が無音: FMP は起動時に ADPCM RAM へ 23 バイト書いて読み戻し、一致しないと「ADPCM 無し」として
  音色を送らない。
  1. `adpcm_readsample` のメモリ読み出し判定が `(ctrl1 & 0x60) == 0x20` から `!(ctrl2 & 2)` (RAM 種別
     ビット) に書き換わっていて、FMP の設定 (ctrl2=0x02) では読み戻しが常に 0。
  2. 新設の CPU FIFO が共用体で ADPCM RAM (`buf[0x20000..]`) と重なり、control1 のリセット (0x01) の度に
     RAM を壊す (x1-bit モードのビット 4 プレーン = `'T'` が `'D'` に化ける)。
  見つけ方: `adpcm_beepgain_test` の「ADPCM 音量 0⇄128 で音が変わる」検出力ガードが落ちた → 旧版と新版に
  同じプローブ (OPNA 拡張レジスタの読み書き) を入れて FMP の操作列を並べ、読み戻し値の差 (0x54→0x44) から
  2 を特定。修正後は操作列が旧版と完全一致。3 件目の疑い (CPU FIFO へのデータ投入が delta レジスタの case に
  入っている) は CPU 直流しモード専用で QuuBee の扱うドライバが使わないため未修正。3 件とも本家への報告候補。
- **patch 07 (CPU メモリ fast path) の移し直し**。本家は `memp_*_fast` (MMIO 登録表で直アクセス可否を判定する
  out-of-line 関数) を新設したが、07 なし (L0) は Suika3 10.2ms / Ray 16.8ms と旧版 (7.7 / 9.3) より大幅に遅い。
  - 物理アクセスは固定の 2 窓を inline で直アクセスし、窓の外は本家 `memp_*_fast` が判定後に呼ぶのと同じ
    `*_slow` へ直接落とす (static を外して公開)。本家の既定の MMIO 登録は窓のちょうど外側 = 意味論は同一。
  - 本家の登録表を inline で引く版も作って A/B: **固定窓の方が Suika3 3%・Ray 1% 速く、wasm も 130KB 小さい**
    (表の判定が呼び出し箇所ごとに展開される)。固定窓を採用。
  - 安全装置: 窓の上限を幅別に引き算済みのグローバルで持ち、窓と重なる MMIO が `memp_mmio_range_add` に
    来たら窓を空にして全部 `*_slow` へ (stderr 警告、次のリセットで張り直し)。一時フックで発動・解除を確認。
    拡張メモリ 0 のとき `EXTLIMIT16 - 1` が 0xFFFFFFFF へ回り込む旧 07 の潜在バグもこれで解消
    (QuuBee は常に 32MB なので実害は無かった)。
  - 命令フェッチ / 実モード vmemory・load_segreg の逐語インライン / 16bit 直接ディスパッチは、コピー元が
    本家で不変なのを確認してそのまま移植。
  - 結果 (旧版と交互に計測): **Suika3 7.24〜7.32ms (旧 7.65〜7.73、約 5% 速い) / Ray 9.24〜9.29ms (旧と同等)**。
    画面ハッシュは Suika3 8b3d55d7 / Ray a30e6dc5 で L0・旧版と一致。wasm 1.38MB (旧 1.39MB)。
- `tools/bench_ray.js` が計測後の画面ハッシュも出すように (CPU 最適化 A/B の挙動不変チェック用)。
- 回帰: **全 82 本 PASS** (旧版の基準も 82/82。手順書にあった「既存の FAIL 2 本」は claude.ai 環境の事情で、
  手元では再現しない)。所要 138s → 122s。
- ライセンス: 新たにビルドに入った本家ファイル 7 本 (`cbus/boardws.c`・`cbus/cbuspnp.c`・`sound/ymzadpcm{c,g}.c`・
  `lio/{gpaint,groll,gcopy}.c`) はいずれも本家の包括ライセンス (NP2 developer team、BSD-3-Clause) に該当。
  GPL の混入なし。CREDITS.md の NP2kai 節に包括ライセンスの全文・LIO の経緯・ビルド対象の版を追記。
- 後の候補: 本家の新オプション `USE_CPU_BULKREP` (REP 系命令の一括処理と思われる) は挙動が変わりうるので未採用。

## [GitHub issue 対応 — EXEC の e_maxalloc honor / 名乗る DOS バージョンの設定] — 2026-08-28

外部からの issue 2 件 (報告者 vyv03354 氏) の対応と、自動セキュリティ PR 1 件の判断。

- **issue #5: EXEC (INT 21h AH=4Bh) が MZ ヘッダの `e_maxalloc` を無視していた**。ベクターの
  MAG.EXE を
  ```
  MAG
  MAG
  ```
  と 2 行書いた .bat から実行すると「メモリが足りません」、1 行なら通る、という報告。**真因は経路の
  非対称**で、報告者自身がコメントで特定していた: 直接実行と .bat 単一コマンドは staging
  (loader-start) 経路で `e_maxalloc` をクランプするが、複数コマンドはミニ COMMAND.COM →
  INT 21h/4Bh 経路に切り替わり、そちらは `qb_dos_exec_load` が `e_maxalloc` を**読んでさえ
  いなかった**ため最大空きブロックを丸ごと子に渡していた。`e_maxalloc` が小さい EXE (LSI C-86 系に
  多い) は起動直後の AH=48h が「空きゼロ」で失敗する。
  - 直接実行経路と同じクランプを 4Bh 側にも実装:
    `PSP(0x10) + body + clamp(e_maxalloc, e_minalloc, 空き)`。スタック頂点は必ず収め、
    余りは AH=4Ah の縮小と同じ手順で末尾を空き MCB へ分割する (tail が元の `Z` 標識を継ぐ)。
    `e_maxalloc=0xFFFF` (大半の EXE の既定) では従来どおりブロック全取りなので回帰は無い。
    COM は実 DOS どおり丸ごと取る (ヘッダが無く申告値も無いため)。
  - あわせて**子 PSP:2 (top of memory) を実際に割り当てたブロックの直後**にした。従来は固定で
    `0xA000` を書いており、終端ブロックを丸取りする場合は一致するが、ブロックを絞ると MCB と
    食い違う上限を子に見せてしまう (PSP:2 から空きを算定する旧来型プログラム対策)。
  - 回帰 **新設 `tools/exec_maxalloc_test.js`**: 報告と同じ「2 行の .bat」経路で、`e_maxalloc` が
    小さい子 (AH=48h が成功すべき) と `0xFFFF` の子 (失敗すべき = 全メモリ所有) を両側から挟む。
    **修正前のバイナリで落ちることを確認済み** — そのとき両子とも `block=40186 para` を丸取りし、
    小さい申告の子のマーカが失敗を示す = 報告の症状そのもの。
- **issue #3: 名乗る DOS バージョンを設定可能に**。INT 21h AH=30h が DOS 5.00 決め打ちで、自前で
  版数を検査する MS-DOS 6.2 の標準コマンドが「DOSのバージョンが違います」で弾かれるという報告。
  - **既定は 5.00 のまま据え置き** (90 年代ソフトの大半は 3.30 以上を期待するだけで、5.00 が最も
    無難な中庸)。実体は `bridge.c` の `g_qb_dos_version` (packed = major<<8 | minor)。
  - **設定ダイアログには出さず `qbDebug.dosver('6.20')` のみ**の上級者オプションとした (持ち込んだ
    DOS のツール群に合わせる用途に限られ、設定画面に出すほどの需要が無いという判断)。`'6.2'` も
    `'6.20'` も minor=20 に解釈する (DOS の言い方に合わせた)。worker 経路にも配線。
  - **AX=3306h (true version) も同じ値を答える**ようにした。従来は AH=33h の `default` に落ちて
    BL/BH が未定義のまま返っており、版数だけ変えても片手落ちになるため (SETVER 迂回で真の版数を
    訊く経路)。
  - 回帰 **新設 `tools/dosver_test.js`**: ゲスト側 COM から AH=30h と AX=3306h の両方を観測し、
    既定 5.00 / 設定後 6.20 / 不正値は既定へ戻す、を確認。JS 側の文字列パーサも併せてガード。
- **PR #4 (自動セキュリティ修正、OrbisAI Security) は close**。`OEMSTRCPY` の `sprintf` を
  `snprintf(s1, sizeof(s1), ...)` にする 1 行。**報告された脆弱性はこのコードベースには存在しない** —
  ビルド対象の呼び出しは 10 か所 (`cbus/ideio.c` 5・`io/pcidev.c` 4・`cbus/gpibio.c` 1) で、すべて
  コンパイル時リテラル (最長 `"bios9821.rom"` = 13 byte) → `OEMCHAR[16]` 配列であり、攻撃者制御の
  文字列は流れ込まない (唯一の非リテラル `debugsnapshot.c:622` は CMakeLists で非ビルド、
  `misc/test_milstr.c` は上流の単体テスト)。加えて**マクロ引数への `sizeof` は将来ポインタを渡した
  瞬間に 3 文字へ黙って切り詰める**ため、存在しない overflow と引き換えに実在する silent truncation
  を持ち込む。丁寧な説明を添えて close し、代替として既存の `milstr_ncpy(dst, src, sizeof(dst))`
  イディオムに言及した。
- 回帰 **全 82 本 PASS** (新規 2 本を含む)。

## [keymap v2 追随 — 配列とレイアウトの分離 (engine 2.0.0 / hechima 0.19.0)] — 2026-08-02

labo 指示書 docs/hechima_v2_quubee_handoff.md への追随。**キーマップの形式が v2 になり、JIS/US が
「配列」ではなく「レイアウト」の選択になった**のが本体。配列が決めるのは**役** (`holder1` = 左親指、
`holder2` = 右親指 など) までで、それをどの物理キーに置くかは環境の関心事なので、ホストが
`decodeKeymap(json, { layout })` で渡す。きっかけは iPad で NICOLA JIS が打てないこと — `無変換` /
`変換` / `英数` / `かな` を iPadOS が入力ソース切替に予約していてアプリに届かないのだが、v1 では
配列ファイルが物理キーを名指ししていたため**配列の不備のように見えていた**。

- **差し替え (同一コミット必須の 3 点セット)**: keymap-engine.js **1.6.0 → 2.0.0** / hechima.js
  **0.16.0 → 0.19.0** / **keymaps JSON を v2 形式へ総入れ替え** (labo main **89d8cbc**、ローカル
  checkout から vendoring)。hechima.d.ts も更新。hechima-wasm/mozc.data は v0.2.0 据え置き・cb 変更なし。
  **版ゲートは相互に非互換** — v1 の JSON を v2 エンジンに渡すとエラー、v2 の JSON を v1 エンジンに
  渡してもエラーになるので、1 つでも古いと動かない (旧版では「黙って無視」だった罠が明確なエラーに
  なったのは改善)。
- **配列ファイルが 14 本 → 7 本**: `naginata_jis.json` + `naginata_us.json` → `naginata.json` の要領で
  1 配列 1 ファイルに。新規 **`oyayubi_pyun_1key.json`** (親指ぴゅん 1キー版 — 遠藤諭氏の
  親指シフトキーボードエミュレータ DOS/V 版 OKPV.ASM v0.80 (1992) の AT キーボードモードを機械復元
  したもの) が加わり、設定 UI にも出した。配列名から JIS/US 表記が消えた
  (`ローマ字(QWERTY JIS)` → `ローマ字（QWERTY）`)。
- **QuuBee 側のコード変更 (2 か所 + デバッグ API)**: `bridge.js` の `setFepLayout(name, kbLayout)` が
  `decodeKeymap(raw, { layout, onDiagnostic })` を呼ぶ形に。設定パネルの `applyKanaLayout` は
  `${配列}_${region}.json` のファイル名連結をやめ、配列名と layout を別々に渡す。
  `qbDebug.layout('nicola', 'jis')` の第 2 引数も同じ。**設定パネルの Keyboard (US/JIS) は残した** —
  これは PC-98 側ではなく利用者の手元の物理キーボードの話で、NICOLA の親指キーが
  US = スペース/右Alt、JIS = 無変換/変換 に切り替わる (渡さないと US で親指シフトが死ぬ)。
  読み込み診断 `onDiagnostic` は `console.debug` 送り (`qbDebug.verbose(1)` で前面化)。
- **未着手だった追随 3 件も同梱**: engine **1.8.0** (役に載ったスペースの単打が死ぬ = NICOLA JIS で
  Space が無反応)・**1.9.0/1.10.0** (アクション文字列パーサの 1 本化 — `specialActions` の
  `toggleInputMode` が黙って落ちていた) / hechima **0.17.0** (Shift+英字の英字合成が engine 挿し時にも
  効く = 英字を Mozc へ投げない)・**0.18.0** (候補選択中の Shift+Space = 前候補が engine 挿し時にも効く)。
- **NICOLA の配列自体も 1 か所変更**: `;` の左親指シフト (交差シフト) に置いていた `ー` を削除。
  日本語入力コンソーシアムの規格書ではこのセルの交差シフト面に文字が割り当てられておらず、labo が
  独自に置いていたもので `X` キーの親指シフトと重複していた。左親指 + `;` は定義が無くなるが暴走せず
  単打の「ん」に落ちる (QuuBee 側の対応は不要)。
- **hechima-worker.js は取り込まない**: QuuBee は自前の `web/player/mozc-worker.js` で hechima-wasm を
  駆動しており (hechima.js には cb 実装を渡す形)、labo の worker は OPFS 学習永続化と `hechima_sync` を
  前提とするため pin 中の hechima-wasm v0.2.0 では動かない。判断を CREDITS.md に明記した。
- **回帰**: `keymap_engine_test` を v2 化 — 7 本 × JIS/US で decode + 構築 + **診断 0 件**、
  **v1 形式の JSON が拒否されること** (旧 JSON の置き去りを落とす)、NICOLA の親指キーが
  US = Space+S → 「あ」/ JIS = 無変換+S → 「あ」かつ JIS の Space+S は親指シフトでない、の両方向。
  `fep_space_test` に [10] Shift+Space = 前候補 (候補 2 個だと prev/next が同着地なので **3 候補**で縛る)
  と [11] 英字合成中の Space は変換に回さない、を追加 — **どちらも旧 hechima 0.16.0 で FAIL することを
  確認済み** (通ってしまうガードは書かない)。`fep_layout_test` は 親指ぴゅんを加えて 6 配列に。
  **全 80 本 PASS**。
- **ブラウザ実機確認 (ユーザー、2026-08-02)**: `qbDebug.layout` の返り値に `engine=2.0.0` が出ること、
  NICOLA とローマ字が普通に打てることを確認 → デプロイ・本番検証まで完了 = **クローズ**。

## [hechima v0.16.0 追随 — 逐次系の Space を変換に + 辞書の事前圧縮配信] — 2026-07-30

labo 指示書 docs/hechima_v0160_quubee_handoff.md (labo 側) への追随。**AZIK / 月配列 / Colemak /
JSON ローマ字を選ぶと、合成中の Space が「変換」ではなく「よみのまま確定」になる**実害
(ユーザー実機報告) の根治が本体。真因は keymap-engine が composing 中の Space に `confirm` を
出していたこと — KeymapEngine 単体 (漢字変換なし) では正しい既定だが、hechima と合成すると
「変換せずに確定」に化ける = **層を合成したときに前提が失効していた**。QuuBee 側はコード変更なし
(cb も現行のまま)・**2 点セット差し替えのみ**。

- **差し替え (同一コミット必須)**: hechima.js **0.12.0 → 0.16.0** / keymap-engine.js
  **1.4.0 → 1.6.0** (labo main **e25d4fe**、ローカル checkout から vendoring)。keymaps JSON は
  **不変** (md5 突き合わせで確認 = 12 本すべて同一)。hechima-wasm/mozc.data は v0.2.0 据え置き。
  hechima.d.ts も更新。**罠**: engine だけ上げると空バッファ Space の `insertSpace` を旧 hechima が
  知らず全角スペースが未確定表示に居座る / hechima だけ上げると旧 engine が `confirm` を出し続けて
  主症状が残る (どちらも部分差し替えでは気づきにくい)。
- **挙動の変わり方**: 逐次系で 合成中 Space = 変換 / 候補選択中 Space = 次候補 / 空バッファ Space =
  全角スペースを `cb.commit`(Shift+Space = 半角)。JSON ローマ字の `, .` → `、。` (組み込みローマ字
  だけが characterMap を持っていた非対称の解消)。BS 後の pending 復帰 (「dか」→ BS →「d」+ a →
  「だ」)。薙刀式・NICOLA US は space を相互シフトとして宣言済みなので**変化なし**。
  v0.13.0〜0.15.0 の追加 API (`insertKana` / 候補の二層化 `setFold`) は渡さない限り挙動不変。
- **回帰**: 版アサート追随 (keymap_engine_test / fep_resize_test) + **新設 `tools/fep_space_test.js`**
  — 実打鍵 (fep.feed → engine → onHostAction → hechima) で Space 意味論 / 句読点 / pending 復帰 /
  薙刀式の非回帰を固定。**旧版 (0.12.0 + 1.4.0) に当てると 16 件 FAIL する**ことを確認してから採用
  (報告どおり `commits=["きょうは"]` = よみのまま確定を再現)。全体回帰 **80 本 PASS**。
- **辞書の事前圧縮配信 (v0.15.0 相当を QuuBee の worker へ移植)**: `mozc.data.gz`
  (18,890,236 → 13,188,234 バイト = 12.6MiB) を `web/player/mozc-worker.js` が先に試し、gzip
  マジック不一致 / 404 / `DecompressionStream` 非対応なら素の `mozc.data` へ自動フォールバック。
  CDN の自動圧縮は辞書に効かない (拡張子から content-type が決まらず圧縮対象の型一覧に入らない)
  ため、圧縮した実体を自分で持つ。展開結果が素の辞書と SHA-256 一致することを確認。deploy.sh が
  dist に無ければ生成する (素の辞書も非対応ブラウザ用に残す)。`.gz` は gitignore (辞書と同じ扱い)。
- 検証: 同日 push (50c6d44) + Cloudflare Pages デプロイ・本番アセット検証済 (0.16.0 / 1.6.0 /
  `mozc.data.gz` = content-type application/gzip・Content-Encoding なし・実体 1f 8b・GET に
  content-length あり)。wasm は C 側変更なしのため再ビルドせず (07-19 デプロイと同一成果物)。
  **ブラウザ実機 6 点 (指示書 §3: AZIK の Space = 変換 / 2 度目 = 次候補 / 空バッファ Space の全角
  スペース / ローマ字系の `, .` / 月配列の BS 後復帰 / 薙刀式の非回帰) もユーザー確認済・問題なし
  (2026-07-30) = v0.16.0 追随クローズ**。

labo 指示書 docs/hechima_v0120_quubee_handoff.md (labo 側) への追随。薙刀式の同時押し判定が
本家仕様と違っていた (80ms 時間窓は解釈違い。正しくは作者一次資料の「相互シフト」= ミリ秒を
一切見ない状態ベース判定) ことの修正が本体。QuuBee 側はコード変更なし・**3 点セット差し替えのみ**。

- **差し替え (同一コミット必須)**: hechima.js **0.3.0 → 0.12.0** / keymap-engine.js
  **1.2.0 → 1.4.0** / naginata_{jis,us}.json (v18 のまま `chordConfig.judgment = "mutual"` 入り)。
  いずれも labo main **84199d5** 時点 (ローカル checkout から vendoring)。hechima-wasm/mozc.data は
  v0.2.0 据え置き。cb も現行 6 点のまま。hechima.d.ts も更新。
  **罠**: 旧エンジン ≤1.2.0 は `judgment` を黙って無視して時間窓のまま動く (部分差し替えは気づけない)。
- **挙動の変わり方 (薙刀式)**: chord = 押しっぱなし中にもう 1 キー (時間不使用) / 連続シフトが
  任意の chord キーに一般化 (J 押しっぱなしで濁音連打) / 単打の出力 = keyUp 駆動 (タイマー無し) /
  機能キー 3 件修正 (英数モードから H+J で日本語復帰・合成中 V+M = 無変換即確定・mutual 再入 reset)。
  ほか v0.3.0→v0.12.0 の標準 IME 準拠差分 (Phase 2 の BS/Escape = よみに戻す・↑ = 追加候補の
  段階展開・Shift 単体押下バグ修正) も差し替えだけで入る。
- **回帰の追随**: 版アサート更新 (keymap_engine_test / fep_resize_test)。fep_naginata_edit_test の
  「Phase 2 + deleteBack → 取消 (hide)」は v0.12.0 の新挙動「よみに戻す (kind='yomi')」へ期待値を
  更新 (プローブで実挙動を確認してから)。E2E の `sleep(220)` (旧・時間窓満了待ち) は全廃して
  `tick()` 化 — mutual がタイマー不使用であること自体が回帰でガードされる形に。
- 検証: FEP/keymap 系 6 本 + **全体回帰 79 本 PASS**。CREDITS.md の pin 記載を更新。
  **ブラウザ実機 5 点 (§4-2: J 押しっぱなし濁音連打 / F+G→H+J 復帰 / 合成中 V+M 即確定 /
  F+G 直後ロールオーバー / Phase 2 BS = よみ戻し) もユーザー確認済・問題なし (2026-07-19)。
  同日 push + Cloudflare Pages デプロイ・本番アセット検証済 (0.12.0 / 1.4.0 / mutual) = クローズ**。

## [MCP 出力整合 — CLI と MCP の JSON 語彙を統一 = quubee-mcp 0.4.0] — 2026-07-17

v2 実装時 (07-12) に残した「残 (小): quubee_run CLI と MCP の出力整合レビュー」を消化。
npm 公開でスキーマに第三者が依存し始める前 (0.x のうち) に「同じ概念は同じ名前・同じ既定」へ。

- **突き合わせで見つけたずれ 4 点と対処**:
  1. **CLI `frames` → `frame` に改名**: 値は `m.frame` (到達フレーム位置) で MCP の `frame` と
     同義だったのに、複数形で「走らせた数」に読めた (CLI フラグ `--frames` は要求数のままで別物)。
  2. **CLI の `int21Calls` を常時掲載**: MCP classify は常時・CLI は `--diag` 限定だった。
     ヒストグラムは高々数十キーで軽く、計測器は隠さないが筋。`--diag` は後方互換のため
     受理し続けるが no-op (usage に明記)。
  3. **MCP classify に `xms` を追加**: CLI には常時載っていた XMS 使用量が MCP に無かった穴。
  4. **MCP `quubee_audio` の `seconds` → `audioSeconds`**: CLI の同名フィールドに合わせる。
- **意図差は据え置き + README に明記**: `tier`/`animated` は MCP では classify のみ (蓄積要) /
  `session`/`hint` は MCP のみ / `input`/`multiple`/`y2kClamp` は CLI 常時 vs MCP は boot 応答。
- 検証: quubee_run_test 10 + mcp_server_test 18 + stage_diskimage_test 8 = PASS (回帰は
  フィールド名 wasm/note/tier/state/animated のみ依存で非破壊を事前確認)。0.4.0 tgz を
  実 npm install → 18 PASS + 配布物 CLI で新スキーマ (`frame`) + `--diag` no-op 受理を確認。
  npm README の実出力 JSON も再採取 (int21Calls の実物入り。捏造なし)。**同日 publish 完了
  (ユーザー、latest=0.4.0)** — レジストリ実体を install し直して 18 PASS + 新スキーマ確認済。
  **MCP 関連の宿題はゼロ**。

## [MCP B2+D — ディスクイメージ入力 + 利用例ドキュメント + 外向き文面のスモークテスト化 = quubee-mcp 0.3.0] — 2026-07-17

MCP 計画の残り 2 段 (B2・D) と、ユーザー指摘の用語修正をまとめて 0.3.0 に載せた
(0.2.0 は同日 publish 済・レジストリ版検証済)。**0.3.0 も同日 publish 完了 (ユーザー)** —
レジストリ実体 (latest=0.3.0) を install し直して回帰 18 PASS + 配布物 CLI で .hdm 起動を
確認済。**MCP 計画 (A/B1/B2/C/D) 全段完了・全段レジストリ版検証済**。

- **B2: ディスクイメージ入力**: `tools/lib/stage.js` の stageInput に diskimage.js を配線。
  .d88/.hdm/.fdi 等はブートせず FAT12/16 の中身を取り出して起動する (本番 bridge.js の
  ドロップ経路と同型)。自己起動ディスク (非 FAT) は reason 込みの正直な失敗。CLI/MCP の
  説明・usage も更新 (v1 制約の「ディスクイメージ未対応」を解消)。
  **回帰 = stage_diskimage_test 新設 (8 項目)**: 実 FAT12 .hdm (np2tool/npmouse =
  サブディレクトリ再帰・既知サイズ一致) / planLaunch 連携 (hstdrvnt) / 負例 loader.d88 /
  **E2E = 実 VZ.COM (BSD-3) を載せた合成 FAT12 2HD .hdm から Machine.boot で VZ が起動**
  (FAT12 書き込みは reader の fatEntry と厳密に対)。
- **外向き文面: 「煙感知器」→「スモークテスト」 (ユーザー指摘 2026-07-17)**: 煙感知器は
  内輪の造語で初見に通じない。npm README・package.json description (smoke detector →
  smoke-testing)・server.js ツール説明・stage.js NOTE 英文 (smoke detection → smoke-test
  signals。回帰の note アサートは "not real DOS" のみ要求 = 非破壊)・quubee_run.js を
  標準用語へ。**内部記録 (CHANGELOG/メモリ/TODO) は据え置き** — repo README に
  「内部では煙感知器とも呼ぶ」の橋渡しを 1 行だけ残す。
- **D: 利用例ドキュメント**: npm README に「利用例」章を新設 — MCP 対話フローの典型列
  (boot→run→save→key→classify→restore)・int21Unimplemented の読み方 (FD ファイラ根治の
  実話)・CLI 実出力 JSON (liotest / vzdisk.hdm、**どちらも実採取・捏造なし**)・
  ディスクイメージ対応拡張子一覧。
- **検証**: stage_diskimage_test 8 PASS / tgz を実 npm install → mcp_server_test 18 PASS +
  配布物 CLI で .hdm 起動 / 全体回帰スイート PASS (下記)。
- 発見したドキュメントバグ修正: quubee_run.js の usage に --y2k-clamp/--diag が欠けていた
  (0.2.0 の回で修正済)。npmouse.hdm はルートが README.TXT のみ (Windows ドライバディスク)
  で起動例には不適 — CLI は候補列挙つきで正直に失敗する (仕様どおり)。

## [MCP トラック A — npm 配布物 `quubee-mcp` 0.2.0 (組み立て・検証完了、publish はユーザー作業)] — 2026-07-17

MCP 計画 (ユーザー合意 2026-07-12) の **A: npm 配布物化**。これまで clone + Emscripten ビルド前提の
「社内ツール」だった MCP サーバ/CLI を、`npx` 1 行で第三者が使えるパッケージにした。
事前確認 (ユーザー質問への回答): **コスト = ゼロ** (サーバはローカル stdio 実行・npm 公開パッケージは
無料ホスティング)。**ライセンス = 問題なし** (同梱物は CREDITS.md 整理済みの寛容集合体・GPL なし。
fmgen の「フリーソフト配布限定」は無償 npm 公開で満たす。同一バイナリは既に Cloudflare Pages で公開
配布済みなので npm 公開は新しい法的行為ではない)。

- **`tools/mcp/make_package.js` 新設**: リポジトリのサブセットを**同じ相対構造**で
  `tools/mcp/dist/quubee-mcp/` に集めて `npm pack`。相対構造の写像により tools/lib の
  ROOT 解決 (`__dirname/../..`) が無変更で動くのが肝。同梱 = server.js / quubee_run.js /
  tools/lib 3 本 / np2kai_core.{js,wasm} / batscript・archive.js / font.bmp / loader.d88 /
  docs/dos_hle_gaps.md + **CREDITS.md / LICENSE / LICENSE-MIT / licenses/** (公開 web ビルドと
  同じ同梱の流儀・剥がすの禁止)。tgz 693KB・展開 3.6MB・28 ファイル。
- **bin 2 本**: `quubee-mcp` (MCP サーバ) と `quubee-run` (ワンショット CLI)。package.json の
  license は MIT 単独ではないので `SEE LICENSE IN CREDITS.md`。
- **version の正 = tools/mcp/package.json (0.1.0→0.2.0)**: server.js は package.json から名乗る
  (開発時 = `__dirname`、配布時 = パッケージ root。ハードコード撤去)。
- **配布物そのものを回帰にかけた**: mcp_server_test に `QB_MCP_SERVER` 差し替えフックを新設し、
  tgz を scratchpad へ実 `npm install` (依存 94 パッケージ) した server.js で **18 PASS / 0 FAIL**。
  CLI も実書庫 (liotest.zip `--exe T1.EXE`) で JSON 報告 (note・wasm SHA・int21 診断込み) を確認。
  initialize 応答が 0.2.0 を名乗るのも確認。wasm は現行 0f0c8ed5 (bfc9417 CALL 修正込みを
  mcp_server_test 18 + call_bat_test 5 PASS で裏取り・リビルド不要)。
- **ドキュメント整合**: README の CLI 例 `--json` は実在しないオプションだった → 削除 (JSON が既定)。
  quubee_run.js の usage に欠けていた `--y2k-clamp` / `--diag` を追記。npm 用 `README.npm.md` 新設
  (not-real-DOS の位置づけ・登録 1 行・ツール表・Y2K 既定 OFF・ライセンス内訳を npm 利用者にも明記)。
- **同日 publish 完了 (ユーザーの npm アカウント、2FA = パスキー + TOTP 併用で設定)**。
  レジストリ実体 (registry.npmjs.org / quubee-mcp 0.2.0 / maintainer msonrm) を install し
  直して回帰 **18 PASS** — 第三者が `npx -y quubee-mcp` で使う経路そのものを検証。
  **トラック A クローズ**。次 = B2: ディスクイメージ入力 (diskimage.js を stage.js に配線)
  → D: 利用例ドキュメント。

## [hechima v0.3.0 追随 — Phase 2 chord 修正で文節伸縮が実打鍵で解禁 + Shift+←→] — 2026-07-14

v0.2.0 追随の追記で報告した「実打鍵の space+T/Y が即確定になる」(Phase 2 で keydown が engine に
渡らない routing 穴) の **labo 修正版に追随** (指示書 = labo docs/hechima_v030_quubee_handoff.md、
報告書 docs/hechima_v020_phase2_chord_feedback.md への返信)。labo は報告の A 案で修正 — ナビキーだけ
セッション直処理、印字キー・SandS シフトは engine へ流し chord 解決の結果 (specialAction /
convert / confirm / insertAndConfirm / かな出力) で解釈する。

- **差し替え = 2 ファイルセットのみ** (見込みどおり QuuBee コード変更なし): hechima.js
  **0.2.0 → 0.3.0** (Release hechima-v0.3.0 / labo 8970116) + keymap-engine.js **1.1.0 → 1.2.0**
  (labo main 同コミット。`onHostAction` が convert/confirm/insertAndConfirm も転送)。
  **セット必須** — hechima 0.3.0 + engine 1.1.0 は Phase 2 の space 単打が全角スペースに化ける。
  hechima-wasm / mozc.data / naginata JSON は v0.2.0 追随のまま変更なし。
- これで Phase 2 (候補選択中) の実打鍵が全部正道化: **space+T/Y = 文節伸縮 (三重奏解消)** /
  space 単打 = 次候補 (engine の SandS 判定経由に正道化・見た目同じ) / M+V = 結合確定 /
  space+M/V = 現候補確定+句読点 / **Shift+←→ = 文節伸縮 (新規・標準 IME 互換・配列を問わず
  内蔵ローマ字でも効く)**。
- 検証: 報告書付録の再現スクリプトが修正後期待値 `{commits:[], resizes:[[0,-1]], hostKeys:[]}` に
  一致。**fep_resize_test に実打鍵 E2E を追加** (space+T → resize / 三重奏 3 点の再発防止アサート /
  space 単打 → 次候補 / Shift+←→ を engine 経路・内蔵ローマ字経路の両方で) — fire 直叩きだけでは
  routing 穴を素通りした教訓の恒久化。keymap_engine_test の版アサートを 1.2.0 へ。全 78 本 PASS。
- CREDITS.md の pin 記載を 0.3.0 / 1.2.0 へ更新 (セット必須の互換性注意も明記)。
- **ブラウザ実機確認済 (同日)**: 薙刀式の space+T/Y と、他配列 (Shift+←→) の文節切り直しが動作。

## [hechima v0.2.0 追随 — 文節伸縮 (薙刀式 space+T/Y → Mozc ResizeSegment) + 薙刀式 v18] — 2026-07-14

labo 側で実装された**文節伸縮**に追随 (指示書 = labo の docs/hechima_v020_quubee_handoff.md)。
据え置きだった editSegmentLeft/Right (薙刀式 **space+T / space+Y**) が Phase 2 (候補選択中) で
Mozc の `ResizeSegment` まで通貫でつながり、文節境界をよみ 1 文字ずつ動かして再変換できる。

- **成果物差し替え (GitHub Release から pin)**: hechima-wasm **v0.1.0 → v0.2.0** (labo 29b6271 /
  fcitx5-mozc 8b3d34c は同一 / emsdk 3.1.69。新 C API `hechima_resize(segIdx, offset, maxCands)` —
  伸縮不能・変換状態なし・範囲外は空文字列 = 呼び元は現状維持) / hechima **v0.1.0 → v0.2.0**
  (`cb.resize` + editSegment* の意味論: Phase 2 = resize・よみ合成中/空バッファ = 飲む・未実装 = 後方互換で飲む・
  in-flight は世代トークン破棄・結合で文節が減ったら focus clamp)。mozc.data と keymap-engine.js (v1.1.0) は
  据え置き。
- **mozc-worker.js**: `resize` RPC を追加 (convert と同形・戻りパース共通化 `parseSegments`)。
  機能検出 `typeof M._hechima_resize === 'function'` で古い wasm が残っていても無害に null
  (labo golden ランナーと同方式)。pin 版コメントを v0.2.0 へ。
- **bridge.js**: convert の watchdog (タイムアウト → worker 再起動) を `mozcRequest` に共通化し、
  cb に `resize(segIdx, offset)` を 1 点追加。wrap は増やしていない (editSegment* も
  `InputEngine.onHostAction` → hechima 経由で届く)。
- **薙刀式 v18** (作者 大岡俊彦氏 発表): naginata_{jis,us}.json を labo main (cf57718) から差し替え。
  変更はシフト面の **め⇔ね 入れ替えのみ** (space+W = ね / space+R = め)。keymaps/index.json の
  description も v18 表記へ追随。**ブラウザ実機確認済 (同日)**。
- **回帰**: 既存 fep_test / fep_mozc_test / fep_naginata_edit_test / fep_layout_test は**無変更で緑**。
  新規 `tools/fep_resize_test.js` — stub でセッション層の意味論 (resize 呼び出し・focus clamp・
  null 現状維持・飲む 3 態・in-flight 破棄) + 実 Mozc ラウンドトリップ
  (「きょうはいいてんきですね」→ resize(0,-1) で「きょうは」→「きょう」→ resize(0,+1) で第 1 候補列が
  完全復元 / 「あい」は -1→+1 で初期分節に依らず 1 文節に収束 = labo golden と同じ決定的アサート)。
- CREDITS.md に HLE FEP 変換スタック (hechima / hechima-wasm) の pin 記載の節を新設、
  keymap-engine の版記載も 1.1.0 + v18 keymaps に追随。

**追記 (同日ブラウザ実機確認で発覚)**: 実打鍵の space+T/Y は文節伸縮にならず「押した途端に確定」
(msonrm 実機報告)。真因 = hechima セッション層の Phase 2 キー routing (`engineDown` が segs あり時に
全 keydown を navCandidates へ直行させ `engine.processKey` に渡さない → 同時打鍵が engine 内で
成立しえず editSegment* は実打鍵で構造的に到達不能。golden も回帰も onHostAction 直叩きだったため
双方素通り)。headless で決定的再現 — 実際は「space で次候補に化ける → その候補で即確定 → 余剰
ArrowLeft がゲストへ」の三重奏 (v0.1.0 以来の挙動で今回のリグレッションではない)。QuuBee 側では
修正不能 (wrap 禁止の契約どおり cb に手なし) のため labo へ報告書
**docs/hechima_v020_phase2_chord_feedback.md** (再現スクリプト・設計案 A/B・golden 追加依頼) を発行。
QuuBee の追随物は据え置きで無害・修正版 hechima.js の差し替えだけで動く見込み。

## [変換セッション層を labo の hechima へ移管 — hechima スタック 3 層が QuuBee に揃う] — 2026-07-14

HLE FEP の「セッション」ロジック (よみ入力 → 非同期変換 → 複数文節の候補選択 → 確定 → 編集キー
二重経路) を、QuuBee 内蔵の `web/player/fep.js` から **labo の `hechima` パッケージへ移管** し、成果物を
vendoring する消費者になった (keymap-engine / hechima-wasm と同じ差し替えモデル)。これで
**hechima スタック 3 層** (配列=KeymapEngine 1.1.0 / セッション=hechima 0.1.0 / 変換 wasm=hechima-wasm
0.1.0) が QuuBee 側にも全部乗った。狙い = 試打サイト・OS 非依存エディタが同じ 3 層を再利用できる。

背景: fep.js は最初から「DOM も emu も知らない純状態機械・依存注入」で書いてあり、QuuBee 固有物は
全部 bridge.js の cb 実装に外出し済みだった (donor 分業が最初から効くよう設計)。だから labo は
fep.js をほぼそのまま `hechima` に移せた (依頼書 docs/hechima_session_handoff.md、labo PR #653)。

QuuBee 側の追随 (このコミット):
- `web/assets/hechima.js` を vendoring (Release hechima-v0.1.0、グローバル `Hechima`、UMD 12KB)。
  `web/player/fep.js` を撤去 (セッション核は hechima が正典)。cb 実装 (VRAM show / SJIS commit /
  PC-98 hostKey / mozc-worker convert) だけ bridge.js に残す。
- keymap-engine.js を **v1.0.0 → v1.1.0** に更新 (InputEngine に `onHostAction` 追加)。薙刀式編集キーの
  ホスト委譲が正式 API 経由になり、**Task 2 (2026-07-13) の暫定 onSpecialAction wrap は fep.js ごと撤去**。
  cb 契約と公開 API は labo の docs/hechima-session-embedding.md + hechima.d.ts で明文化。
- index.html: `player/fep.js` → `assets/hechima.js`。bridge: `window.qbFepCreate` → `Hechima.createFep`。
- テスト追随: fep_mozc / fep_layout / fep_naginata_edit を hechima 経由へ、keymap_engine を v1.1.0 へ。
  fep_naginata_edit は onHostAction 直叩き + 「合成中は委譲 (false)」の契約検証へ書き換え。

依頼書との意図的差分 (labo 判断): お願い 3 の「confirmComposition を先に済ませてから onHostAction」は
同依頼書の「合成中 + moveLeft → composingKana 不変」と矛盾するため、QuuBee 実証済み wrap と同形の
**pre-hook + bool 返し**として正式化。副次的に composing 中の実 ←→ キーは「確定して変換開始」→「飲む」
(実 IME 寄り) に変わった。

検証: 全 77 本 PASS (keymap_engine 16 / fep_layout 17 / fep_naginata_edit 15 / fep_mozc + 実 Mozc E2E)。
ブラウザ実機で変換・候補ナビ・薙刀式編集キー・句読点即確定を確認 (ユーザー)。本番デプロイ済。

## [薙刀式の編集キー (T/Y=カーソル・U=BS) を二重経路で配線] — 2026-07-13

薙刀式の「別タスク」だった編集二重経路に着手。T=左カーソル / Y=右カーソル / U=BS
(いずれも naginata JSON の specialActions に既定義: T→moveLeft / Y→moveRight / U→deleteBack)
がゲスト (PC-98) の実カーソル/BS へ効くようにした。

**真因**: labo keymap-engine の InputEngine は編集アクションを「自分が全テキストを所有する
エディタ」前提で処理していた — moveLeft/moveRight は confirmComposition を呼ぶだけ (カーソルは
動かさず、ホストにも伝えない)、deleteBack は engine 内部テキストを消すだけ。ところが QuuBee の
「文書」は PC-98 ゲスト画面で engine はそれを所有していないため、空バッファ時の T は「ゲストへ
実 ArrowLeft を注入」でなければならないのに、engine にその委譲を表現する口が無い。物理 ArrowLeft
を拾う既存の二重経路 (HOST_NAV_KEYS) も、T/Y/U が文字キーなので発火しない。

**対応 (QuuBee 側暫定配線。vendored keymap-engine.js は無改変 = 再 vendoring 可)**:
- `fep.setEngine` が engine.chordBuffer.onSpecialAction を wrap し、editSegment を除く
  moveLeft/moveRight/deleteBack を `handleEngineAction` で横取り (非対象は inner へ素通し)。
- 状態別の振り分け: 空バッファ → `cb.hostKey` でゲストへ実キー 1 打 (ArrowLeft/ArrowRight/
  Backspace)。Phase 2 (Mozc 候補中) → 文節フォーカス移動 / 取消。変換前よみ合成中 → deleteBack は
  engine 既定 (composingKana 削除) へ委ね、moveLeft/moveRight は飲む (よみ中のカーソルは無し)。
- bridge に `cb.hostKey(name)` = `PC98_KEYMAP[name]` → `emu.keyDown/keyUp`。

検証: 回帰 `fep_naginata_edit_test` 15/15 (実 T 打鍵を fep.feed に通し chord 窓経由で ArrowLeft
注入まで到達する E2E 含む)。全スイート 77/77 PASS。ブラウザ実機で T/Y/U のカーソル/BS を確認 (ユーザー)。
本番デプロイ済。**据え置き (別タスク)**: `space+T`/`space+Y` (editSegmentLeft/Right = 文節伸縮) は
Mozc の ResizeSegment が要り hechima-wasm ラッパー未公開のため。**将来の正道**: この委譲を labo の
InputEngine に onHostAction 等の正式 API として上げれば、試打サイト/エディタも同 API で恩恵を受け、
engine 内部プロパティへの依存 (今回の wrap) を解消できる。

## [Mozc-Wasm を hechima-wasm へ移管 — 変換エンジンを logical-layout-labo の独立資産に] — 2026-07-13

HLE FEP のかな漢字変換 wasm のビルドを、これまで QuuBee 開発機のローカル作業ディレクトリ
(`~/development/mozc-wasm-build/`、どのリポジトリにも入っていない属人的な環境) でしか焼けなかった
状態から、**logical-layout-labo (別リポジトリ) の管理下へ移管**した。狙いは、配列エンジン
(KeymapEngine) と配列定義 JSON が既にある labo に変換エンジンも集約し、「配列 × Web × クライアント
完結変換」の入力スタック一式を一つの屋根に揃えること。これにより QuuBee だけでなく、新配列の試打
サイト (打鍵が外に一切出ない変換)・OS 非依存のオンラインエディタもこのスタックの消費者になれる。
fcitx5-js (フル IME をブラウザに載せる) とも azooKey (Swift 製・wasm 版なし) とも被らない空きポジション。

**命名 = hechima** (msonrm と決定)。由来はへちまの語源 (糸瓜→とうり→「と」がいろは順で「へ」と
「ち」の間だから「へち間」) で、かな順の言葉遊びが名前そのもの = labo の主題と一致。加えて IM
(input method) が `h-e-c-h-[im]-a` に隠れているので野暮な `-ime` は付けない。流派は「和の日用品」
(Mozc=もずく / azooKey=小豆 の食べ物・道具系の隣の空き棚)。パッケージは React/Vite 型 (屋号は短く
一意、パッケージは用途別): `hechima` (変換本体) / `hechima-keymap` (配列) / `hechima-wasm` (この wasm
ビルド)。帰属は powered by Mozc。被り実測で npm/GitHub とも空き (ただし GitHub org @hechima は
2013 作成の休眠アカウントが取得済で不可)。

移管作業:
- **labo 側** (依頼書 docs/hechima_handoff.md → labo が実施、PR #652 / Release hechima-wasm-v0.1.0):
  hechima-wasm/ に hechima_wasm.cc (ラッパー) / link.sh / hechima_wasm_test.js / patches/data_manager.patch
  (fcitx5-mozc の oss_data_manager.cc 除外 = 48MB の埋め込み .inc を焼かず CreateFromFile 方式にする
  自前パッチ) / README (レシピ + NDEBUG の罠)。CI = .github/workflows/hechima-wasm.yml (workflow_dispatch、
  clone→パッチ→ビルド→テストまで緑)。成果物は GitHub Release に添付。以後の再ビルドは labo で
  workflow を dispatch するだけ。
- **QuuBee 側** (このコミット): Release から成果物 3 点 (hechima-wasm.js / .wasm / mozc.data) を
  web/assets へ pin して vendoring (旧 mozc_qb.* 撤去)。リネーム追随 = mozc-worker.js /
  fep_mozc_test.js で `MozcQbModule`→`HechimaModule`、C シンボル `mozc_qb_init/convert`→
  `hechima_init/convert`、ファイル名を hechima-wasm.* へ (辞書 mozc.data は Mozc への帰属を保つため
  据え置き)。deploy.sh の同梱リスト・.gitignore・ビルド正典ポインタ (CLAUDE.md / docs/deploy.md /
  TODO.md を labo へ向け直し) も追随。pin 版 = fcitx5-mozc 8b3d34c / mozc 0651fbc / emsdk 3.1.69
  (mozc-worker.js ヘッダに明記)。

検証: 回帰 fep_mozc_test が実 hechima-wasm 込みで PASS (`hechima_init=0`、E2E で
「kyouhaiitenkidesune」→「今日はいい天気ですね」)。ブラウザ実機でも FEP 変換成立を確認 (ユーザー)。
本番 quubee.pages.dev にデプロイ済 (worker が新名を掴み、hechima-wasm.js/.wasm/mozc.data を配信)。
挙動不変 (変換品質は同一ビルド由来)。**残 (別タスク)**: 変換セッション層の labo 切り出し (試打サイト・
エディタでの変換 UI 再利用) / 薙刀式の編集キー拡張 (T/Y カーソル・U=BS)。

## [起動 .bat の CALL 対応 + CLS — NP21/W 開発者報告「NPCNGCLK が動かない」の根治] — 2026-07-12

NP21/W 開発者さん報告「以前は動いていた NPCNGCLK が動かなくなった。エラーコードを返すと BAT 処理が
止まるように変わった?」。報告 bat は `NPCNGCLK 8 / KANI / PWOFF / CALL END`（+ END.BAT = ECHO
OFF/CLS/ECHO メッセージ）。

**真因はエラーコードではなく `CALL END` 行**。旧 ② 線形列（resolveSequence）は CALL 行を「束に無い
コマンド」として黙殺し残り 3 本を線形実行していた（= 以前は動いていた）。2026-07-11 の ②→③ 統合
（a87038e、Exhibit B）で全 bat が buildStatements を通るようになり、`call` が CONTROL_KEYWORDS に
該当 → **bat 全体が null → ① 単一起動へ退避 → 先頭の NPCNGCLK 単体実行**に化けて KANI が起動しなく
なった。NPCNGCLK は正常でも現在倍率を終了コードに返す仕様（`return atoi(clkret)`）のため、UI の
「exited (code 8)」表示が「エラーコードで打ち切られた」ように見えた（非ゼロ errorlevel で bat を
止める経路はどこにも無いことは headless で実証済み — errorlevel は if 分岐評価にのみ使用）。

対応（案 C = faithful なインライン展開 + 正直な読み飛ばし）:
1. **`call X` 対応** (batscript.js): X が .bat なら readEntry で読んで**その場にインライン展開**。
   ラベル空間は bat 単位ローカル（実 DOS の「GOTO は現在実行中のバッチ内だけを探す」準拠 —
   呼び元/呼び先の同名ラベルが衝突しない。フラット展開でも解決だけスコープ分割）。呼び先の %N は
   call 引数（呼び元の %N を先に置換）。深さ上限 4 + 循環ガード。.com/.exe への call は通常実行に
   透過（実 DOS 準拠）。呼び先が束に無い/読めない時は**その行だけ読み飛ばして続行**（実 DOS も
   missing コマンドはエラー表示して続行。console.warn で診断可能）。呼び出し元 (bridge.js /
   machine.js / stage.js) は readEntry コールバックを渡す（未指定の旧呼び出しは従来どおりスキップ）。
2. **`cls` 対応**: 文 op 'L' を新設（serializeStatements → C `QB_BATCH_CLS` → ESC[2J、CRLF 無し =
   カーソルホーム）。END.BAT 型の「CLS してお別れメッセージ」が忠実に出る。
3. 回帰: `tools/call_bat_test.js` 新設（報告 bat と同型の合成 fixture で end-to-end 5 項目 —
   exit code 8 で後続が止まらない/EXEC 3 本/CLS クリア/echo 表示/完走）+ batscript_test に
   call 6 ケース追加（インライン・ラベル独立・%N 伝播・.com 透過・循環/欠落スキップ・for は依然 null）。
   **スイート全 76 本 PASS**。実物 NPCNGCLK.EXE + 報告 bat そのまま（KANI はスタブ）でも完走確認。
   **報告者（NP21/W 開発者さん）本人のブラウザ実機確認済み（2026-07-12）: 動作するようになったとのこと**
   → デプロイ済み・クローズ。

調査の副産物: リダイレクト `<`/`>`/`|` の corpus 実測（136 書庫 48 bat 中、実利用は life98 のみ =
`LBMP <FPENT`・`RANDOM | LBMP` 等 5 行 + kiss218 の `pause >nul`）。実装は life98 級の実需要が出る
まで見送り、TEXTTEST の `echo ESC[>1l`（NEC 私的 CSI）を素朴な redirect パースが壊す罠も記録
（docs/dos_hle_gaps.md §31）。

## [ファイラ FD Ver.3.13 (出射厚) がブラウズ可能に — A: をリモートドライブ化] — 2026-07-12

ユーザー依頼「FD（ファイル管理ツール、fd98_313）が動くと嬉しい」。MCP v2 で入れた **INT 21h 診断が
そのまま調査に効いた** 好例。FD は「ドライブの指定が違います」で停止していた。トレース（`int21_trace`）と
`int21Unimplemented` で 4 つの穴を順に特定・解消:

1. **IOCTL `AH=44h AL=09h`（drive remote?）未実装** → FD は全 26 ドライブを列挙して有効判定するが、A:
   すら CF=1 で「無効」判定 → 停止。**A: を bit12=1（リモート）で返す**ことで解決。faithful でもある —
   我々の A:(/run) は実 FAT を持たないホスト連携 FS で、ローカル固定ディスクより network/CD 相当。
2. **リモート判定が本質的な鍵だった**（fd98_313.doc のヒント）: FD はローカルだと「ディレクトリを
   直接セクタ読み」する経路で、実 FAT の無い我々では一覧を作れず空白停止。リモートだと ver3.12 で
   追加された「DOS ファンクション（FindFirst）経路」に切替 → 実装済み INT 21h で一覧が出る。
3. **AH=32h（Get DPB）** は **AL=0FFh（DPB 無し）** に。リモートドライブにローカル DPB は無い（実 DOS も
   同様）。合成 DPB を返すと「リモートなのに DPB がある」矛盾で FD が直接セクタ経路に迷い停止した
   （DOS 4.0+ 形の合成 DPB → FD が AH=00 終了、DOS 3.x 形 → 停止、を経て「DPB 無し」で正解に到達）。
4. **AH=60h（TRUENAME）** と **AH=37h（Get/Set Switch Char）** を faithful 実装（前者は `read_dos_rel`
   再利用で "A:\PATH" 大文字化・DBCS 保護、後者は switch='/'・availdev=FF）。

結果: FD がバージョンヘッダ・空き容量・ファイル一覧（FD98.COM 等）・ファンクションキーメニュー
（Logdsk/eXec/Copy/…/Unpack）まで完全描画し、ブラウズ可能に。**閲覧主体の我々のスコープと一致**
（直接書換系 `[Write]`/`[Sort]` はリモートでは FD 自身が無効化）。
検証: スイート全 75 本 PASS（新設 `tools/fd_filer_test.js` 6 項目含む）+ **bio100 triage --fresh が
ベースライン完全一致**（描画到達 25・動作確認 27・EXIT 0・CRASH 0 = 「A: リモート化」はゲーム corpus に
無影響。元々 AH=32/AL=09 は未実装で全通ししていた corpus なので依存ゼロ）。正典 = docs/dos_hle_gaps.md
§1・§2.5。**ブラウザ実機確認済み (ユーザー、2026-07-12): ファイル一覧・ドキュメント閲覧が動作。
同梱のテキストエディタ・音楽プレイヤー等も普通に動く** → デプロイ済み。

## [MCP v2: INT 21h 診断 + snapshot/restore — 煙感知の精度と分岐探索] — 2026-07-12

MCP 計画のトラック C・B1 (公開=npm 配布物化は後段。まず自分たちで検証する方針、ユーザー判断)。

**INT 21h 診断**: dispatch の default (未実装 AH → CF=1) にカウンタを新設
(`g_dbg_unimpl_count[256]`、export `np2kai_debug_int21_unimpl`)。machine.js に `int21Stats()`
(AH 別呼び出し回数 + 未実装踏み、ゼロ省略)。**「動かない理由が AH=xx 未実装」を機械可読で返す** —
CLI は `int21Unimplemented` を常時 + `--diag` で全ヒストグラム、MCP は classify に両方同梱。
開発者には原因の即答、我々には corpus 外ソフトが踏む gap の自動収集になる。
回帰 = 新設 `tools/int21_diag_test.js` (合成 COM が AH=5Eh を 2 回踏む→計上 2・実装済みは 0)。

**snapshot/restore (quubee_save / quubee_restore)**: machine.js の snapshot (忠実性は
snapshot_test で実証済み) をセッションに公開。zlib(level1) 圧縮でセッションあたり 2 個
(同名上書き)、restore は `Machine.restore` で machine を差し替え、**classify の観察履歴も
保存時点へ巻き戻す** (巻き戻し後に古い animated 判定が残る混線を防ぐ)。エージェントが
「キーを試す → 駄目なら戻す」の分岐探索をできるようになる。
回帰 = mcp_server_test を 18 項目に増強 (save→キー投入で animated=true→restore→frame 巻き戻り +
animated=false 復元 + 無い snapshot の正直なエラー + classify の診断スキーマ)。

## [最上位 COM を実 DOS 相当の全メモリ所有に統一 — gaps §4-20 解消] — 2026-07-11

ユーザー指摘が契機:「実機で公開されてきたソフトは実 DOS の淘汰 (self-shrink の作法) を必ず
通っている。64KB 固定の寛容さに依存する公開ソフトは存在しないはず」。裏付けもリポジトリ内に
あった — EXE 側は既に実 DOS 相当 (e_maxalloc=FFFF → 全所有) で、寛容だった旧実装を忠実化した
とき壊れるどころか brpn が直っている (dos_loader.c:1743 のコメントに記録済み)。

変更 = `dos_loader.c`: `qb_dos_alloc_reset` に「空きアリーナ無し = プログラム本体が終端 Z
ブロックとして 0xA000 まで所有」形を追加し、COM ステージの arena base を `+0x1000` (64KB) から
`MEM_TOP` へ。これで ①シュリンク無しの AH=48h/EXEC は実機同様に失敗 (largest=0) ②64KB 超を
黙って使う CP/M 流の合法ソフトがアリーナ MCB を踏み潰さなくなる (size=0xFFFF ガード事件の根)
③PSP:2 (0xA000) と MCB の答えが一致。初回 self-shrink → `alloc_reset` 再構築の既存機構
(EXE が毎回通る道) がそのまま受ける。

検証 = ①スイート全 72 本 PASS (自前の合成テスト COM も寛容さに無依存と判明) ②bio100 triage
--fresh を新旧 wasm で回した**タイトル単位 A/B: 31/31 本 tier/state 完全一致** (公開 corpus に
依存ゼロを実証。唯一の COM ゲーム SEENA2 も RENDER 232 色で不変) ③新設回帰
`tools/com_memown_test.js` (5 項目・素材不要で CI 可): シュリンク前 largest=0 / シュリンク後に
空き出現。**旧 wasm に掛けると largest=0x8EFF を検出して FAIL = 検出力も実証**。
ブラウザ実機スポットもユーザー確認済み (2026-07-12、「普通に動く」) → デプロイ済み。

## [計測器 (CLI/MCP) は Y2K クランプ既定 OFF = 実時計 — 煙を隠さない] — 2026-07-11

ユーザー提案。RTC の 1999 クランプ (patch 03) は**プレイヤー用の保護** (2 桁年ソフトのセーブ破壊
防止) であって、煙感知器と計測器では Y2K バグという煙を隠す側に働く。headless の作業ディレクトリは
使い捨てで守るべきセーブも無い。→ machine.js boot に `y2kClamp` オプションを追加 (**既定 true =
プレイヤー同等 = 既存回帰全部そのまま**)、quubee_run CLI と MCP サーバだけ**既定 false = 実時計
(2026 年の実機相当)** に。opt-in で戻せる (CLI `--y2k-clamp` / MCP boot `y2kClamp:true`)。どちらで
観察したかは出力 JSON の `y2kClamp` に常に記録。実測 falsify = RTC BCD 年が既定 0x26 (2026)・
クランプ時 0x99。ブラウザのプレイヤーは従来どおりクランプ ON (変更なし・wasm 不変)。
回帰 = mcp_server_test に既定値検査を追加 (13 項目)・スイート全 72 本 PASS。

## [MCP サーバ tools/mcp/server.js — 「目と耳」を対話セッションで外に出す] — 2026-07-11

TODO「machine.js 残 ④」。ユーザー判断 = **対話セッション型 + 公式 SDK** (@modelcontextprotocol/sdk +
zod、`tools/mcp/` に隔離した初の npm 依存。「互換性 > ビルド手間」でプロトコル追従を SDK に任せる)。
stdio MCP サーバが生きた Machine (tools/lib/machine.js) をセッション (上限 3、フレーム上限
6000/コール) として保持し、**boot→run→key→observe の対話**ができる。ツール 9 本: quubee_boot /
run / key / screenshot (PNG image content) / text / audio (RMS) / classify / close / **gaps
(docs/dos_hle_gaps.md 全文)**。位置づけは「参照プラットフォーム」ではなく**煙感知器と計測器** —
**全応答 JSON に note (not real DOS) を同梱**し、gaps ツールで差異の正典を機械可読で添える。
対話キー拡張のため machine.js の NKEY を bridge.js PC98_KEYMAP 正典から A-Z/数字/矢印/F1-10 等へ
拡張 (既存 5 キーの値は不変)。起動系 (書庫展開 + 起動解決) は `tools/lib/stage.js` へ切り出して
CLI (quubee_run.js) と共用化 (CLI は挙動不変 = quubee_run_test 10/10 で確認)。
実地 = liotest.zip で boot→WAIT 検出→RETURN 投入→画面前進→PNG/テキスト取得の一巡をブラウザ級に確認。
回帰 = 新設 `tools/mcp_server_test.js` (SDK に依存しない素の JSON-RPC クライアントで 12 項目、
SDK/素材不在は SKIP) + スイート全 72 本 PASS。セットアップ = `cd tools/mcp && npm install`、
登録例とツール一覧 = `tools/mcp/README.md`。

## [headless CLI quubee_run.js — 書庫を 1 コマンドで起動し JSON 報告 (MCP の土台)] — 2026-07-11

TODO「machine.js 残 ③」。`node tools/quubee_run.js game.lzh [--exe N] [--args S] [--frames N]
[--screenshot F] [--text] [--audio SEC] [--keys "RETURN@500"] [--quiet]` で、書庫
(.lzh/.lha/.lzs/.zip、展開は本番と同じ archive.js) かディレクトリを起動し、
tier/state (bio100_triage の分類を `tools/lib/tier.js` へ共有化)・色数・アニメ有無・PC・XMS・
音声 RMS・スクリーンショット・テキスト VRAM を JSON 1 行で返す。起動解決 = --exe 明示 >
.bat 自動解決 (DRIVER_NAMES で主実行判別) > 単一 exe、いずれも 1 行 .bat 合成で
stage_batch (③ 文インタプリタ = 前日に一本化した正典経路) に乗せる。曖昧 (exe 複数) は
候補列挙つきの正直な失敗。**全 JSON に wasm SHA (headless 正典ルール) と「QuuBee HLE-DOS is
not real DOS」注意書きを必ず同梱** — MCP 化 (次段) での「参照プラットフォームでなく煙感知器と
計測器」の位置づけを出力形式レベルで固定する。実地 = DEPTH100.LZH→ALIVE (タイトル画面 PNG 確認) /
DYNAMO16.LZH→.bat 解決 DD.BAT→DD_OPN.EXE+drv / YY.LZH→WAIT (「Y)es or N)o ?」プロンプトを
--text で取得) / ray_iv2a.lzh→ALIVE + audioRms / liotest.zip→--keys で画面前進。
回帰 = 新設 `tools/quubee_run_test.js` (10 項目) + スイート全 71 本 PASS。

## [SUPPORT_LONGJMP=wasm は実測で不採用 — 速度パス一区切り] — 2026-07-11

エミュ高速化の残候補だった `-sSUPPORT_LONGJMP=wasm` (longjmp を JS 例外でなく Wasm EH で投げる)
を A/B 実測して**不採用と決着**。手順 = compile/link 両段にフラグ追加 → 3 ベンチ各 3 回 +
Suika3 は wasm 差し替えインターリーブ 3 対 (ドリフト相殺):

| ワークロード | baseline | =wasm | 判定 |
|---|---|---|---|
| bench_frame (例外連発型) | 18.02 ms/f | 10.60 ms/f | 1.70 倍改善 |
| bench_game (Suika3 32bit) | 7.98 ms/f | 8.16 ms/f | **約 3% 悪化 (6/6 回重なりゼロ = 実コスト)** |
| bench_ray (16bit) | 9.63 ms/f | 9.57 ms/f | ノイズ域 |

改善が出るのは CPU 例外を連発するワークロード (FreeDOS ブートスピン型) だけで、これはサポート外。
主力の 32bit ゲーム級 (DOS/4GW) に実害が出る上、Wasm EH は古いブラウザ (Safari 15.2 未満等) を
切る。screen hash / audioRms は全一致 = 挙動不変の確認のみ収穫。CMakeLists は素に戻し、成果物も
ベースライン (SHA 5db22ace…) を復元。例外連発する実タイトルが現れたら再考する。
TODO.md「エミュ本体の高速化」に記録。**これで patch 07 から続いた速度パスは一区切り。**

## [キーリピート対応 (案A) — 押しっぱなしで実機同様にリピートする] — 2026-07-11

2026-06-30 のユーザー指摘 (判断保留) を実装。実機 PC-98 はキーボードがハードウェアで
auto-repeat するのに、bridge.js keydown が OS のオートリピートを意図的に捨てていたため
一切リピートしなかった (エディタでカーソル押しっぱなしが 1 文字しか動かない忠実性ギャップ)。
既存コメントの「リピートは PC-98 側のタイプマチックに委ねる」は誤りで、NP2kai の自前
タイプマチック (np2cfg.keyrepeat_enable) は我々のビルドで既定 OFF = 何もリピートしない。

**案A = OS リピートの keydown もゲストへ転送** (bridge.js のみ・Wasm 不変・即 revert 可)。
NP2kai keystat_down が既押下キーへの再 down で break+make (新規キーストローク) を生成する
(keystat.c、既定 keyrep=0x21) — 実機のハードタイプマチックをホスト OS のリピートで駆動する形。
リピート間隔は OS 設定に従う。修飾キー (SFT/CAPS/KANA/GRPH/CTRL) は kbexflag の
KBEX_NONREP=0x80 で対象外 = 押しっぱなし修飾は壊れない。pressed Set は keyup/blur 一括解放の
追跡用として維持し、リピートでない二重 down は従来どおり落とす (防御)。

C 側前提は恒久回帰 `tools/keyrepeat_test.js` (7 PASS) で型に封じた: AH=08h で 3 文字読む COM に
'A' を keyUp なしで 3 回 down → down 1 回につきちょうど 1 文字 / 保持だけでは無音 (自前
タイプマチック OFF = OS リピートと二重生成しない証明) / SHIFT 二重 down 後も shift 保持
('A' 大文字で実証)。回帰スイート 70/70 PASS。ブラウザ実機確認済み (ユーザー、2026-07-11:
①VZ/JED のリピート ②東方/Super Depth の押しっぱなし移動が滑らかなまま — どちらも問題なし)。

## [一括テストランナー + 起動 .bat の ② 線形列経路を ③ 文インタプリタへ統合] — 2026-07-11

**一括テストランナー `tools/run_tests.js` 新設**。headless 回帰は 69 本 (`tools/*_test.js`) に
育っていたが全部を回す仕組みが無く、横断変更のたびに人がテストを選んでいた。1 コマンド・並列
(既定 min(8,CPU))・個別タイムアウト (既定 300s、SIGKILL) で全実行し PASS/SKIP/FAIL/TIMEOUT に
分類、FAIL は出力末尾を添えて exit 1。並列プールは bio100_triage の型を流用。フルラン実測
**69/69 PASS・129 秒**。正典コマンドとして CLAUDE.md / docs/structure.md に記載。

**起動 .bat の経路統一 (TODO「リファクタ予定」Exhibit B、正味 -102 行)**。.bat 起動が
② `resolveSequence`→`qb_dos_stage_script` (線形列) と ③ `buildStatements`→`qb_dos_stage_batch`
(文インタプリタ) に分岐していたのを、**② は ③ の部分集合**なので ③ に一本化し ② の実体を全撤去
(batscript.js / bridge.js / emu-worker.js / bridge.c/h / dos_loader.c/h / CMakeLists export /
② ワイヤ形式 `"PATH\tARGS\n"`)。Run の routing は従来同値 (単一 cmd で set/cd も分岐も無い .bat
は従来どおり ① 単一起動 = サブディレクトリ CWD 代行維持)。② C API 直呼びのハーネス 8 本
(pmd/fmp/adpcm_beepgain/midi_serial/exec_env/batch_done 各 test + bio100_triage +
mouse_chain_probe) も stage_batch (`C\t…`) へ移行、batscript_test の ② 検証 5 件は同等の
③ 検証へ置換。**意図した挙動差 2 点**: (a) 線形複数 cmd .bat の `echo` メッセージが表示される
ようになった (実 DOS と同じ) (b) `call`/`for` 等入りは行 skip でなく ① 単一起動へ退避 (honest
fallback)。検証 = 統合後の run_tests.js 全 69 本 PASS + bio100_triage --fresh ベースライン一致。
ブラウザ実機 (線形複数 cmd .bat のゲーム起動) もユーザー確認済み (2026-07-11、問題なし)。

## [既定クロックを multiple=27 (≈66MHz) へ引き上げ] — 2026-07-11

第 2 弾のブラウザ実機確認 (ユーザー): **Ray で multiple 38 まで音が持つ (39 からプチノイズ)**。
第 1 弾後の 26 → 38 で、素の頃 (20 未満でノイズ) からホスト余裕は約 2 倍になった。
トレードオフ (vsync 同期ゲームは速度不変で負荷だけ増える / 速度ガード無しの旧作は 1.35 倍速く回る、
対症 qbDebug.multiple(20)) を提示のうえ、**ユーザー判断で既定 27 を再採用** (bridge.js
`DEFAULT_MULTIPLE`、JS のみ・Wasm 不変)。過去 2 回 (2026-06-14/27) の「27 で音詰まり」は
ホスト律速が真因で、patch 07 により解消していたことが確定した形。headless (machine.js) の既定は
回帰テストの暖機フレーム数が 20 前提のため 20 のまま (bench 系は multiple を明示引数で取る)。

## [エミュ高速化 第 2 弾: 16bit 実モード fast path — Ray 1.43 倍・multiple 27 が射程内に] — 2026-07-11

第 1 弾のブラウザ実機確認 (ユーザー) で「**Ray が一番効果を実感できる。multiple 26 まで上げられる
(前は 20 超で即ノイズ)、27 でプチノイズ**」→ Ray 級 (16bit 実モードゲーム = QuuBee の本丸ターゲット層)
を的に第 2 弾。Ray 実測 **14.0 → 9.8 ms/frame = 1.43 倍**、multiple 27 換算 18.9 → 13.25ms で
**予算 16.7ms の内側に**。Suika3 は 8.1ms を維持 (回帰なし)。回帰スイート全 PASS。

Ray のプロファイル (支配項: exec_allstep 35% / LES+load_segreg 22% / cpu_vmemoryread_w 7%、
音源はわずか 1% — 音詰まりは純粋にホスト CPU 律速) に対応して 4 点。パッチは 07 に統合:

1. **上流スイッチ有効化** (CMakeLists): `USE_CPU_INLINEINST` (32bit ホット命令 + prefix の直処理) +
   `USE_CPU_EIPMASK` (_ADD_EIP の per-byte 分岐→AND。マスク維持は上流に無条件実装済みだった)。-7%。
2. **`qb_vmemoryread/write/RMW_{b,w,d}`** (cpu.h): データアクセスの !PM 分岐 (cpu_mem.mcr と逐語
   同一) をインライン化。cpu_mem.c 本体は `QB_CPU_MEM_IMPL` ガードでマクロ差し替えから除外
   (定義リネーム衝突の回避)。
3. **`qb_load_segreg`** (cpu.h): 実モード/VM86 の segdesc_set_default を逐語インライン。Ray は
   LES 連発 (load_segreg 単体で 10.2%) だった。descriptor_t の全書き込みフィールドが同一である
   ことを構造体定義で確認 (唯一の差 = 未使用パディング d_pad にスタックごみでなく旧値が残る)。
4. **16bit 直接ディスパッチ** (cpu.c exec_allstep): 頻出 10 命令 (MOV/CMP/Grp1/JZ/JNZ/LES) を
   call_indirect (署名チェック付き) でなく直接呼びに。**呼ぶ関数は insttable_1byte[0][op] と同一**
   なので意味論リスクゼロ、V8 のインライン化が効く。-8%。

計測基盤: `tools/bench_ray.js` 新設 (16bit 実モード側の基準ワークロード。Suika3 と対で、CPU 最適化の
A/B は必ず両方で測る)。残り: exec_allstep 34.5% (フェッチ+prefix スキャン+残りの call_indirect) /
LES_GwMp 20.2% (Ray の内周ループの構造そのもの) — ここから先は逓減。
代償: wasm 1.17→1.39MB (原点から +42%)。

## [エミュ本体の高速化 第 1 弾: メモリ/フェッチ fast path インライン化で 1.37 倍] — 2026-07-10

patch 07 (`tools/np2kai_patches/07_cpu_mem_fastpath.patch`)。Suika3 実測 **11.2 → 8.1 ms/frame
= 1.37 倍** (fps 88→123)。screen hash 一致 + 回帰スイート全 PASS (XMS/INT23/INT1C/EXEC/maxalloc/
Y2K/CON/TSR/東方 4 作/VZ/FMP/snapshot) = 挙動不変。副次効果で snapshot_test の暖機も 13.5s に短縮。

### 何が遅かったか — 計測で 2 回間違えて 3 回目に当てた

1. **`bench_frame.js` (FreeDOS boot.d88) はインタプリタを測っていなかった**。プロファイルを取ると
   時間の 65.7% が `__emscripten_throw_longjmp`。ブート後のスピンが BOUND 例外を連発し、
   `EXCEPTION()` → `siglongjmp` → **JS 例外スロー**のスループットを測っていた。`-flto` も最初の
   fast path も「効かない」と見えたのはこのため。→ 実ワークロードのベンチ **`tools/bench_game.js`**
   (Suika3・決定論的・wasm SHA と screen hash を必ず出力) を新設。
2. conventional RAM (< 0xA4000) だけ fast path にしたら Suika3 で**微減** (二重チェック化)。
   `memp_read8` に MB 帯ヒストグラムを仕込んで実測 → **命令フェッチの 2.67 億回/600 フレームが
   全部 16MB 以上**。DOS/4GW は 32MB 機だと最大連続 EMB (16MB〜33MB) にコードを置くので、
   拡張メモリは `[USE_HIMEM, EXTLIMIT16)` と `[16MB, EXTLIMIT)` の **2 窓**が要る。
3. 2 窓を足して 1.37 倍。溢れは 0 になった (非 CPU 経路の 17 万回のみ)。

### 実装 (意味論は memp_* と厳密に同一)

- `ia32/cpu.h`: `qb_phys_{read,write}{8,16,32}(_codefetch)` — conventional (read<0xA4000 /
  write<0xA0000) + 拡張 2 窓は直アクセス、他 (VRAM/ROM/ホール) は従来 `memp_*` へフォールバック。
  境界 16/32bit -1/-3・A20 マスク・write8 の 0x457 (IDE) も同一。`qb_codefetch{,_w,_d}` =
  inline 版 `cpu_codefetch` (PM リミット検査・#GP・ページング分岐も同一)。
- `ia32/ia32.mcr`: `GET_PC*` を qb_codefetch* へ。`interface.h`: `cpu_memoryread*` 系マクロを
  qb_phys_* へ (ページング物理アクセス `_paging` 系も)。
- `cpumem.c`: 溢れアドレスの MB 帯ヒストグラムを常設 (`np2kai_debug_memprobe(100+i/200+i)`)。
  新規タイトルが遅い時の当たり付けにそのまま使える。
- 代償: wasm 976KB → 1.17MB (+20%、数百のフェッチサイトへの展開)。
- 棄却した案: `-flto` (実測 3 回ノイズ内・ビルド 3 分・+10%)、コードページキャッシュ (フェッチが
  既に直読みになったので当面不要)、FPU 高速化 (以前に棄却済み)。
- 残り (プロファイル済み): `exec_allstep` 36.6% (ディスパッチ本体) / 命令実装+EA ~30% /
  `-sSUPPORT_LONGJMP=wasm` (例外連発ゲスト用)。詳細 = TODO.md「エミュ本体の高速化」。

## [headless の土台 tools/lib/machine.js — snapshot/restore で暖機を 40〜200 倍速に] — 2026-07-10

`tools/` の 77 本のうち **63 本がブート手順を自前で書いていた**。回帰テスト群 (69 本) 自体は主張が
明確で場当たりではないが、その隣で毎回ゼロから書かれる**調査用ハーネス**に、そのつど微妙に違うバグが
入り込んでいた。今回の Suika3 追跡で実害を 3 件踏んだ:

1. 音声を「1 エミュフレーム分」の端数サンプルで汲んだ。`qb_audio_fill` は `frames < bufsize` でも
   `sound_pcmlock()` が **1 ブロック丸ごと生成・消費**するので、音が約 5 倍速で進み PI 割り込みが
   5 倍に見えた。**存在しないエミュのバグを半日追いかけた**。
2. ヘッダだけ直したら ninja が再ビルドせず (Watcom は depfile を出さない)、**古い wasm を測って**
   結論を出しかけた。2 回起きた。
3. 「BGM が鳴る場面」まで毎回 2500〜3000 フレーム空回し。1 回 60〜250 秒 × 20 回近く。

`tools/lib/machine.js` で 3 つとも型で封じた。標準化 (①ブート手順の集約) より一段強い部分がある:
**間違ったやり方を表現できなくする** (②③)。

- `Machine.boot / runFrames / runUntil / pressKey / textVram / screenshotPng / screenHash /
  captureAudio / int21 / xms / exited / batchDone`
- **`captureAudio()` は必ず `np2kai_audio_get_bufsize()` ちょうどで汲む** (罠 1 を封じる)
- **`info()` が wasm の SHA/mtime/設定/フレーム番号を必ず返す** (罠 2。素性の分からない数字を出さない)
- **`snapshot()` / `restore()`** (罠 3)。**暖機 17s → 復元 0.07〜0.43s = 40〜200 倍**（復元時間はばらつく）

### snapshot の境界を falsify で確定させた

「Wasm の線形メモリだけで足りるはず」は**誤り**だった。最初のテストは画面・テキスト・音声がずれて FAIL。
libc の `FILE*` は heap に載るが、その先の **fd → ノード/読み込み位置 の対応は Emscripten の JS 側
(`FS.streams`)** に居る。Suika3 は `assets.arc` を位置 266563 で開きっぱなしにしており、ヒープだけ戻すと
復元後の最初の `fread` が壊れ、そこから全部ずれる。正しい境界は:

> **Wasm 線形メモリ + MEMFS のファイル + 開いているストリーム表 (`FS.streams`) + cwd**

- 検証 = `tools/snapshot_test.js`。連続実行の続きと、別モジュールへ復元した続きが、画面の全画素ハッシュ・
  テキスト VRAM・`INT 21h` カウンタ・**音声の中身 (1 サンプルまで)** で一致することを確認。
- wasm の SHA が違う snapshot は**復元を拒否**する (関数テーブルの索引はビルド固有)。
- 罠: `growHeapTo` は `malloc`→`free` を繰り返すと、解放した空きブロックが次の要求を満たして heap が
  伸びず無限ループになる。目標に届くまで確保したまま積み、最後に解放する。

### 残

既存 `tools/*.js` の移行は**一気にやらない** (回帰 69 本は「何も壊していない」ことを教える唯一の装置で、
まとめて書き換えると主張が静かに変わったことに気づけない)。触るスクリプトから 1 本ずつ。
次 = `bench_frame.js` の移行 → エミュ本体の高速化 (A/B を何十回も回すので snapshot が効く) →
snapshot の圧縮 → headless CLI → MCP アダプタ。**MCP は「参照プラットフォーム」ではなく
「煙感知器と計測器」として出す** (HLE-DOS は実 DOS ではなく、動いたことは実機動作を保証しない)。

## [起動 .bat の完走を UI に伝える (batch_done) — 「running のまま」を解消] — 2026-07-09

**症状**: プログラムが正常終了 (exit 0) しても、UI が `run.bat (…): running` のまま固まる
(Suika3 のデモが 2 場面で終わっても running のままだった)。

**真因はバグではなく仕様の帰結**: `tools/dos_loader/shell.asm` の `.done` は、文列を消化し尽くしても
**AH=4Ch を出さず `sti; hlt` の `.idle` で回り続ける**。4Ch 後の HLE アイドルは IF=0 になり、常駐音源
ドライバ (PMD86 等) の ISR が二度と配送されず曲が最初の 1 音で止まるため — 実測で確定済の設計。
その結果 `np2kai_dos_get_exit` は永遠に立たず、それだけを見ていた UI は「running」から抜けられない。

**修正**: ホスト側の文インタプリタだけが「列が尽きた」瞬間 (`qb_dos_batch_next_hook` が `AX=0` を
返す地点) を知っている。そこに `g_batch_done` を立てて `np2kai_dos_batch_done()` で公開し、
`pollDosExit` が拾って**表示だけ**「finished」へ切り替える (Run を再有効化。**マシンは止めない** ので
常駐 TSR の演奏は続き、Stop ボタンも出したままにする)。音楽セッション中は hook が `AX=2` の待機を
返し続けるので旗は立たない。旗は `qb_dos_reset_state` (= stage 毎の新セッション) でクリア。

- C: `native/dos_loader.{c,h}` (`g_batch_done` / `qb_dos_batch_done`)、`native/bridge.{c,h}` +
  CMakeLists export (`np2kai_dos_batch_done`)。
- JS: `web/player/bridge.js` — emu ファサードに `batchDone()` (ローカル/worker 両方)、
  `pollDosExit(onExit, onBatchDone)` に完走コールバックを追加。
- 回帰: `tools/batch_done_test.js` (stage 直後=0 / 子 COM 終了後=1 / get_exit は立たない /
  再 stage で 0)。batch_test 21 / batscript_test 55 / exec_psp_test / xms_test 全 green。

## [XMS の 15〜16MB ホール対応 — DOS エクステンダの「Out of memory」を根治 / 音の途切れの真因を特定] — 2026-07-09

Suika3 (Awe Morris 氏、zlib) が数枚目の画像で `Out of memory. Cannot load an image "..."` で落ちる件を根治。
あわせて PCM 音声の途切れの真因を計測で特定し、**従来の「デコード律速」という見立てを棄却**した。

### XMS プールが 15〜16MB のホールを跨いでいた (根治・ブラウザ実機で確認済)

- **真因**: PC-98 の物理 15MB〜16MB は RAM ではない。`i386c/cpumem.c` のマップどおり
  `0xF00000-0xF7FFFF`=PEGC リニア VRAM / `0xF80000-0xF9FFFF`=未接続 / `0xFA0000-0xFFFFFF`=先頭 1MB への
  エイリアス (`memsys_*` が `-= 0xf00000`)。`ia32.c` の `CPU_EXTLIMIT16 = MIN(extsize+0x100000, 0xf00000)`
  がそれで、実機で「32MB 積んで 30.6MB」になるあのホール。
  ところが `native/dos_xms.c` の EMB プールは ext オフセット `[0x10000, extsize)` を**一枚板**として扱い、
  `AH=0Ch Lock` で `linear = 0x100000 + offset` を返していた。DOS/4GW は「最大連続空き」を丸ごと確保する
  ので **31.94MB の "連続" ブロックを掴み、その中の 1MB が RAM でない**状態になる。書けば消え、読めば 0xff。
- **なぜ他のタイトルは無事だったか**: VZ / AMEL 等は `AH=0Bh Move` (ホスト側 memcpy) しか使わない。
  `AH=0Ch Lock` して線形アドレスで直接触るのは DOS エクステンダだけ。
- **なぜ EXTMEM=64MB で直らなかったか**: ホールの位置は 15MB のまま動かないので、同じ画像で同じ場所で落ちる。
- **修正**: `xms_occupied()` を追加し、確保済ハンドルに加えて **ホール `[0xE00000, 0xF00000)` (ext オフセット
  = 物理 - 0x100000) を「使用中区間」として列挙**。`xms_find_gap` / `xms_free_query` がこれを跨がないようにした。
  結果、EXTMEM=32MB では下側 13.94MB / 上側 17.00MB の 2 アリーナになり、DOS/4GW は上側 17.00MB
  (物理 0x1000000〜0x2100000、連続) を取る。**これは 32MB 積んだ実機 PC-98 が DOS エクステンダに渡せる量そのもの**。
- **診断ノブ**: `np2kai_set_extmem(MB)` / `qbDebug.extmem(MB)` を追加 (次 Run から反映)。連続 XMS の上限は
  `EXTMEM - 15` MB なので、DOS/4GW に 32MB 連続を渡したければ `qbDebug.extmem(47)`。既定は 32MB のまま。
  `qbDebug.xms()` に `largestKB` (最大連続空き) を追加。
- **検証**: headless で払い出しが 31.94MB (跨ぐ) → 17.00MB (ホールの上) に変化。`extmem(47)` で 32.00MB。
  回帰 `xms_test` / `exec_psp_test` / `touhou_test 4/4` green。**ブラウザ実機で OOM 解消をユーザー確認済**。
- 副次: `SET DOS16M=1` が必須なのは我々の A20 ゲート未実装 (8042 経路) のため。外すと `DOS/16M error: [26]
  8042 timeout`。実害小につき別件。

### PCM 音声の途切れ = デコード律速では**なかった** (前エントリの記述を訂正)

Suika3 のソース (zlib、github.com/awemorris/suika3) を読み、計測で確定:

- `98main.c` のメインループは `sound_poll(); process_input(); hal_clear_image(); on_update(); on_render();
  flip();` の無条件ループ。**バッファ補充 (`wss_sound_poll` → `fill_half_buffer`) はループ 1 周に 1 回だけ**。
- 音声は 8000Hz 16bit モノラルのダブルバッファで、half = `HALF_FRAMES 8192` = **1.024 秒**。
- 実測 (multiple=20): `process_input()` の `kbhit()`/`getch()` 呼び出し比 (INT 21h AH=0B/08 のカウンタ) から
  **メインループ 1 周 = 4.43 エミュ秒** (53.17 秒で 12 周)。→ 4 つの half を鳴らす間に 1 回しか補充されない
  ので、古い half が鳴り直される。ユーザー報告「4 秒ぶん行きつ戻りつして 1 秒ぶん進む」と一致。
- **A/B で決定的**: 音源ボードを外して (`SOUND_SW=0x04`、`sound_driver=NONE` で `sound_poll` が no-op) 同条件を
  測ると、1 周は **4.43 秒のまま完全に同一**。デコード (整数版 **Tremor**、8kHz モノラル) はループ時間の 8% 未満。
  重いのは `hal_clear_image` + `hal_draw_image_alpha` の全画面ソフト合成と、`gdc_flip()` の 640×400 全ピクセル
  → GDC 4 プレーン変換 (128K 回の VRAM 書き込み)。
- クロック整合: multiple 20 → 60 で 1 周 4.43 → 1.55 秒 (クロック比 3.0 に対し実測 2.9)。外挿すると
  multiple≈100 (≒245MHz) で約 0.9 秒 < 1.024 秒。作者の「NP21W で 245MHz 付近で問題なくなる」と一致。
- **FPU 説も棄却**: BGM 再生中の区間だけを切り出した CPU プロファイル (`--profiling-funcs` ビルド + inspector)
  で SoftFloat3 は **12.5%** に過ぎない (メモリアクセス 32.8% / ディスパッチ 17.1% / 命令フェッチ 16.2% /
  命令実装 12.7% / EA 5.1%)。FPU をタダにしても全体 1.14 倍。clean-room x87 を書いても無駄だった。
- **結論**: Vorbis デコーダのホスト内蔵は無意味 (デコードは既にタダ同然)。エミュを 4.3 倍にするのも非現実的。
  **エンジン側で `sound_poll()` を描画ループの中からも呼べば直る** (補充レイテンシがフレーム時間ではなく
  描画の一区画になる)。これは QuuBee 専用ではなく遅い実機すべてで効く改善なので、作者へフィードバック予定。

## [Mate-X PCM (CS4231) 検出対応 — DOS/4GW 近代エンジンで「No supported sound card found.」を根治] — 2026-07-09

Awe Morris 氏の Suika3 (ビジュアルノベルエンジン) の PC-98 移植版 (Open Watcom + DOS/4GW) が
「No supported sound card found.」で起動できない件を調査・修正。DOS/4GW は既に起動しており (XMS/DPMI
経路は健在、EMS は不要)、詰まりは純粋にサウンドカード検出の 1 点だった。

- **真因**: このエンジンは FM 音源 (OPNA/86 ボード) を一切検出せず、PCM 系 (SB16 / **Mate-X PCM =
  PC-9821 内蔵 CS4231**、I/O 0xF40 / CIRRUS) だけを探す。QuuBee 既定の `SOUND_SW` (86+ADPCM=0x14) は
  Mate-X PCM を積んでいないので 0xF40 が未接続 → 全検出失敗。逆アセンブルで検出アルゴリズム (0xF40 の
  bits[5:3]=IRQ・[2:0]=DMA を書き戻して再読みで検証) を確認し、NP2kai の cs4231io の `cs4231.adrs`
  レジスタ (read=write-back) と完全一致することを特定。
- **修正**: `np2kai_set_wss` を追加 (native/bridge.{c,h} + CMakeLists export)。ON で
  `SOUNDID_PC_9801_86_WSS (0x64)` = 86 ボード(ADPCM 込み) + Mate-X PCM。0x64 は fmboard_reset で
  board86_reset(pConfig, TRUE) を呼ぶので 86/ADPCM 側は 0x14 (ちびおと) と発音同一の上位互換
  (headless A/B: FM .opi 15005/15005・ADPCM .ovi 27723/27723 で完全一致=回帰なし)。bridge.js
  `forceWss=true` で既定 ON。cs4231io_bind→sound_streamregist で PCM も音声ミキサに乗る。
- **設定 UI 統合**: 当初「Chibi-oto」「Mate-X PCM」の 2 チェックボックスにしたが、0x64 が ADPCM を
  内包するため Chibi-oto トグルが効かなく見える重複が判明。**1 個の「Sound Board」段階選択**
  (86 FM only=0x04 / 86+ADPCM=0x14 / 86+ADPCM+Mate-X PCM=0x64・既定) に統合。SOUNDID の階層と一致し
  曖昧さゼロ。旧 localStorage キー (chibioto/wss) は soundboard へ自動移行。
- **検証**: headless で matex(0x64) → suika3 が「Mate-X PCM: found a card. / Sound enabled.」検出成功
  (従来 0x14 では「No supported sound card found.」を再現)。touhou_test 4/4・fmp_test も green。
  ブラウザ実機で起動・認識・音楽再生をユーザー確認済。
- **既知の限界 (性能)**: Suika3 の PCM 音声 (8000Hz) が「1 秒弱を繰り返しつつ少しずつ進む」形で途切れる。
  計測で **デコード律速の性能限界**と確定 (CPU 倍率 A/B: multiple 20→60 で反復 r=0.78→0.30・スイートは
  40〜60、fill レート/プリフェッチ調整はいずれも無効=クリーン否定)。この DOS/4GW 近代エンジンは Pentium 級
  PC-9821 前提で、Chromebook 上のエミュレーションでは実時間デコードに CPU が足りない。バグではなく
  エミュレータ性能の壁。倍率を上げると改善するがブラウザ処理能力が上限。→ 別タスク (エミュ高速化) 送り。

## [HLE FEP — 新配列 (keymap-format) 統合: タップ正規化 + labo エンジン同梱 + 全6配列 + 設定 UI] — 2026-07-08

labo (logical-layout-labo) の InputEngine を単体ビルド成果物として同梱し、HLE FEP のかな入力前段に
統合。薙刀式 (SandS 同時打鍵) を先行実装し、全 6 配列 (薙刀式/NICOLA/月2-263/AZIK/Colemak/ローマ字、
JIS/US 分離) へ横展開。かな漢字変換は従来どおり Mozc-Wasm。

- **#9 タップ正規化** (web/player/bridge.js): window keydown/keyup を 1 か所で
  `{down, code, key, repeat, timestamp, 修飾, event}` に正規化し、消費者ポリシーを明文化。
  FEP 印字系 = リピート許可 / chord = down/up のみ・repeat 破棄 / ゲスト = 初回 down のみ。
  fep へ keyup を新規供給 (`feedUp` seam)。**SandS の単打 convert は keyup 駆動なので keyup 必須**。
- **エンジン同梱** (web/assets/keymap-engine.js + keymaps/*.json): labo の UMD 単体ビルド
  (`KeymapEngine` v1.0.0、MIT、SHA f350dc9) を fork せず 1 ファイル vendoring (mozc.data と同じ
  差し替えモデル)。出所・差し替え手順は CREDITS.md。受け入れ検査 = tools/keymap_engine_test.js (16/16)。
- **アダプタ** (web/player/fep.js engine 経路): Phase 1 (キー→かな) を engine へ委譲、Phase 2
  (Mozc 候補) は従来の segs 機構を流用。確定かな (`takeConfirmedText`) を fep→Mozc へ流す二段構え。
  SandS は keyup + 窓満了 (`onStateChange`) で決まるので `engineUp`/`pumpEngine` の両方から汲む。
  OS リピートは chord を壊すため破棄。編集系は二重経路 (composing 中=engine / 空=ゲスト実キー)。
  **内蔵ローマ字経路はゼロ回帰** (fep_test/fep_mozc_test 変わらず green)。
- **設定 UI**: Settings の Display グループに Kana Layout (6 配列) × Keyboard (JIS/US)。localStorage
  永続、適用は `qbDebug.layout` 経由。FEP ON 中の配列変更はステータス行 `FEP: ON [配列名]` へ即反映。
- **検証**: tools/fep_layout_test.js (薙刀式 SandS end-to-end + 全 6 配列、17/17)。
  **薙刀式のブラウザ実機動作をユーザー確認済** (F→か、Space 単打で変換、Space+E レイヤ)。
  設定 UI・他 5 配列・ステータス即時反映はブラウザ確認待ち。
- **残 (別タスク・ユーザー判断で後回し)**: 薙刀式の編集系二重経路 (T/Y カーソル・U/BS)。web エンジンが
  KeyAction を surface せず・カーソル模型を持たないため、labo フック追加か QuuBee 側 specialActions
  翻訳が要る (詳細は下記メモ / project_fep_hle.md)。

## [HLE FEP — 未確定表示の行末折り返し (SNS 公開後の実機報告)] — 2026-07-08

- 報告: 長い未確定文字列が画面右端で見えなくなり、確定して初めて全文が見える
  (M1 の既知制限「行末打ち切り」が実運用で顕在化)。
- 対応 (native/dos_fep.c): 表示をカーソル起点の**線形セル範囲** (VRAM は 80 桁×行の線形
  メモリ) に一般化し、行末で次行へ折り返す (実 FEP と同じ)。全角が行末 1 桁に残る場合は
  同属性の空白 1 セルでパディングして次行頭から描く (tty の折り返し規律 = 漢字を左右に
  割らない)。画面末尾を越える超長文は先頭から削って**末尾優先表示** (打っている場所が
  見える)。退避・復元・セル所有権検証も同じ線形範囲でそのまま機能する。
- 回帰: fep_test.js に wrap (複数行復元) / straddle (行末またぎ全角のパディング) /
  tail (末尾優先・画面最終セルまで使用) の 3 ケース 12 チェックを追加、計 29 全 PASS。
  既存全スイート green。

## [HLE FEP M2 — Mozc-Wasm 統合 (本物のかな漢字変換・複数文節・UI 改善)] — 2026-07-08

M1 のスタブ変換 (カナ巡回) を Mozc (Google 日本語入力 OSS) の実変換に差し替え。文節分割・
候補選択・注目文節移動まで実 FEP の UX がゲスト画面内で動く。

### Mozc-Wasm ビルド (spike 2026-07-08 成功 → 同日統合)

- fcitx-contrib/fcitx5-mozc (BSD-3、mozc/abseil/protobuf を CMake で束ねる) を Emscripten で
  ビルド。**Bazel はローカル不要** — 唯一 Bazel が要る辞書データ生成は同リポジトリ release の
  `mozc.data` (18.9MB) を利用。**`-pthread` 必須** (mozc 上流が `__wasm__ &&
  !__EMSCRIPTEN_PTHREADS__` を #error で弾く = wasm+pthreads を明示想定)。パッチ 2 つ:
  同梱 protobuf.patch (C#/Java/Rust 生成器除去) + oss_data_manager.cc 除外 (48MB 埋め込み .inc を
  焼かず実行時 `DataManager::CreateFromFile`)。正典レシピ = `~/development/mozc-wasm-build/README.md`。
- 成果物: `mozc_qb.wasm` 2.6MB + `mozc_qb.js` 94KB + 辞書 19MB (すべて gitignore、deploy.sh が
  同梱・欠落警告。docs/deploy.md に節追加)。ラッパー mozc_qb.cc = converter 層直叩き
  (かな UTF-8 → 文節+候補 JSON)。session/composer 層は不使用 (composition はホスト側の担当)。
- 実測: 変換 2〜45ms/クエリ。文節境界は Segmenter (品詞ペア判定)、候補は Viterbi + A* N-best —
  形態素解析と同族のラティスデコード。

### QuuBee 統合

- **web/player/mozc-worker.js (新規)**: 専用 Worker で Mozc を隔離。FEP 初回 ON 時のみ辞書を
  遅延 fetch (使わないユーザーは 1 バイトも取得しない = soundfont と同じ方針)。pthread pool の
  再スポーンは mainScriptUrlOrBlob 明示。Pages の SPA フォールバック (200+HTML) は先頭バイト検査で弾く。
- **fep.js 複数文節化**: segs [{key, candidates, idx}] + focus。Space=変換/次候補・←→=注目文節
  移動・↑↓=候補前後・Enter=全文節結合で確定・Esc/BS=よみへ戻る。convert は cb 注入の async
  (世代トークンで in-flight 無効化 — 変換待ち中の打鍵で古い結果を破棄)。Mozc 未ロード/失敗時は
  カナ巡回フォールバックに自動縮退 (正直な失敗)。
- **UI (実機フィードバック 2 点対応)**:
  - FEP トグルボタン「あ」を入力バーに新設 (ON=緑)。**ChromeOS では Ctrl+Space が OS の入力
    メソッド切替に食われてページに届かない**ため、ボタンを主経路に + Ctrl+J を併設
    (Ctrl+Space も届く環境では従来どおり)。全経路 setFepActive に一元化。
  - **進捗トースト #progress-toast 新設**: 大物アセット取得 (FEP 辞書 19MB / MIDI soundfont
    32MB) をゲーム画面上のオーバーレイ (バー + %) で表示。run-status の 12px 文字では
    見落とすという報告起点。MIDI 側も同トーストに配線。
- FEP_STYLES に other (非注目文節) スロット追加: wx=下線 / atok=素 (仮置き・A/B 継続)。

### 検証

- tools/fep_mozc_test.js (新設) 18 チェック全 PASS: ローマ字 n 規則 (konnichiha/minna/nn) /
  フォールバック巡回 / in-flight 破棄 / 文節移動・文節別候補・結合確定 /
  **実 Mozc E2E: "kyouhaiitenkidesune" 打鍵 → 変換 → 確定 = 「今日はいい天気ですね」**
  (アセット不在環境は Part B を skip)。
- 既存回帰 全テストスイート green (fep_test の VZ VRAM 検証含む・C 側は M2 で無変更)。

### Mozc worker の自己回復 (同日追記 — 実機報告「変換が突然効かなくなる」対応)

- 症状: しばらく使うと Space で変換しなくなり、FEP OFF/ON でも回復しない (ブラウザ再起動で回復)。
- 対策 2 層: ① PTHREAD_POOL_SIZE 4→8 (再リンク) ② **watchdog + 自動再起動** — 変換が 4 秒
  無応答なら保留分をカナ巡回フォールバックへ逃がし、worker を terminate → 再スポーン (辞書は
  HTTP キャッシュから即再ロード)。worker error (クラッシュ) も同経路で回収。
  診断 = qbDebug.mozc() (state/restarts/pending)。watchdog は真因根治後も防御として残す。

### 真因根治 (同日追記 2 — 「きのう がカタカナにしかならない」報告から ASAN で特定)

- node 単体で決定論的に再現 (変換 2〜8 回目でヒープ破壊 → OOB/ハング/abort のどれか)。
  ブラウザの「変換突然死」も「キノウしか出ない」も全部これの巻き添え (壊れた worker への変換が
  全滅しフォールバックのカタカナが出ていた。watchdog は回収していたが破壊自体は続いていた)。
- シロ判定 (実測で棄却): メモリ拡張 (growth 無効でも再現) / pthread スタック (1MB でも再現) /
  日付リライタ (日付語ゼロでも再現) / ConversionRequest 寿命 (static 参照で健全) / Arena 実装。
- **真因 = ラッパー TU の NDEBUG 欠落による ODR 違反** (ASAN が名指し):
  `converter::Candidate` は NDEBUG 無しだと `std::string log` メンバが増えて sizeof が変わる
  (candidate.h `#ifndef NDEBUG`)。ライブラリは Release (-DNDEBUG、188B)、ラッパー mozc_qb.cc は
  素の -O2 (debug レイアウト ~200B) でコンパイルしていたため、ラッパー側にインライン展開される
  Segments/Arena のデストラクタが存在しない log メンバをオフセット 188 の先に読み書きして
  ヒープを黙って破壊していた。np2.h の NP2OSCFG 二重定義ハング (2026-06) と同族の ODR 事故。
- 修正 = link_qb.sh に **-DNDEBUG** 1 個。修正前 = 必ず 2〜8 回目で再現 → 修正後 = **1000 連続
  変換ノーエラー**。レシピ (mozc-wasm-build/README.md) に罠として太字で記録。
- 教訓: 条件付きメンバを持つヘッダ (NDEBUG/デバッグフラグでレイアウトが変わる型) は、
  ライブラリとラッパーのコンパイル条件を必ず一致させる。

### 句読点の即確定 (同日追記 3 — 実機フィードバック)

- 報告: 文中の「.」は 。 になるが、バッファが空のとき単独で打つと ASCII のピリオドが
  ゲストへ確定入力される (「?」等も同様)。
- 対応: 実 IME の「句読点は即確定」に合わせ、空バッファでの `. , ? ! [ ] - /` は
  全角 (。、？！「」ー・) を即 SJIS 注入する DIRECT_COMMIT 表を新設。あわせて ？！・ を
  ローマ字テーブルにも追加 (文中でも全角になる)。数字・その他記号は従来どおり透過
  (VZ のコマンド操作を邪魔しない)。回帰 5 ケース追加 (fep_mozc_test 計 23 チェック)。

### 設定パネルに FEP Style (同日追記 4)

- Display グループに「FEP Style (FEP 表示)」select を追加: WX 風=下線 / ATOK 風=反転。
  qbDebug.fepstyle と同経路 (setupSettings の APPLY 経由)、localStorage 永続化・起動時復元。
  互換ノブではなく「当時どの FEP で打っていたか」の再体験の好み選択という位置づけ。

### タイムゾーン注入 — 「いま」が 9 時間ずれる根治 (同日追記 6)

- 報告: 「いま」の変換で 9 時間前の時刻候補が返る (「きのう」の日付候補も 1 日ずれ)。
- 真因: wasm に zoneinfo が無く TZ も未設定のため、mozc の日時リライタが使う absl/cctz の
  local_time_zone() が UTC にフォールバック (JST = UTC+9)。POSIX 形式 (JST-9) の TZ も
  zoneinfo 不在では解決できない。
- 対応: cctz が zoneinfo 無しで合成できる固定オフセットゾーン名 **`Fixed/UTC±hh:mm:ss`**
  (time_zone_fixed.cc FixedOffsetFromName) をホストの Date オフセットから組み立て、
  mozc-worker.js の preRun で ENV.TZ に注入 (リンクに ENV export 追加)。
  実測: いま → 午前6時36分 (ホスト一致)・きょう → 2026年7月8日 水曜日 ✓。

### 設定モーダルのスクロール構造 (同日追記 5)

- 従来は #settings-box 全体が overflow:auto でタイトル・× ボタン・フッタ (既定に戻す/閉じる)
  まで巻き添えでスクロールしていた。box を flex column 化し、新設の #settings-body だけが
  スクロール (ヘッダ/フッタ固定・フッタに区切り線)。項目が増えても操作ボタンが常に見える。

## [HLE FEP M1 — 未確定文字列のゲスト画面内インライン表示 (VZ 実地検証込み)] — 2026-07-07

日本語入力の第 2 経路として HLE FEP を新設 (M1)。実 PC-98 の FEP (ATOK/VJE/WX...) と同じ
役割分担 — キーをアプリより上流で飲み、変換中のよみをテキスト VRAM に自前描画し、確定
SJIS を入力ストリームへ流す — を、キー横取り・ローマ字→かな変換はホスト (JS)、画面描画・
復元はブリッジ (C) という分担で再現する。既存のホスト IME 経路 (下部入力欄) は不変・併存。

### 実装

- **native/dos_fep.c/h (新規)**: `np2kai_fep_show(sjis, attrs, len)` / `np2kai_fep_hide()`。
  カーソル位置は GDC HW カーソル (master CSRW、EAD=row*80+col) を正とする (VZ 等のフル
  スクリーンアプリは DOS CON を通らないため。画面外 EAD は 0:0710h/071Ch フォールバック)。
  描画規律 = 毎回 restore-all → save → redraw。**復元はセル単位の所有権検証つき** —
  「今の VRAM がまだ自分の描いたままか」を照合し、アプリが上書きしたセルには触らない
  (確定注入→アプリのエコー直後に次の composition が始まる高速タイプで、無条件復元が
  エコー済み文字を古い退避内容で潰す取り合いをセル粒度で根治)。リセット時は qb_fep_reset
  で状態破棄 (復元しない — 退避内容の書き戻しは初期画面にゴミを出す)。
- **dos_int21.c**: FEP 用に属性明示版セル書き込み `qb_tty_put_ank` / `qb_tty_put_kanji_sjis`
  (一時差し替えで既存プリミティブへ委譲 = セル符号化・kanji-access 保証・dirty 通知を共有) と
  `qb_tty_text_rows` を追加。
- **web/player/fep.js (新規)**: 純状態機械 (DOM/emu 非依存・依存注入)。ローマ字→ひらがな
  標準テーブル ("nn"+母音/y → ん+n○ の実 IME 挙動込み)、Space=変換 (M1 スタブ = ひらがな/
  カタカナ巡回)・Enter=確定・Esc=取消・BS=編集。変換エンジンは convert() 1 点差し替え
  (Mozc-Wasm が将来ここに入る)。配列エンジン (keymap-format) も前段置換で入る設計。
- **bridge.js**: Ctrl+Space トグル (実機の CTRL+XFER 相当) + keydown 横取り + 属性スタイル
  テーブル (`qbDebug.fepstyle('wx'|'atok')`: wx=よみ白下線/注目白反転・atok=よみ白反転/
  注目黄反転、値は仮置きで実画面 A/B 待ち) + `qbDebug.fep(0|1)`。確定 = 復元 → SJIS 注入の順。
  worker/local 両モード配線 (emu-worker.js に fepShow/fepHide メッセージ)。

### 検証 — tools/fep_test.js (新設、VZ 1.60 実物の編集画面上で)

- VZ.COM (BSD-3、testdata) + VZ_98.XDF から抽出した VZ.DEF 群を /run に置き編集モードまで
  headless 起動 (XDF 不在環境は DEF プロンプト画面上で縮退実行)。
- 16 チェック全 PASS: セル符号化+属性 / 表示更新で古い表示が残らない / hide で 1 バイトも
  違わない完全復元 / アプリ上書きセルは復元しない (所有権) / 確定注入が VZ 本文にエコー
  (VZ 直書き形式 左=ku・右=ku|0x80 で照合) / **確定→即次 composition の取り合いでもエコー
  本文が壊れず overlay の痕跡ゼロ**。
- 既存回帰 全 60+ テストスイート green (vz_test / ime_inject / conwork / gdc_cursor 等)。

### 経緯・設計判断

- 発端はユーザー提案「INT 2Fh で FEP を偽装し Mozc-Wasm で変換」。調査の結果 PC-98 の FEP は
  「アプリから呼ばれる側」ではなく「キーを乗っ取り画面に描き確定を流し込む側」で、アプリ側
  API (MS-KANJI API / 各社独自) は存在検出と ON/OFF 制御が主 — よって主役はホスト側変換
  ループ + ゲスト画面内描画、INT 2Fh 応答は脇役として後続 (存在を名乗るのは制御 API を本当に
  効かせられるようになってから — 嘘の成功より正直な失敗)。
- M1 ゴールは「VZ Editor で不具合が生じない」(ユーザー指定)。表示位置はインライン
  (composing 中はアプリが静止しているので取り合いが最小、VZ の時計は最下行で被らない)。
- 後続: Mozc-Wasm ビルド spike (BSD-3 = 配布方針に整合、SoundFont 同様の遅延フェッチ想定) /
  keymap-format ランタイム (新配列、ホスト側一択 — 同時打鍵の時間窓はゲスト TSR では無理筋) /
  候補一覧窓 / FEP 流派 API の需要実測 (probe カウンタ)。

## [DOS 内割り込み窓を再現 — sol110 ソリティアのフリーズ根治 (SimK 氏報告)] — 2026-07-06

SimK 氏報告: sol110.lzh (DOS 版ソリティア, J.Oketani 氏, 1994) が「一見動くが、カードを
中途半端な場所に移動するとフリーズ。-T (タイマ割り込み不使用) なら OK」。ヘッドレスで
マウス D&D を注入して再現 (ドロップ直後に INT 33h ポーリングが +100k/120f → 0 に停止) し根治。

### 真因 — HLE には実 MS-DOS の「DOS コール中だけ割り込みが有効」という窓が無かった

- sol110 は INT 1Ch AH=02h 単発タイマを callback 内から自己再アームして周期化する典型作法
  (静的に CD 1C が無いのは Turbo C int86 系がスタック上に INT 命令を動的生成するため)。
  スナップバックアニメーションはこの tick を待つ。
- NP2kai 側のタイマ経路は完全にシロ: 合成 BIOS の IRQ0 ハンドラ (FD80:01FC) は 0:058A を
  デクリメントし満了で INT 07h 経由 callback 呼び出しまで実装済み。単発発火・自己再アーム
  とも単体 COM では正常動作を実測確認。
- 決め手は診断値: arm 後も 0:058A=1 固着・irr=1 (IRQ0 係属)・imr=7C (アンマスク済) なのに
  isr=0 = **CPU が一度も割り込みを受理していない**。ゲスト IF=0 が全サンプルで観測された。
- sol110 は Borland disable() 系で **CLI したまま** INT 21h AH=0Bh / INT 33h をポーリングして
  回るプログラム。実 MS-DOS では INT 21h ディスパッチャが入口で CLD; STI するため、CLI した
  ままの呼び出し元でも「DOS コールの最中だけ」係属 IRQ が配送されていた (これが実機で動く
  理由)。我々の HLE は C で原子的に処理して即 IRET するのでこの窓が存在せず、tick は永遠に
  係属のまま → フリーズ。-T はタイマ不使用でポーリング駆動になるため無事、とも整合。

### 修正 (native/dos_loader.c — INT 21h トランポリン 2 バイト追加)

- `NOP(hook); IRET` → `NOP(hook); STI; CLD; IRET` (put_trampoline_sti)。フック処理後、
  IRET 直前に係属 IRQ の配送点が 1 回開く。i386c の STI は shadow (次 1 命令 inline 実行)
  → IRQCHECKTERM の実装なのでこの並びで正しく機能する。IRET がスタックの FLAGS を pop
  するので **呼び出し元の IF/DF は変化しない** (窓は漏れない)。CLD は実 DOS ディスパッチャ
  と同じ選択 (NOP だと biosfunc を余分に踏む)。
- blocking 入力の再ポーリング経路 (CPU_IP-- → NOP 踏み直し) は IRET 非到達で窓が開かない。
  CLI + blocking 入力 + タイマ併用の実例が出たら拡張 (INT 33h/DCh への窓も同様に据え置き)。
- 副産物: qbDebug 向けに np2kai_debug_get_reg16 へ診断 index 13〜18 (FLAGS / PIC imr,irr,isr /
  PIT ch0 ctrl,flag,value / systimer nevent 生死・残 clock) を追加 (native/bridge.c)。

### 検証

- 再現ハーネス (マウス注入 D&D): 修正前 = ドロップ後 INT 33h +0/120f (フリーズ)、
  修正後 = +83k/120f 継続・タイマ正常満了・カードは列へスナップバック (PNG 確認)。
- falsify: 同一ビルドで「窓の無い INT 2Fh」をポーリングする変種 COM はハングしたまま =
  窓が配送点であることの因果を分離確認。
- 回帰 `tools/int1c_timer_test.js` (T1 単発発火 / T2 自己再アーム ×50 / T3 SOL 同型
  CLI+INT 21h ポーリング + IF 漏れ検査)。既存全回帰スイート 60 本ゼロ失敗。

## [filer 同期の取りこぼし根治 — 爆速プログラムが作ったファイルが一覧に出ない (Stosstruppe 氏 fig1)] — 2026-07-05

Stosstruppe 氏の同じ X 投稿 (6/28) にあった fig1.exe の報告「D&D して Run すると何も作られず
code 0 で終了。Open して Run すると a.txt が作られる」の調査と根治。

### 真因 — D&D vs Open は無関係、run 開始 snapshot と reset の順序 race

- D&D と Open は同一の openDropped → 同一の Run 経路で、staging に差は無い。
- エンジン層はシロ: fig1 相当 (creat→write→close→exit) は **boot 込み 1 フレームで完走**し
  (headless 実測)、a.txt は MEMFS に正しく作られていた。「作られない」は見え方の問題。
- 真因は runStaged の順序。旧: `loadLoaderDisk (reset) → fsSnapshot (一覧同期の基準)`。
  reset の直後に worker の tick が 1 回でも先行するとプログラムが走り切り、作られた a.txt が
  基準 (fsSnapshot) に含まれてしまう → 差分同期 (syncRunDir) は「開始時から存在・不変」と
  みなして**一覧に永遠に載せない**。tick と scanRun メッセージの競争なので結果は
  非決定的 — 報告の「D&D だと出ない / Open だと出る」は経路でなく race の裏表。

### 修正 (web/player/bridge.js のみ・2 点)

- **fsSnapshot を reset より前に**: runStaged を `startRunSync (基準確定) → loadLoaderDisk (reset)`
  の順へ。基準確定後に書かれたファイルは必ず差分として拾われる (実行中 1s ライブ反映 +
  終了時の最終同期)。
- **基準は raw スキャンで撮る**: snapshot が reset 前に走ると hideEngineFiles (音楽セッションの
  注入エンジン隠し) が前 Run の値のままなので、フィルタ済みスキャンだと音楽→ゲーム Run の順で
  PMD86.COM/PMP.COM が基準から漏れて一覧に出てしまう (audit で直した「Stop 後エンジン出現」の
  再発形)。raw で基準に含めれば不変ファイルとしてスキップされる。実行中の一覧反映は従来どおり
  フィルタ済み。

## [INT 23h (Ctrl-C ハンドラ) 発火を実装 — Stosstruppe 氏 X 投稿 fig5 の指摘に対応] — 2026-07-05

Stosstruppe 氏 (@Stosstruppe) が X に投稿したテストプログラム 5 枚 (fig1/fig5/fig6 の C + MASM
リスティング) を解読。
fig1 (環境セグメントのファイルダンプ) と fig6 (INT 2Fh multiplex C0-FFh スキャン → 全 AL=0) は
既存実装で実 DOS と同挙動、残る指摘 = fig5 の **INT 23h (^C) 未サポート** を根治した。

### ブラウザで機能するかの事前調査 (結論: する)

- NP2kai bios09 の CTRL バンク (keytable.res) は C キー (scan 0x2B) を **0x03 に変換済み** =
  ゲスト側は最初から完成していた。
- 唯一の障壁は bridge.js の「Ctrl 修飾中の他キーはブラウザへ委ねる」早期 return で C が届かない
  こと → **Ctrl+C だけ例外透過** (preventDefault 付き。canvas 上に選択は無いのでコピーを奪っても
  実害なし。keyup は pressed セット基準なので対称性は自動)。

### 実装 (native/dos_int21.c + dos_loader.c、新トランポリン不要 = patch/submodule 無変更)

- **発火点** (実 DOS 契約): cooked コンソール入力 AH=01/08/0Ah/0Bh/3Fh handle 0 が ^C (03h) を
  見たら "^C"+CRLF をエコーして int23_raise()。AH=06/07h と raw モード (IOCTL bit5) は見ない。
  AH=0Bh は kb_peek_char (消費しない覗き見) で「状態問い合わせでも次が ^C なら発火」を再現。
- **既定ハンドラ = プログラム中断**: IVT[0x23] の既定を INT 20h トランポリン (F000:EE20) へ向け、
  int23_raise はこのベクタ値を「既定」と認識して guest を経由せず直接 signal_exit2(0, type=1)
  (AH=4Dh に ^C 終了 type 1 を報告)。
- **ユーザーハンドラ (AX=2523h)**: INT フレームの復帰先を INT 21h トランポリンの NOP (F000:EE10)
  自身にして発火。ハンドラが IRET すると NOP 踏み直し = 中断された入力コールが同レジスタで再開
  (実 DOS の「IRET なら DOS 呼び出し再開」契約と同型)。far RET 復帰 (FLAGS 残留で SP が 2 少ない)
  は dispatch 入口の SP 規律で判別し、CF=1 なら中断・CF=0 なら残留 FLAGS を捨て再開。ハンドラ内の
  入れ子 INT 21h (fig5 の AH=09h 表示等) は SP 不一致で素通り = pending 継続。
- **PSP+0Ah/0Eh/12h (INT 22h/23h/24h) の保存/復元** (dos_hle_gaps §18 の一残件): PSP 構築時
  (最上位 build_psp / EXEC 子インライン) に現在ベクタを保存、終了時 (4Ch/INT 20h/TSR) に
  psp_restore_term_vectors で IVT へ復元 — 差し替えた ^C ハンドラのダングリングを塞ぐ。

### 検証

- 回帰 `tools/int23_test.js` 新設 (14 チェック): 既定中断 + "^C" エコー / fig5.asm 同型バイト列
  (ハンドラが "hoge" を出して IRET → 継続、2 発目も可、ESC で exit 7) / far RET CF=1→中断・
  CF=0→再開 / AH=0Bh ポーリング中断 / 3Fh cooked 行入力途中の中断 / 終了後の IVT[0x23] 復元。
- 既存回帰 42 スイート (stdin/exec/TSR/batch/tty/touhou/xms/mouse 他) 全 PASS = ゼロ回帰。
  exec_env_test が一時 FAIL したのは子終了ログへの type 挿入がテストの正規表現を壊しただけ
  (ログ書式を復元して解消 — 実回帰ではない)。

## [精査グループ B 完結 — ちびおと ADPCM -10dB を実測確定し BEEP ブーストを専用ゲインへ再設計 (patch 06)] — 2026-07-05

精査残件の最後のグループ。#15「ちびおと ADPCM が BEEP ブースト相殺の巻き添えで減衰している疑い」を
headless で客観実測し、クロ確定 → 設計ごと根治した。

### 実測 (ユーザーの耳に頼らない A/B)

fmp_test.js のハーネス (FMP 常駐 + PLAY、ちびおと ON、毎回 reset = ブラウザ Run と同条件) を流用し、
beepgain 383 (既定) ⇄ 100 で PCM ストリームを丸ごと収集して比較:
- 対照 (.opi FM のみ): 完全同一 = FM は無関係
- 検出力ガード (adpcm ノブ 0⇄128): 差あり = ADPCM 成分が窓に実在
- 実験 (.ovi ADPCM 入り): **ストリームが変化 = vol_pcm 相殺が fmgen ADPCM に素で効いている**
- ADPCM 成分単体 (mute run とのストリーム減算): **既定 (vol_pcm=25) は意図値 (64) より −10.0dB**
  (TODO の理論見積 −21dB は fmgen の dB スケール解釈が想定の半分だったため過大。実測が正)

注: 最初の測定は「create 内 reset が set_beep_gain(400) 適用後」である罠で両群同一になり無効だった。
gain 変更後に明示 reset (ブラウザの毎 Run と同条件) を挟んで有効化。ちびおと実機確認 (06-27) は
beep ブースト既定化 (06-28) の前なので、本番 ADPCM はユーザーが当時承認した音より 10dB 小さかった。

### 根治 (patch 06_beep_gain — 設計ごと)

旧設計 = vol_master を 255 へ上げ BEEP を持ち上げ、vol_pcm=25 で ADPCM/PCM を相殺 (整数経路のみ有効)。
新設計 = **BEEP 専用ゲイン g_qb_beep_gain (bridge.c 定義・既定 100) を beepg.c のレンダラ内で volM に
畳む** (y2k クランプと同じ extern 共有パターン)。他音源への波及がゼロになるので:
- fmgen ADPCM (ちびおと) が意図値 vol 64 へ復帰 (**+10dB 是正**)
- vol_master=100 / vol_pcm=64 の中立に戻り、**設定パネル adpcm スライダとの奪い合いが根本解消**
- 隠れ副作用も解消: vol_master=255 は qbDebug.fmgen(0) A/B 時の opngen FM を 2.55 倍で鳴らしていた
- beepgain が完全 live 化 (旧: ADPCM 相殺が次 reset 待ち)
- 整数経路 ADPCM/PCM は 64×100=6400 ≈ 旧 25×255=6375 (+0.03dB) で実質不変

### 検証
- **新設回帰 `tools/adpcm_beepgain_test.js` (3 PASS)**: ①検出力ガード (adpcm 0⇄128 で差が出る =
  空虚な PASS を防ぐ) ②beepgain 383⇄100 でストリーム完全一致 (旧設計ではここが不一致) ③既定の
  ADPCM レベル = vol 64 と完全一致。corpus 不在時は SKIP (CI 安全)。
- `beep_gain_test` 3/3 — BEEP peak 7833・比 3.82x = **旧実装と同値** (BEEP 側はゼロ回帰)
- bio100 triage --fresh ベースライン完全一致 (描画到達 25/動作確認 27/EXIT 0/CRASH 0)
- 全テストスイープ **61/61 PASS** (既存 59 + faithful_gap + adpcm_beepgain。pmd/fmp/rhythm/vol の
  音系回帰含む)
- **ブラウザ実機確認済み (ユーザー、2026-07-05)**: 「パーカッションがあきらかに変わって良くなった」
  = ADPCM +10dB 是正を聴感でも確認。BEEP SE ほか他音源も問題なし。**精査残件はこれで全グループ完結**
  (D は据え置き確定 = 当たり付けリファレンス)。

**デプロイ済 (2026-07-05)**: commit 310c484 を push + wrangler で本番反映。wasm md5 が
local/プレビュー/本番で一致 (bd01339e…)。

## [精査グループ C 完結 — dos_hle_gaps §4 faithful 化 4 点 (C 側)] — 2026-07-05

精査残件グループ C の後半 = 実 DOS との乖離 4 点を faithful 化 (native/dos_int21.c、Wasm
再ビルド済)。いずれも「嘘の成功より正直な失敗」ポリシーの適用。**ブラウザ実機スモーク済み
(ユーザー、2026-07-05 — 通常タイトル/テキスト系とも変化なく普通に動作) = グループ C 完結**。

**デプロイ済 (2026-07-05)**: JS 側 4 件 (b3c35b3) + 本 4 点 (bce51df) を push + wrangler で
本番反映。wasm md5 が local/プレビュー/本番で一致 (73adfeeb…)、JS マーカ (releasePadKeys /
stageMusic 移動) も本番 URL で確認済。

- **§4-2-10 AH=0Ah の Enter エコーを CR のみに**: 実 DOS は buffered input の確定を CR 単独で
  エコーする (カーソルは同じ行の桁 0 へ。LF はプログラム側が出す規約)。旧実装の CR+LF は
  自前で LF を出すソフトが 1 行余分に進む。3Fh handle 0 の cooked 行入力は別契約
  (行+CR LF、np21w 突合済) なので不変。
- **§4-1-3 read-only open への AH=40h write を CF=1/AX=5 に**: 旧実装は fwrite が 0 を返して
  「0 バイト書けた・成功 (CF=0)」になり、CF しか見ないソフトが書けたと誤認して進んでいた。
  CX=0 の truncate も同じ検査を通る (従来は ftruncate の EINVAL 頼み)。判定は g_fh[].mode
  ("rb" = AH=3Dh AL=0 の read-only open)。
- **§4-1-4 AH=41h Delete のエラー出し分け**: 一律 AX=2 だったのを open/create 系と同じ
  st 基準に: 途中ディレクトリ欠=3 (path not found) / 親はあるがファイル無し=2 / 実在する
  のに消せない (ディレクトリ等)=5 (access denied)。
- **§4-2-15 IOCTL AL=01h にハンドル検証**: AL=00h と同じ検証 (標準デバイス 0-4 と open 済み
  以外は AX=6)。旧実装はどんな BX でも黙って CF=0 成功で AL=00h と非対称だった。open 済み
  ファイルハンドルは従来どおり no-op 成功 (AL=00 と対で呼ばれるため、失敗にすると回帰する)。

### 検証
- **新設回帰 `tools/faithful_gap_test.js` (19 項目 PASS)**: 分岐なし線形 COM (int 21h 直後に
  AX 保存 + `sbb ax,ax` で CF を語化・固定番地スロット) で 4 契約を直接照合。ro-write 後の
  ファイル無傷 (MEMFS byte 照合)・delete の実消滅・0Ah 確定後のカーソル行不変 (0:0710) まで確認。
- 既存テストスイープ **59/59 PASS** (stdin 3 本・dev_info・seek_trunc・conwork・touhou 4/4 含む)。
- **bio100 triage --fresh がベースライン完全一致**: 描画到達 25/31・動作確認 27/31・EXIT=0・
  CRASH=0 (BUSY=DYNAMO16 は従来からの分類癖・pc=USER で生存)。

## [精査グループ C の JS 側 4 件 — 音楽初回スワップ / Stop 後エンジン出現 / パッド blur / Pointer Lock ガード] — 2026-07-05

精査残件グループ C (挙動変更系) のうち JS のみで完結する 4 件。Wasm 再ビルド不要。
**4 件ともブラウザ実機確認済み (ユーザー、2026-07-05)**。グループ C の残りは
docs/dos_hle_gaps.md §4 の faithful 化 4 点 (C 側・要リビルド)。

- **#5 音楽セッション初回スワップの off-by-one (emu-worker.js)**: 残響対策 (clearRing+
  swap-silence) の判定フラグ `g_musicStarted` を reset で倒していたが、初回パスは
  stageMusic → musicPlay(曲A) → reset の順なので、曲 B への最初の差し替えだけ対策が
  空振りしていた。倒す場所を stageMusic (新セッション確立) へ移動。全 reset 経路が
  `musicSessionUp=false` に倒す = 次の再生は必ず stageMusic を再走することを確認済み。
- **#6 Stop 後に注入エンジン PMD86.COM/PMP.COM が一覧に出現 (bridge.js)**: scanRun は
  worker 往復の await **後** に hideEngineFiles を読むため、resetToIdle が同期でフラグを
  倒すと最終 syncRunDir は必ずフィルタ無しで走っていた (レースでなく決定的)。stopPolling
  が onExit の Promise を返し、resetToIdle がそれを await してからフラグを倒す順序に修正。
  副次効果: Stop 時のセーブ最終取り込み完了がリセット進行より前に保証される。
- **#14 パッド押しっぱなしタブ切替でゲスト自走 (bridge.js)**: blur ハンドラが pressed
  (キーボード) だけ解放し padPressed を放置 + 非表示タブでは rAF 停止でエッジ検出も
  走らなかった。`releasePadKeys()` 新設、blur + visibilitychange (非表示化) で
  キーボード/パッド両方を解放。復帰後もボタンを握ったままならエッジ検出が張り直す。
- **#16 worker 初期化中の Pointer Lock TypeError (bridge.js)**: makeWorkerEmu の await 窓
  (秒オーダー) で canvas クリック→マウス操作すると未代入の `emu` を触って TypeError。
  mousemove / mousedown / mouseup / pointerlockchange の 4 ハンドラに `if (!emu) return;`。

検証: node --check OK。実機 = #5 初回差し替えで前曲の尻尾が漏れない / #6 Stop 後に一覧へ
エンジンが出ない / #14 タブ切替で自走しない / #16 初期化中の操作でエラー無し (ユーザー確認)。

## [精査グループ A — 小修正 9 件を一括 (堅牢化 + honest failure)] — 2026-07-05

精査残件のうち「小さくて低リスク」の 9 件 (ユーザー選択)。JS 5 + C 4、リビルド 1 回。
**デプロイ済 (2026-07-05、最優先 4 件と合わせて本番反映。wasm md5 一致 + JS/HTML の変更マーカを
本番 URL で確認済)**。残件はグループ B/C = TODO.md 精査節に再開手順つきで記録、D = 据え置き
(当たり付けは docs/dos_hle_gaps.md §4)。

### JS (archive.js / diskimage.js / index.html)
- **origSize キャップ**: 細工/破損 .lzh のヘッダ u32 origSize (FFFFFFFF 等) を無検証で
  `new Uint8Array()` に渡してタブ OOM → 64MB or comp×2048+64KB 超はエントリ単位 skip +
  console.warn。**lh5_test 実書庫 1315 エントリ無回帰** = 正規品を誤射しない反証。
- **parseEntry 境界チェック**: 末尾切詰め .lzh がヘッダレベル読みで throw し読めていた
  エントリごと全滅 → base+22 境界で正常終端扱い (エントリ単位 skip 方針と整合)。
- **parseZip の前置データ zip**: CD 0 件 (空配列=truthy) で LFH フォールバック不達 →
  `entries.length` チェック + **cdOffset shift 補正 (実 CD 位置 = EOCD−cdSize、Info-ZIP 流。
  cdOffset に CDH sig が無いときだけ適用)**。合成 zip (前置 16B) で通常/前置とも展開成功。
- **diskimage parseDir**: 訪問済みディレクトリクラスタ未記録で、自己参照 subdir の細工
  イメージが depth ガード内でも B^16 に組合せ爆発 → seenDirs Set。diskimage_test 30/0。
- **Open ピッカー accept に .lha/.lzs 追加** (D&D では受理済みだったのに選べなかった)。

### C (dos_loader.c / dos_int21.c)
- **MCB 走査 4 ループに前進保証** (`nxt <= s` で break): ゲストが MCB size を踏むと 16bit
  ラップで nxt==s → ホスト C 無限ループ = run_frame が返らず worker 凍結 (Stop も死ぬ)。
  実 DOS なら「ゲストが固まる」だけの事故がホスト被害に格上げされるのを防ぐ。
- **qb_env_set の 1 バイトスタック OOB**: len=207 で '=' 無しの set 文が tmp[208] に NUL →
  クランプを sizeof-2 に。
- **AH=4Dh に TSR 終了種別 type 3**: g_last_exit_type が 0 代入しか無い死にフィールドだった。
  signal_tsr で 3 = 実 DOS 同様「常駐成功したか」を 4Dh で確認するインストーラが正しく判定。
- **ESC[1J (先頭〜カーソル消去)**: 0K/1K/2K は揃っていたのに J だけ p=1 が欠けて無言 no-op
  だった。INT DCh CL=10h AH=0Ah DX=1 も同経路で解消。

### 検証
回帰 28 本すべて PASS (seek_trunc 8/8・lh5 1315 エントリ・diskimage 30・intdc/esc/sgr 系・
touhou 4/4 含む)。書庫修正 3 件は合成入力 (origSize 爆弾 / 切詰め書庫 / 前置 zip) の単体
チェックでも直接確認。node --check OK。

## [全体コード精査の最優先 4 件を修正 — mouse33 0除算 / mergeEntries / 40h・42h / worker エラー伝搬] — 2026-07-05

### 発端
コードベース全体の精査 (多エージェント + 手動裏取り) で S/A 級のバグと実 DOS 乖離を洗い出した
(一覧 = TODO.md「全体コード精査 (2026-07-05)」/ docs/dos_hle_gaps.md §4)。うち最優先 4 件を修正。
残りは要相談。

### 1. mouse33 の 0 除算 → Wasm 全体 trap (本番クラッシュ・C)
`g_m33` の静的初期化が `.mode` のみで ratio_x/ratio_y=0。ratio を 8 にする m33_soft_reset は
初回 Run (loader-start) まで走らない一方、JS は待機画面でも Pointer Lock 中の mousemove を
無条件転送するため、「Run 前に canvas クリック → マウス移動」で `fx / ratio_x` が i32.div_s
trap = プレイヤー全体死亡 (リロードまで復旧不能)。mouse33 既定 ON (2026-07-03) 以降の本番に実在。
- 修正: 静的初期化子に ratio 8/8 + fn17 (状態復元) にゲスト由来 ratio=0 のサニタイズ (fn0F と同じ 0 拒否)。
- 検証: 新ビルドで「create 直後 (Run 前) に mouse_move/button 100 連打」→ trap しない。
  mouse33_test 4/4 (真理値表不変)。

### 2. mergeEntries の stale 参照 — ＋Add 上書き後の ▶ Run が旧バイナリを実行 (JS)
mergeEntries が同名エントリをオブジェクトごと置換し、selectedEntry / selectedRecipe.targetEntry /
viewedEntry が旧オブジェクト (旧 .data) を掴んだままだった。パッチ版を重ねても Run/Save が上書き前の
バイトを使う。armed チップだけ消えるので気づきにくい。
- 修正: syncRunDir と同じ「in-place 更新 (同一性保持)」へ (Object.assign)。選択中の .bat 自体が
  差し替わった場合は resolveBat でレシピも作り直し (解決不能になったら正直に選択解除)。

### 3. INT 21h AH=40h CX=0 truncate + AH=42h 負 seek — 実 DOS 意味論へ (C)
- **40h CX=0**: 実 DOS は「現在位置でファイルを切り詰め/延長」(seek→write(0) でセーブを短く
  書き直す定石)。未対応だと旧データの尻尾が残り固定長パースが壊れる遠隔破壊型だった。
  fflush + ftruncate(fileno) で実装。read-only ("rb") ハンドルは EINVAL → 実 DOS 同様 error 5。
- **42h 負 seek**: 実 DOS は whence=1/2 で先頭より前へ seek してもエラーにしない — 負位置を
  DX:AX (CF=0) で返し、後続 read/write が error 5。旧実装は fseek 失敗を CF=1/**AX=6 (invalid
  handle!)** にしていて、`seek(-N, SEEK_END)` で末尾フッタを後読みする型が異常系へ落ちた。
  ハンドル表に neg_pos (負の論理位置) を持たせ、負なら実位置は先頭に置き read/write が AX=5、
  非負 seek で解除。EOF 超えの SEEK_SET は従来どおり成功。
- 回帰: **tools/seek_trunc_test.js (新設・8/8 PASS)** — 合成 COM (nasm) が create→write→truncate→
  END-100 (CF=0・DX:AX=FFFF:FFA4)→負位置 read (CF=1/AX=5)→復帰 read まで一気通貫 +
  harness が MEMFS の実ファイルサイズ 8 を直接確認。

### 4. worker のエラー伝搬 — デプロイ事故の「無言の真っ暗」を根治 (JS)
emu-worker.js の init が async fire-and-forget で、importScripts 404 / wasm instantiate 失敗が
unhandled rejection → reply が返らず bridge.js の await が永久 pending (local モードは showFatal が
出るのと非対称)。onmessage の同期例外 (FS の ENOTDIR 等) も同様に握りつぶされていた。
- 修正: worker 側 = init を .catch で error reply 化 + onmessage 全体を try/catch (id 付きは
  error reply で await を必ず決着)。親側 = call() を reject 対応にし ({error} reply → reject)、
  init 失敗は showFatal、FS 例外は openDropped 等の既存 catch に流れて ERROR 表示になる。

### 回帰確認 (headless 一式)
seek_trunc (新規 8/8) / mouse33 4/4 / stdin_read / stdin_cx1 / exec_psp / sft / create_sjis /
find_sjis / conwork / dev_info / exe_maxalloc 4/0 / xms / memprobe / int27_tsr / batch 21/0 /
batscript 55/0 / y2k 8/0 / lzh_l1ext / larc / **touhou 4/4** — すべて PASS。JS は node --check OK。
**ブラウザ実機確認済み (同日ユーザー)**: ①Run 前のマウス移動 — 旧版は「worker error: Uncaught
RuntimeError: divide by zero」を実際に再現・新版は何も起きない (真因と修正の両方を実証) /
②＋Add 上書き→Run OK / ③セーブ・ロード不具合なし / ④通常運転問題なし。

## [設定パネル Phase 2 — ゲームパッドのボタン割当 (案A: キー注入のリマップ)] — 2026-07-04

### 実装 (JS/HTML/CSS のみ)
設定パネルに "Gamepad / ゲームパッド" グループを追加。
- **方向モード切替**: カーソル ⇄ テンキー 2468 (既定カーソル・斜めは同時押し)。WASD は PC-98 期の文化でなく
  ゲームも読まないため非採用 (ユーザーと確認)。
- **ボタン→キー割当**: A(0)/B(1)/X(2)/Y(3)/L1(4)/R1(5)/Start(9) に動作キー (Z/X/C/Space/Enter/Esc/Ctrl/
  Shift/None) を dropdown で割当。矢印・Tab は候補から除外 (移動は方向モードが担う)。
- **押下ボタンの live 表示**: パネル表示中はパッドのボタンを押すと該当行が光り「今押したボタン」を表示
  (ラベル無しパッドでも物理ボタンを特定できる)。pollGamepads はパネル中は live 検出のみでゲームへ送らない。
- 割当は quubee_settings_v1 の `pad` に保存・起動時復元。反映は即時。

### 中核 = pollGamepads の if→テーブル化 (ゼロ回帰)
button→NKEY の if 文を PAD_BUTTONS/PAD_KEYS/PAD_DIRS/padBtnMap のテーブルへ。**既定値を現行 if と 1:1** に
した上で、旧マッピングと新テーブルの `want` 集合を全ボタン組合せ (14336) で突合し**不一致 0 を確認** =
既存ユーザーのパッド操作は完全不変。方向モードは PAD_DIRS で切替 (テンキー 8/2/4/6=0x43/0x4b/0x46/0x48)。

### 検証
node --check OK・挙動同一性 14336/0・新 id 存在・タグ均衡・native 無変更。実機 (コントローラ) 確認はユーザー。

### 備考: 案B (ネイティブ PC-98 joyport) は保留
PC-9801-86 の ATARI 仕様ゲームポートを直読みするゲーム向けの「案B」は、SUPPORT_GAMEPORT は ON だが
joymng_getstat=0xff 固定 (ホスト供給未配線)。需要 (joyport-only の corpus タイトル) が出たら別途 C 側で実装。

## [設定コントロールパネル UI (Phase 1) — qbDebug をコンソール無しで触る GUI + ライトモード] — 2026-07-04

### 発端
qbDebug のオプションが増え、設定変更が DevTools コンソール頼みだった。一般ユーザーがコンソールを
開かず主要設定を触れる GUI が欲しい、というユーザー要望。あわせて見やすさ優先のライトモードも。

### 実装 (JS/HTML/CSS のみ・wasm 再ビルド不要)
- 入力バー右端の歯車 (⚙) から開く設定モーダル (#player-modal と同じ紙トーンのクリーンカード)。
  グループ = Sound (音量/FM エンジン/BEEP ブースト/ちびおと/MIDI リバーブ) / Speed (CPU 倍率・目安
  クロック MHz 併記) / Display (30 行/POST) / Compatibility (Y2K/マウス流派/診断ログ) / Appearance
  (ライトモード)。各行は英語ラベル + 日本語ラベル併記、補足は歓迎文と同じ JP→EN。「次の Run から」バッジ。
- **中核設計 = レイヤ方式で回帰ゼロ**: 適用は既存の window.qbDebug.* 経由 (worker/ローカル両対応・
  await で sync/async 吸収)。**既定値は再適用せず**、localStorage(quubee_settings_v1) に保存された項目
  だけを起動時に適用 (新規ブラウザ = 適用ゼロ = 現状一致)。未変更の現在値表示は vol のみ native 読み戻し。
- **ライトモード**: CSS 変数化した app chrome (body/canvas 余白/#screen 枠/#input-bar/アイコンボタン) を
  :root[data-theme="light"] で白系に。ゲーム canvas のピクセルは drawImage 由来で不変。head に FOUC 先読み。
- モーダル表示中は keydown/keyup/pollGamepads の 3 ガードでゲームへキー/パッドを送らない (開閉で releaseHeldKeys)。

### 検証
- 全 native 回帰 PASS (vol/beep_gain/y2k/mouse33/lines30/midi_fx = 無退行・既定値ピン留め)。
- JS 参照 id 27 個すべて HTML に存在・タグ均衡・node --check OK。**ブラウザ実機でユーザー確認済**
  (即時/次Run 両系統・ライトモードのボタンテーマ追従・クロック MHz 併記)。

### 追補 (同日、デプロイ済)
- 別窓ビューア (readme/テキストの拡大プレビュー #viewer-*) をライトモード時に .M ダイアログ (#player-box) と
  同じ紙トーンへ (:root[data-theme=light] 限定の色上書き・文字サイズ/行間は据え置き・ダークはゼロ回帰)。
- 「次の Run から」バッジを英語併記に (「次の Run から / Next Run」・全 5 箇所)。
- マウス流派に **None (ドライバ無し)** を追加 (ユーザー要望)。あわせて `qbDebug.mouse33` が `'off'` 等の真値
  文字列で `mode ? 1 : 0` により誤って MS に落ちていたバグを修正 (`'off'`/`'none'` を明示的に 0=無効へ・
  ベース/worker 両方・数値経路は温存)。単体検証 8/8。

### 次
Phase 2 = ゲームパッドのボタン割当 (pollGamepads の if→テーブル化 → 割当 UI + pad.map 永続化)。localStorage
スキーマは pad セクションを前方互換で見越し済み。

## [Y2K クランプに実行時オン/オフを追加 — qbDebug.y2k(0|1)] — 2026-07-04

### 発端
「1999 年以降の日付を 1999 と偽る Y2K 対策 (蟹味噌のスコアファイル破壊対策) のオン/オフはできるか」
とユーザー質問。実装を確認すると 3 系統に**無条件でハードコード**されており実行時トグルが無かった。

### 既定 ON の妥当性を再評価 (ユーザーと確認)
QuuBee のターゲットは〜1998 年の pre-Y2K 同人/フリーソフトで、コーパスの大半が RTC/DOS の年を
「年-1900」の 2 桁前提で扱う。現在年 2026 を素直に渡すと固定幅セーブが壊れる (蟹味噌 KANI.SCR 等)
ため、**既定 ON は妥当**と判断 (据え置き)。ただし「本当の日付を見せたいカレンダー/時計系ツール」や
Y2K 対応済みソフト・曜日整合の観点で OFF にしたいケースは実在するため、逃げ道 (トグル) を追加する。

### 実装 (native フラグ一括 + JS トグル)
- `native/bridge.c` に共有フラグ `int g_qb_y2k_clamp = 1` (既定 ON) と API `np2kai_set_y2k_clamp(on)` /
  `np2kai_get_y2k_clamp()`。3 系統 (RTC 種=`qb_timemng.c`・RTC 直読み=`calendar.c date2bcd` [patch 03]・
  DOS AH=2Ah=`dos_int21.c qb_era_year`) が各々局所 extern でこのフラグを見る形に変更 (一括制御)。
- `qbDebug.y2k(0|1)` を追加 (worker/ローカル両対応。worker は ctl/query で転送)。引数なしで現在値。
  反映は「次に日付を読む時」から (ゲームは起動時に一度読むので次の Run 推奨)。
- patch 03 は `git checkout` で pristine 復元 → 直接編集 → `git diff` で再生成 (手書きの hunk 崩れ回避)。

### 検証
- 新規回帰 `tools/y2k_test.js` (8 PASS): RTC 年 BCD (種+読出) が ON=99/OFF=26 (host 2026)、
  DOS INT 21h AH=2Ah の CX(年) が ON=1999/OFF=2026、get の既定=1。3 系統すべてトグルが効くことを end-to-end 確認。
- `bash emscripten/build.sh` 成功 (patch 03 冪等 skip)。wasm 再ビルドを伴う。

## [コンソールの診断ログ大量表示を解消 — worker が chatter フィルタを取りこぼしていた] — 2026-07-04

### 発端
ゲーム起動直後にブラウザの DevTools コンソールを開くと「エラーっぽい」表示が大量に出て見づらい、
とユーザー指摘 (`games/touhou/huma_ts2.lzh` 例)。実体は `[dos_loader] staged COM` /
`[int21h/open] … → handle 5` / `[dos_exec] child …` 等の**正常動作の記録**で、エラーではない。

### 真因 = worker (既定) だけ chatter フィルタが未配線
自前 C 側の逐次ログ (`fprintf(stderr,…)`、全て `[小文字タグ]` 形式 = chatter) は Emscripten の
`printErr` に流れる。`web/player/emu-worker.js` の `printErr` が**素の `console.warn`** だったため、
**Chrome が `console.warn`/`console.error` にだけ自動付与するスタックトレース**で 1 行のログが
`printErr → put_char → … → tick` の 15 行に膨らみ「エラーの山」に見えていた。ローカル経路 (`?local`)
には既に chatter フィルタ (`qbChatter=/^\[[a-z]/` + `qbVerbose()`) があったのに、**worker 経路にだけ
配線されていなかった取りこぼし**が真因。

### 実装 (JS のみ・wasm 再ビルド不要)
- worker も chatter を既定で **`console.debug`** (DevTools の Verbose レベル送り = 既定非表示・captured。
  レベルを All にすれば読める) へ。本物の emscripten エラー (`Aborted`/`RuntimeError` = 先頭が `[小文字`
  でない) は `console.error` に残す。`print` (stdout) 側も同じフィルタに揃えた。
- **前面表示トグル** `qbDebug.verbose(1)` を追加 (worker/ローカル両対応・`?debug` / `window.QB_VERBOSE`
  でも可)。worker は printErr ルーティングが worker スレッド内なので `emu.setVerbose` で postMessage 転送。
- ローカル経路も「chatter を drop → `console.debug` (captured)」に統一 (両モードで同挙動)。

### ローカル↔worker ギャップの横断調査
今回の verbose と同型の「ローカルにあるが worker で静かに no-op」を4面で突き合わせ:
共有 `emu.*` メソッド / `qbDebug` ベース vs worker override / メッセージ配線 (emuObj type ↔ worker case)
/ init 分岐。**同型の穴は verbose のみ**と確認 (他の setter は「共有 `emu.*` 経由」か「フラグ + 次 Run 適用」
で両モード対応、同期 getter は override で `NA` 明示)。verbose だけが worker スレッド内グローバル状態を
触る唯一のライブ制御だった。副産物で `setVerbose` をローカル emu 実装にも配置して対称化。

### 検証
- ルーティング分岐を実ログ行で確認: chatter 13 行 → `console.debug` (verbose 時 `console.log`)、
  `Aborted`/`RuntimeError`/`worker error` → `console.error`、全 PASS。
- `node --check` で両ファイル構文 OK。C 側は無変更。

## [LIO GCIRCLE 円弧 + 楕円を実装 — テスター提供 liotest の扇/楕円が出るように] — 2026-07-04

### 発端
テスター提供の LIO 描画テスト `games/liotest.zip` (T1=GCIRCLE 円弧の扇 / T2=真円+楕円+塗り)。
np21w では「同心円弧+放射線の扇」(マゼンタ/緑) が出るが、QuuBee は真円しか描けず扇が崩壊、
T2 の楕円 (黄色い細楕円・赤い大楕円弧) は消滅していた。

### 真因 = NP2kai コアの LIO GCIRCLE が真円専用
`core/np2kai/lio/gcircle.c` の `lio_gcircle` が、GCIRCLE パラメータの開始/終了角 `sx/sy/ex/ey` と
`flag` を無視して常に真円を描き、楕円 (rx≠ry) は早期 return で何も描かない実装だった
(`not support ellipse` TRACEOUT は上流作者自身の未実装マーカ)。我々の HLE でなく上流コアのギャップ。

### 実装 (patch 05_lio_gcircle_arc)
仕様を推測せず、**T1/T2 が GCIRCLE へ渡す実パラメータを printf トレースで実測**し、np21w/DOSBox-X の
描画と突き合わせて確定 (クリーンルーム=他実装のソースは非参照):
- s/e は円周上の絶対座標 `(cx+rx·cosθ, cy−ry·sinθ)`。flag 下位ニブル=円弧・0x60=タイル塗り・0x00=真円。
- **円弧は始点 s から終点 e へ CCW** (N88-BASIC CIRCLE の向き)。パイ放射線は flag bit2=中心→s / bit3=→e。
  ※初回デプロイは回転向きを逆 (CW) に取り扇が上下反転していた (報告者の実機指摘) → 同日 s→e CCW へ是正。
- 楕円 (rx≠ry) も同じパラメトリック経路で輪郭描画。
- **回帰ゼロ設計**: 真円 (円弧でない かつ rx==ry) は既存の整数ミッドポイント経路を byte 同一で温存。
- FP (math.h atan2/cos/sin) は np2kai コアに前例あり (sound の sin/cos/M_PI)。
- 残: タイル塗り (flag&0x60) は輪郭のみ。本塗り=GPAINT 未実装は別スコープ (将来)。

### 検証
- 新規回帰 `tools/lio_gcircle_test.js` (10 assert PASS。扇の円弧が北を通る/開ウェッジが空/楕円の存在)。
- 既存グラフィック/tty 回帰 (graph_mode/esc_seq/sgr/intdc_screen/conwork/csi_priv) 全 PASS。
- パッチは pristine な gcircle.c へ clean 適用 → ビルド成功 (再現性 OK)。
- **PR 候補**: NP2kai (AZO234・MIT) の上流未実装 TODO を埋める形。素案は TODO.md。

## [INT 33h マウスドライバ HLE — MS/NEC 二流派を実測で決着し両ペルソナ実装 (既定 MS)] — 2026-07-03

### 需要調査 (プローブ → 静的 → 実行時)
INT 33h を XMS/EMS と同型の需要プローブ化 → corpus 46 書庫を CD 33 静的スキャン →
候補 23 書庫を headless 実行。実際に INT 33h を呼ぶのは **3 本** (bepn=ぶエぽん・
brpn=ぶろぽん・ADV98) で、全て起動時 AX=0 検出のみ (不在応答で諦めていた)。bio_100 はゼロ。

### 二流派問題の決着 = 実ドライバの実測 (tools/mousetest/)
NEC 仕様と MS 仕様はファンクション番号の意味が食い違う (fn3 の戻り・fn7/8・範囲設定)。
MOUSETEST.COM (nasm 自作、レジスタダンプ + 範囲設定ペアのクランプ判別) を我々のエミュ内で
実ドライバに当てて測定した:
- **MS 仕様 = 実物 MS Mouse 7.06**: fn3 AX 温存・BX ビットフィールド、fn7/8=範囲設定、fnFF=no-op
- **NEC 仕様 = HImouse v0.2 -n** (games/fixture/himus02.lzh、緋色樹氏 1994 の NEC/MS 切替型フリードライバ。
  ユーザー提供の決定打): fn3 AX=左/BX=右 (0/FFFF)、fn5-8=左右 press/release 情報、**範囲設定=fn10h/11h**
  (bepn の NEC 枝が使う fn0A/0B は実測で空振り = 渡す値が既定値なので実害なしという綺麗な謎解き)
- HImouse の MS モードが 7.06 と全項目一致 → 測定台として信頼。DOSBox-X (nanshiki 氏) の NEC 説とも
  fn10h/11h で三重一致。bepn/brpn は「fn3 が AX を温存するか」で流派を自動判別する両対応コードを持つ
  (brpn は判定結果のメッセージまで持つ)。ADV98 は BX bit0 読み = MS 前提 → **既定ペルソナ = MS に決定**

### 実装 (native/dos_mouse33.c、既定 ON)
共有コア (位置・範囲・ボタン履歴・カウンタ) + 薄いペルソナ層。コンベンショナルメモリ消費ゼロ
(実体は C + トランポリン 0xFEEE0)。カーソルは get_framebuffer 時に dispsurf へ合成する表示専用
オーバーレイ (ゲスト VRAM 不変・残像なし)。fn0C/14h イベントハンドラは保存のみ (呼び出しは Tier 2、
登録時に UNIMPL 警告)。切替 = qbDebug.mouse33('nec'|'ms'|0)、需要計測 = qbDebug.memprobe().mouse33。

### 検証
- tools/mouse33_test.js: **4 構成 (MS/NEC × 範囲ペア) を実測正典と全項目突合 = PASS**
- 再サーベイ: bepn が fn0→3→7→8→FF の MS 枝を通過・brpn 2586 回・ADV98 40 万回ポーリング
  (全てマウス対応が有効化)。カーソル描画/追従/残像なしも headless で画素検証
- 回帰: memprobe/mouse_chain_probe (実ドライバ上書き共存)/int27_tsr/vz/exec_psp 全 PASS

## [np2.h 二重定義 (ODR 違反) を根治 — MIDI 有効 + EXE 直接起動のブラウザ全面ハング] — 2026-07-03

### 症状
MIMPI に .mid を渡してブラウザで Run すると、soundfont ロード後 "starting..." で
**タブごと完全にフリーズ** (worker/?local 両モード・qbDebug も効かない = JS に制御が
返らない C 無限ループ)。headless では「EXE 直接 stage (np2kai_dos_stage_exe) + MIDI
有効」の組み合わせでのみ再現 (script/EXEC 経由は正常)。

### 真因 = NP2OSCFG 構造体の定義が 2 つあった (ODR 違反)
`native/np2.h` は NP2kai の np2.h を最小スタブ化した QuuBee 版だが、include path の
先頭は native/ なので **qb_ini.c (np2oscfg の実体を定義) はミニ版レイアウト**、一方
**sdl/cmmidi.c は自ディレクトリの sdl/np2.h (mpu メンバ入りのフル版)** でコンパイル
されていた。cmmidi_create が読む `np2oscfg.mpu.direct` はミニ版実体の**範囲外 =
隣接する無関係なグローバル変数**で、その値は起動経路依存:
- script/EXEC 経路: たまたま 0 → hmidiout=-1 → VERMOUTH(TSF) 経路 = 正常 (これまでの
  MIDI 動作実績は全部この「たまたま」の上に乗っていた)
- EXE 直接 stage: たまたま 70 → `if(np2oscfg.mpu.direct) hmidiout=0` (LIBRETRO/
  EMSCRIPTEN 共用分岐) → **fd 0 を実 MIDI デバイスと誤認** → midiout_device →
  midi_write の gettimeofday busy-wait ループ = run_frame が永遠に返らない

### 根治
`native/np2.h` を**削除**し、全翻訳単位を sdl/np2.h に統一 (レイアウト一意化)。
mpu.direct は BSS ゼロ初期化の正しい実体を指し、常に VERMOUTH 経路が選ばれる。
native 側の他コード (qb_joymng.c の JOYPAD1 等) は元々 sdl 版レイアウト前提であり
コンパイル変更ゼロで通る。

### 調査手法 (V8 プロファイラでの Wasm ハング解析)
`node --prof` はハング中に SIGTERM で殺してもログが残る → `--prof-process` で
ホット関数を特定できる (今回 midiout_device/fd_write が判明)。関数名が出ないときは
リンクフラグに `--profiling-funcs` を一時追加。printf の犯人探しには Module.stderr/
stdout の 1 文字フック + fs.writeSync (Node の console.log はイベントループ停止で
バッファが失われる)。

### 検証
run_mimpi.js 全 5 モード完走 (exe-midi = ブラウザ同等経路で I/F = MPU・ハングなし /
exe・mid = BEEP faithful / noargs = Song file does not exist)。既存回帰 20 本 PASS
(mpu_midi・midi_serial・pmd_session・fmp・touhou 4/4 ほか) = 回帰ゼロ。
**ブラウザ実機確認済 (2026-07-03、ユーザー)**: MIMPI v3.8 + KNGNACHT.mid が I/F = MPU で
MIDI 演奏 + ミキサー画面フル表示。LIO 根治・ディレクトリ open 拒否・MIDI 拡張子
ヒューリスティックと合わせて 4 点セットで解決。

## [MIMPI (MIDI プレイヤー) 調査 — LIO 表示ページバグ根治 + ディレクトリ open 拒否] — 2026-07-03

### 背景
ユーザー報告: MIMPI v3.8 (`mimpiv38.lzh`、1995・斎藤氏の定番 MIDI プレイヤー) が
①引数なし起動でエラー ②MIDI ファイル指定で BEEP 演奏 ③背景 (10Ch ミキサー画面) が
ほぼ真っ黒。ad-hoc ランナー (`run_mimpi.js`、scratchpad) で 3 症状とも headless 再現。

### 真因と根治 (2 件)
1. **背景真っ黒 = NP2kai 本体 `lio/gscreen.c` のバグ** (patch 04 で根治)。
   MIMPI は N88-BASIC の LIO (INT A0h〜) でグラフィック初期化・描画する。`lio_gscreen` は
   disp パラメータ省略 (0xFF) 時にローカル変数 0xFF をそのまま `mode |= disp << 4` に流し、
   bit4=1 で `bios0x18_42` が**表示ページを勝手に 1 へ切替える** (MIMPI は page0 に描くので
   空の page1 = 真っ黒が表示される)。最後の「グラフ表示 ON」呼び出し (`GSCREEN(mode=ff,
   sw=00, disp=ff)`) で発火。`lio->work.disp` (正規化済み保持値) を使うよう修正
   → VU メーター + フェーダーのミキサー画面がフル表示。
2. **引数なし "Out of memory !" = ディレクトリ open の偽成功** (dos_int21.c で根治)。
   引数なし時 MIMPI は空ファイル名を open する。実 DOS はエラーだが、MEMFS の fopen は
   ディレクトリ ("" → /run/) でも成功し handle を返していた → MIMPI が seek end の異常
   サイズで曲バッファ確保 → "Out of memory !"。`dos_open_common` に fs_stat + S_ISDIR
   検査を追加し実 DOS どおり error 5 (access denied) → MIMPI 本来の
   **"Song file does not exist."** 表示に (嘘の成功より正直な失敗の実例)。

### ③BEEP 演奏 → MIDI 拡張子ヒューリスティックで解決 (ユーザー判断)
真因は「MIMPI の音源自動判別 (MPU-PC98→Sound Blaster→FM→BEEP) の時点で MPU-PC98
(0xE0D0) が未 attach」(MIDI は soundfont 遅延ロード方式のため)。`enable_midi_now` を
先に呼ぶ headless 実験では **I/F = MPU と検出され MPU 経由で演奏**を確認済み。
方針は「常時 attach + アクセス検知遅延ロード」と比較の上、**拡張子ヒューリスティック**を
採用 (ユーザー判断 2026-07-03): Run 時に「MIDI でしか鳴らない曲データ形式」
(.mid/.rcp/.r36/.mcp = SMF + レコンポーザ系) が /run に居れば ensureMidiLoaded を先に呼ぶ
(bridge.js)。.sng/.std/.mff 等は他用途と衝突しうるので保留。誤検知 = そのセッションだけ
MPU 常時 attach と同じ副作用を持つため確実な形式に絞った。常時 attach は「拡張子で見えない
MIDI ソフト」に実際に遭遇してから再検討 (EMS 据え置きと同じ需要実在主義)。
既知の限界: ソフト単体起動 → 後から MIDI ファイルを読む型 (曲データ非同梱) は救えない。

### 検証
- `run_mimpi.js` 3 モード (noargs / mid / mid-midi) で before/after 突合。
- 既存回帰 30 本 PASS (touhou 4/4・exec_psp・conwork・stdin 系・batch 21・fmp 3/3・
  lines30・mpu_midi・xms ほか) = 回帰ゼロ。
- デバッグ手段として `np2kai_debug_get_palette` (analog/degpal/anapal/表示・アクセスページ)
  を bridge.c に追加 (恒久デバッグ API)。

## [CON ワークエリアの残りスロット live 化 + AH=02h/06h/09h の AL 戻り値] — 2026-07-03

### 背景
SimK 氏の TEXTTEST 更新版 (第3版)。既対応の 8 本に加え **PC98RET (戻り値検証) /
PC98WORK (ワークエリア 0060:0107-013F 全域テスト) / PC98WDOS (ワーク直書き→DOS 出力)**
の 3 本が新規。今回は np21w の実行結果が実機と突合済みで、**DOS 3 と DOS 6 の両リファレンス**
付き。3 本を headless で全ページ突合した。

### 結果
- **PC98WDOS: 全 9 テスト最初から一致** (0710/071C の load→store 双方向同期が全出力経路で有効)。
- **PC98RET: AH=02h/06h/09h が AL を返していなかった** → 実 DOS 契約 (02h: AL=出力文字・
  TAB は展開スペースの 20h / 06h: AL=DL / 09h: AL=24h) を実装。他ページ (AH=40h CF/AX・
  分割 ESC・INT DCh) は元から全一致。
- **PC98WORK: 世代差の発見と 4 ギャップの根治** (DOS 3.x は byte スロット 011D/0114 が真実で
  ESC[u は 0726/0727/072B を毎回 live 読み。DOS 6.x は word スロット 013C/013E + one-shot 化。
  我々は live 同期=ワークエリアが真実という設計と同型の **DOS 3.x 意味論で統一**):
  1. 起動時既定値 (0714=E1・0119=20・071B=1・072B=E1・013C/013E=00E1) を実機 dump と一致させた
  2. 消去系 (ESC[J/K・cls) とスクロール新規行を「クリア文字 0719h + クリア属性 0714h」で
     埋める vram_put_clear に統一 (現在属性でなく。SGR 色のままスクロールしても新規行は白 = 実機)
  3. 現在属性 071Dh を出力前に読み戻し (直書きが次の出力から効く)
  4. ESC[s/u の保存先をワークエリア 0726h/0727h/072Bh に (内部変数を廃止、ESC[u は live 読み)
- **スクロール範囲 011Eh/0112h の窓スクロールは意図的に見送り** (ユーザー判断、TODO.md に詳細)。
  既定値=全画面で通常は差が出ないが、直書きソフトは corpus 未遭遇・回帰面積が大きいため。

### 検証
- PC98RET 全 AL 一致 / PC98WORK PAGE1-5・7 が DOS3 リファレンスと一致 (PAGE3 は位置+属性の
  live 復元、PAGE4 は 011D 反映、PAGE5 は赤反転クリア埋めまで完全一致)。PAGE6 (スクロール窓)
  のみ既知の見送り。
- 新規回帰 `tools/conwork_test.js` (13 項目)。既存全スイート 53 本 PASS・bio100 triage も
  基準どおり (ALIVE=21/CRASH=0) = 回帰ゼロ。

## [EXEC の穴 3 点を根治 — AH=62h/51h/50h (PSP) + 4B01h load-only + COMSPEC /C 合成スタブ] — 2026-07-02

### 背景
SimK 氏 (Neko Project 21/W 開発者) 提供の EXECTEST.COM (DOS 子プロセステスト第3弾、
np21w 実行結果スクリーンショット 8 枚付き)。X 上のスクショで「テスト1 (EXEC 継承 env) の
command tail / env strings が漢字化けする」様子が示された。headless ランナー
(`tools/exectest_run.js`) で完全再現。

### 真因 (文字化け)
**INT 21h AH=62h (Get Current PSP) が未実装** で BX=0 のまま返る → 子が `mov es, bx` で
ES=0 (IVT) を自分の PSP と誤読 → command tail として 0000:0080h (INT 20h〜27h の割り込み
ベクタ列) を表示 → 高ビット付きバイト対が SJIS 解釈されて漢字化け。env セグメントも
0:2Ch のベクタ値をセグメントに機械語をダンプしていた。親側の「Parent PSP: 0000」も同根。

### 修正 (native/dos_int21.c + dos_loader.c)
1. **AH=62h / 51h (Get PSP) + AH=50h (Set PSP)** — 既存の `g_cur_psp` を BX で往復する
   だけ (`qb_dos_set_cur_psp` 新設)。これだけで化けは根治。
2. **AX=4B01h (load but do not execute、debugger 契約)** — `qb_dos_exec_load` に
   load-only モードを追加 (`out_init` 引数)。子 PSP+イメージ+env を通常どおり構築するが
   CPU は切り替えず、パラメータブロック +0Eh..+15h に初期 SP/SS/IP/CS を書き戻す。
   current PSP は実 DOS 同様子へ切替 (呼び出し元が AH=50h で戻す)。COM は「AX 初期値
   word」を通常の 0000 リターン word の上に積むので **SP=FFFC (np21w と一致)**。
   親復帰フレームは積まない (この経路の子は 4Ch を通らない)。
3. **COMSPEC /C (合成 COMMAND.COM スタブ)** — 実ファイル A:\COMMAND.COM を置かない方針は
   維持したまま、EXEC 先 basename=COMMAND.COM かつ tail=`/C <cmd>` の時だけ約 40byte の
   COM スタブ (自己縮小 AH=4Ah → AX=4B00h で `<cmd>` EXEC → AH=4Ch code=0) を合成して
   通常の exec_load に流す (`build_comspec_stub`)。実 DOS と同じく中間プロセスが立つので
   PSP 連鎖も「/C は子の終了コードを破棄して 0」(AH=4Dh=0000) も忠実。`<cmd>` の拡張子
   無しは .COM → .EXE 補完。TurboC 系 `system()` がこの経路なので実ソフト互換にも効く。
   `/C` 無し・.bat・内部コマンドは従来どおり正直に失敗 (AX=2)。
   付随: `dos_path_to_host` を `dos_rel_to_host` (C 文字列起点) と分割、`cstr_dos_rel` 新設。

### 検証
- EXECTEST 全 7 テストが np21w 実行結果と同型に (文字化け解消・PSP 連鎖・カスタム env 伝播・
  4B01h の SS:SP=FFFC / CS:IP=PSP:0100・overlay バイト列完全一致・4B04h=AX=1・COMSPEC /C
  終了コード 0)。残る差異は DOS version (05.00 vs 6.20) と PSP 実値のみ (環境差で正当)。
- 新規回帰 `tools/exec_psp_test.js` (12 項目: 62h/51h/50h・4B01h 書き戻し・PSP 切替/復元・
  COMSPEC /C で孫が実走 (MARK.TXT)・終了コード破棄)。EXECTEST 突合は `tools/exectest_run.js`。
- 既存回帰 20 本 (exec_env / exe_maxalloc / batch 21 / batscript 55 / touhou 4/4 / stdin 系 /
  intdc 系 / xms / int27 ほか) 全 PASS。

## [QuickBASIC 製アプリの ERR=5 を根治 — GDC ハードウェアカーソルを tty に追従 + AH=38h 国別情報] — 2026-07-02

### 背景
QuickBASIC 製アプリが起動直後〜タイトル画面で「引数が許される範囲ではありません (ERR=5)
module=XXX at address ...」で一律停止する報告が複数 (MAZE_999 スクショ + プロトタイプ
maze-776.lzh で headless 再現)。ERR=5 = QB ランタイムの Illegal function call。

### 調査 (実バイナリの逆アセンブルで真因まで)
- 失敗文は `LOCATE 1,25` (全引数コンパイル時定数) — 実機で通る定数が失敗 ⇒ ランタイムの
  範囲チェック相手 (コンソール行数上限) が環境から誤って設定されている。
- QB ランタイム (maze-776 に静的リンク) を追跡: 行数上限 [DGROUP:0xAE4E] はコンソール
  初期化が決める。判定ロジック = **「ESC[21;1H (INT 29h) でカーソルを 21 行目へ置き、
  GDC (master) の CSRR でハードウェアカーソルを読み戻して 21 行目に届いたか」** という
  実機プローブ (届けば 25 行・クランプされれば 20 行と判定し、AH=0Ah で CRT モードも変更)。
- 我々の HLE tty は論理カーソル (g_cur_row/col) と DOS CON ワークエリア (0:0710h/071Ch)
  だけ動かし **GDC ハードウェアカーソル (CSRW) を一切更新していなかった** ため、読み戻しが
  常に古い位置 → QB が全機で 20 行と誤認 → `LOCATE x,25` が一律 ERR=5。QB 製アプリ全般が
  同じ初期化を通る systemic な穴だった。

### 修正 (native/dos_int21.c)
- `tty_store_cursor()` (全コンソール出力・カーソル移動が通る単一チョークポイント) で
  **GDC master の CSRW パラメータ (EAD = row*80+col) を論理カーソルに追従** させる
  (bios18.c AH=13h と同じ書き方: 値が変わるときだけ + GDCSCRN_EXT 通知)。実 PC-98 DOS の
  CON がカーソル移動のたび GDC に CSRW を発行するのと同じ観測面になる。
- 副次効果: フルスクリーンエディタの点滅ハードウェアカーソル位置もこれで決まるため、
  既知課題「JED の点滅カーソルが左上に居座る」も同根で解消。**ブラウザ実機確認済み
  (2026-07-02、ユーザー: QB アプリ起動 + JED カーソル追従の両方を確認)**。
- **INT 21h AH=38h (Get Country Info) も実装** (調査過程で発見した既知ギャップ。QB が起動時に
  呼び CF=1 だった)。日本 (country 81) の実 DOS 値: 日付書式 YMD・通貨 "\"・区切り ,/./-/:・
  24 時間制・case-map far ptr は新設の far RET スタブ (QB_TRAMP_FARRET=F000:EED0) を指す。
  ※これ自体は ERR=5 の真因ではなかった (実装後も再発で切り分け済み) が、正しい前進なので採用。

### 検証
- maze-776: ERR=5 消滅・タイトル完全描画。**旧来失敗していた LOCATE x,25 の行 (row24) に
  クレジット文字列が表示される** = 25 行判定への回復を実画面で確認。QB のモード適用も
  AH=0Ah AL=05 (20行) → AL=04 (25行) に変化。
- 新規回帰 `tools/gdc_cursor_test.js` (ESC[13;6H → CSRR 読み戻し EAD=0x3C5、QB プローブの
  縮小再現) / `tools/country_info_test.js` (BX=81・YMD・通貨・24h・case-map far CALL 完走)。
- 既存回帰 19 本 + touhou 4/4 + bio100 triage --fresh ベースライン一致。

## [AH=3Fh cooked stdin を実 DOS の行持ち越しへ是正 — CX=1 即返し退行の根治 + SJIS BS パリティ走査] — 2026-07-02

### 背景
takapyu 氏より実機指摘: 「int 21h ah=3fh bx=0 で文字入力がない場合でも戻ってきてしまっている。
通常は Enter が押されないと戻らない。RAW モードでは CX の文字数分入力されると戻る」。
b201609 (2026-06-30 の 3 点修正) の ③ `want<2 → AX=0 即返し` がこの退行の正体 — CX=1 の
getchar 型読みが入力ゼロで即座に戻っていた。併せて同コミット ② の SJIS BS 判定にも
コードレビューで誤爆バグを検出していた (同日発見・本コミットで同時根治)。

### 実 DOS の cooked read 契約 (今回の是正点)
- **CX の大小はブロックに関係しない**: CX=1 でも Enter が押されるまで戻らない。
- **行持ち越し**: 行 + CR LF のうち CX バイトだけ返し、残りは次回 read が**待たずに**受け取る
  (getchar のような CX=1 連続読みは「確定した行を 1 バイトずつ配る」形になる)。
- raw モードは CX 文字たまり次第返る仕様だが、raw へ切り替える IOCTL AL=01h ごと未対応 = cooked 固定
  (従来どおり。docs/dos_hle_gaps.md に明記)。

### 修正 (native/dos_int21.c)
- `int21_3f_read_stdin` を再設計: 行を**ホスト側バッファ** `g_con_line[258]` (255 文字 + CR LF) に
  組み立て (旧実装はゲストの dst へ直接 poke していたため CX が行長を制約 = want<2 問題の根)、
  Enter で確定後 `g_con_pend_pos/len` の持ち越しから `con3f_deliver` が min(CX, 残り) を配布。
  持ち越しが残っていれば次回 read は待たずに配布のみ。CX=0 は AX=0 即返し (実 DOS 同様)。
- **BS の SJIS 判定を行頭からのパリティ走査へ** (`line_last_char_len`): 旧 ② の「`dst[len-2]` が
  リード範囲なら del=2」は SJIS **トレイル (0x40-0xFC) がリード範囲 0x81-0x9F/0xE0-0xFC と重なる**ため
  誤爆する (「画」89 E6 + 'a' の BS が 'a'+トレイルの 2 バイト消しになり孤立リード残留)。走査で
  最終文字の開始位置を確定し 1 文字 (1 or 2 バイト) だけ消す。
- **AH=0Ah の BS も同ヘルパに統一** (従来 del=1 固定 = 漢字 BS で孤立リードが残る逆問題)。
  0Ah に拡張キー NUL skip も追加 (b201609 の「0Ah は別処理」は事実誤認で、NUL を行に書いていた)。
- `qb_dos_tty_reset` の入力系クリアを新状態 (`g_con_*`) へ更新 (前 image の途中行/読み残しを持ち越さない)。

### 追補 (同日): raw (binary) モードも実装 — takapyu 氏提供テストバイナリで両モード検証
氏より検証素材 `games/stdin.zip` (NORMAL.COM / RAWMODE.COM + ソース) を受領。RAWMODE.COM は
IOCTL AX=4400h→DL|=20h→AX=4401h で CON を raw 化して 1 バイト読みループする。従来の AL=01h は
「no-op で成功」を返す偽装 ([[feedback_hle_honest_failure]] の懸念パターン) で、raw が効かないまま
cooked (Enter 待ち) で動いていた。実装:
- `g_con_raw` フラグ: AX=4401h (h=0-2、bit5) で切替、AX=4400h が `0x80D3|0x20` で反映、
  実 DOS 同様 DH≠0 はエラー (AX=1)。image 起動ごとに cooked へリセット。
- raw の read: **エコー無し・行編集無し・CR LF 変換無しで CX バイトそろい次第返る**
  (氏の記述どおり。CX=1 なら 1 キーごとに即返し)。cooked の行バッファ/持ち越しとは独立。
- 検証: **実バイナリ NORMAL.COM = 'a'+Enter → 61/0D/0A、'q' で終了 (cooked の行持ち越しが
  実機一致)** / **実バイナリ RAWMODE.COM = 'a' キーのみで即 61 (エコー無し)、'q' で終了**。

### 検証
- 新規 `tools/stdin_cx1_test.js` 12/12: ①CX=1 は Enter まで戻らない (sentinel + 非終了をアサート =
  「戻らないこと」自体をテスト) ②行 "AB"+CR LF を 1 バイトずつ AX=1 で配布 ③3Fh の BS が
  「画」+'a' で 'a' だけ消す ④0Ah の BS×2 が 'a'→「画」(2 バイト) の順に消す ⑤raw: 4401h bit5 が
  4400h に反映 (0x80F3)・Enter 無しで 1 キーごとに即受領 (RAWMODE.COM と同シーケンスの合成 COM)。
- 既存回帰 17 本 PASS: stdin_read / stdin_partial_line / dev_info / worktest_cursor / intdc_screen /
  intdc_cursor / esc_seq / graph_mode / sgr / csi_priv / batch(21) / batscript(55) / exe_maxalloc /
  ime_inject / vz / vz_cursor / jed_cursor。touhou 4/4。bio100 triage --fresh ベースライン一致
  (ALIVE21/RENDER4/BOOT3/WAIT2/EXIT0/CRASH0/BUSY1)。

## [PMD memo 文字化け2件を修正 — 区9 2バイト半角文字 / ANSI エスケープ直書き] — 2026-07-02

### 背景
ユーザー報告: `games/music/pmddata.lzh` の `.M` をプレビュー演奏すると曲名が文字化けするものがある
(スクショ提供)。`DE_TOW.M` は曲名の一部が `◆` の羅列に、`ANDRO_02.M` はエスケープシーケンスの文字列
がそのまま曲名に混入していた。

### 真因1: JIS 区9 (SJIS 0x85xx) は PC-98 フォント ROM の「2バイト半角文字」域
`DE_TOW.M` の `#Title` に直書きされた `"[ Dungeon Explorer ]"` が、区3 全角英数字と対になる**半角版**
(8x16・1セル幅の英数字/記号を 2 バイト SJIS コードでアクセスする表) で符号化されていた。ブラウザの
`TextDecoder('shift_jis')` も CP932 もこの領域を知らず `U+FFFD` に潰していた。`web/assets/font.bmp` の
区9 (94 点全定義) を実データ照合し、ANK 8x16 とは別書体ながら同一文字であることを確認 (D/u/a/z/0/*/\/[/]
等を目視比較)。trail バイト→ASCII の変換式 (区3 全角英数字と同型の JIS ten オフセット則) を実装。

### 真因2: ANSI (ANSI.SYS) の CSI エスケープシーケンス直書き
`ANDRO_02.M` の `#Title` に `ESC[4;34m反生命戦機...ESC[m` という生の ANSI カラー/装飾コードが直書き
されていた (実機で ANSI.SYS 常駐時の色付き表示を意図したものと見られる)。QuuBee の PMD メモ表示は
プレーンテキストなので CSI シーケンスをそのまま可視文字として出してしまっていた。

### 修正
- `web/player/bridge.js` の `decodeSjisText` に `decorAsciiFromTrail` を追加 (区9 の2バイト半角英数字
  を半角 ASCII へ復元。既存の NEC 罫線 [区11・0x86xx] 変換と同じ構造)。未定義の trail 値は復元せず
  従来通り `U+FFFD` のまま (誤った当て推量をしない、[[feedback_hle_honest_failure]])。
- `web/player/pmdmeta.js` に `stripAnsi` を追加し、`getMemo` の全スロット (曲名/作曲/編曲/コメント)
  の復号結果に適用。

### 検証
- 実ファイル (`games/music/pmddata.lzh` の `DE_TOW.M`/`ANDRO_02.M`) で修正前後を突合し、いずれも
  クリーンな表示に (`街の曲 [ Dungeon Explorer ]` / `反生命戦機アンドロギュヌス ／ IN THE WAKE OF
  ANDROGYNUS`)。ブラウザ実機で確認済み。
- `tools/pmd_meta_test.js` に回帰を追加: 合成 .M での ANSI 除去、`decodeSjisText` 単体の区9/NEC罫線
  ユニットテスト、`pmddata.lzh` があればローカルで実ファイル再現検証 (無ければ SKIP)。東方コーパス
  45/45 は不変。
- 作曲/編曲/コメント欄にも同じ復号経路が通ることを合成データで確認 (両修正とも全スロットに一律適用)。

## [PMD memo パーサを正典 (KAJA PMD ドライバ get_memo) の版判定へ全面置換] — 2026-06-30

### 背景
2026-06-30 の titleOffset 動的検出 (7d5a491) を入れても「.M のタイトル等がプレビューでずれる」
報告が継続。ユーザーの指摘「バージョン判定が甘いのかも」を端緒に正典ソースまで辿った。

### 旧実装の真因
東方コーパス 45 本を全数ダンプして判明: ① `pmdmeta.js` は `.M` 先頭ワードを「ヘッダサイズ」と
して版判定したが実値は `data[0]|data[1]<<8`=**0x1A00** (バイト順取り違えで分岐死亡)、かつ 0x1A は
**ドライバ形式 (PMD86) を表すだけで MC バージョンと独立**。② 代わりの `ent[0]==0xFF→titleOffset=3`
固定が**先頭予約スロットが空の 2 スロット形式 (PPS 未使用) を 3 と誤判定**し曲名が 1 ズレていた。

### 正典の特定 (KAJA PMD 公開ソース)
- `games/music/PMD48O.LZH` 同梱 `pmddata.doc` AH=1Dh: メモ番号 **-2 #PPZFile / -1 #PPSFile /
  0 #PCMFile・#PPCFile / 1 #Title / 2 #Composer / 3 #Arranger / 4.. #Memo**。
- KAJA 公開ソース (`d2lmirrors/pmd`) を取得し **PMP.ASM `memo_put`** を確認 → PMP 自身は解析せず
  ドライバの `pmd get_memo` (INT 60h AH=1Dh) を「番号 1=Title…」と固定で呼ぶだけ。
- 実体 **`PMD.ASM` `get_memo`** が正典アルゴリズム = 内容を見ず **MC バージョンから titleOffset を
  決定論的に算出**: `word[0]==0x001A` (PMD86)・`P=word[0x18]`・version=`word[P-2]` (上位 0FEh・下位 ver)・
  table=`word[P-4]`。メモ番号 al=N; ver>=42h で +1; ver>=48h で +1; 無条件 +1; テーブルを al 進めた
  word が文字列オフセット。**.M は先頭に 0/1 バイトのプレフィックスがあり (東方は 0x00 が 1 個=base 1)**。

### 修正 (`web/player/pmdmeta.js`、全面書き換え)
- 構造ヒューリスティック (末尾走査+スロット内容判定) を捨て、**上記 get_memo をそのまま移植**。
  base ∈ {0,1} 検出 → MC バージョン読取り → titleOffset を版で決定。**内容を一切見ないので
  ASCII 曲名 ("OP.M" 等) もファイル名形の曲名も原理的に誤判定しない**。PMD86 形式でない (先頭
  word != 0x001A)・バージョン検証 NG は null (driver 同様。誤メタを出すより安全)。

### 検証
- `tools/pmd_meta_test.js` を正典フォーマット生成 (part 表+バージョンマーカ+前方テーブル) に刷新。
  合成 10 件 = ver 0x40/0x42/0x48 のスロット数分岐・base 0/1・ASCII 曲名・予約に実 PCM 名・
  バージョン検証 (0FEh マーカ無し/MC<=4.1 → null)・非 PMD86 → null。
- 東方コーパス 45/45 (全曲 作曲=「ＺＵＮ（太田）」を **composer に「太田」を含む correctness 検査**)。
  独自移植 (canon.js) でドライバ get_memo が corpus 45/45 と一致することも事前確認済。
- JS のみ・Wasm 不変 (memo 解析は UI 表示用、再生エンジンに影響なし)。残: PMDPPZ 等 非 PMD86 形式は
  実サンプル無く未対応 (null=メタ非表示。誤表示はしない)。

## [DOS CON カーソル座標ワークエリア (0:0710h/071Ch) を同期] — 2026-06-30

### 背景
X で `WORKTEST.COM` の不具合報告 (不適切な描画=QuuBee / 適切な描画=Neko Project 21/W を
並べたスクショ + 判定用テストプログラムのソース)。プログラムが ESC/INT を使わず PC-98 DOS の
カーソル座標ワークエリア `0060:0110` (linear 0x710 = カーソル行 Y) / `0060:011C` (0x71C =
カーソル列 X、いずれも 0 起点) へ座標を**直接書き込んでから** `AH=02h` で `A` を出力すると、
実 DOS (NP21W) は出力直前にこの番地を読むので `A` が 10 行 30 列へ飛ぶ。QuuBee では `A` が
基準位置 (`基準位置:` の直後) に残っていた。

### 真因
HLE tty はカーソルを C 側変数 `g_cur_row` / `g_cur_col` で保持し、DOS CON ワークエリアには
`0x711`(sysline)・`0x712`(行数−1)・`0x713`(20/25 行)・`0x71D`(属性) を同期していたが、
**`0x710`(行) / `0x71C`(列) のカーソル座標は同期対象に入っていなかった**。既存の master.lib
0x712 / VZ 0x713 / 属性 0x71D と同じワークエリア直読み・直書き慣用の**カーソル座標版**が
未配線だった。

### 修正 (`native/dos_int21.c`)
- カーソル座標ワークエリアと `g_cur_row/g_cur_col` を**双方向同期**するヘルパを追加:
  - `tty_load_cursor()` — 出力直前に `mem[0x710]/[0x71C]` を取り込む (ゲストの直書きを反映)
  - `tty_store_cursor()` — 出力後に自前の前進を `mem[0x710]/[0x71C]` へ書き戻す
- **全 DOS コンソール出力は `tty_putc` に集約**されているので、内側を `tty_putc_raw` にリネームし
  `tty_putc` を「load → raw → store」ラッパに。これで AH=02/06/09/40・INT 29h・INT DCh CL=10h
  AH=00/01・cooked エコーの**全経路が一括で WORKTEST 互換**になる (取りこぼし不能)。
- INT DCh CL=10h の **カーソル直接移動系 (AH=03-09)** は `tty_putc` を経由せず `g_cur_row/col` を
  直接動かすため、CL=10h ブロックの前後でも load/store して同期。
- `qb_dos_tty_reset` でカーソル座標ワーク `0x710/0x71C` を (0,0) に初期化。
- **無害性**: ワークエリアを触らないソフトでは load→store が恒等往復になり挙動不変。

### 検証
- 新規 `tools/worktest_cursor_test.js` (corpus 非依存の合成 COM、WORKTEST.COM を模す):
  直書き後 `A` が row9 col29、`基準位置` 相当は row4、`A` は BASE: 直後に残らない、
  ワークエリア readback 0x710=9 / 0x71C=30 (出力後の列前進) — 5/5 PASS。
- tty/INT DCh 系の既存回帰 (intdc_screen / intdc_cursor / esc_seq / graph_mode / sgr / csi_priv) 全 PASS。
- stdin/echo (stdin_read / stdin_partial_line / dev_info) 全 PASS。
- touhou 4/4 PASS。bio100 triage **--fresh 全件再計算で ALIVE21/RENDER4/BOOT3/WAIT2/EXIT0/CRASH0**
  (描画到達 25・動作確認 27) = ベースライン完全一致・回帰ゼロ。
- Wasm 再ビルド済 (`dos_int21.c` のみ再コンパイル)。ブラウザ実機 T3 確認待ち。

## [PMD memo titleOffset を MC バージョン別に動的検出] — 2026-06-30

### 背景
ユーザー報告「.M ファイルのタイトルが取得できないと全部ずれちゃう」。
`pmdmeta.js` が `ent[3]` を固定でタイトルスロットとして読んでいたため、
MC v4.2a-v4.7x (2 予約スロット) でコンパイルされた .M ファイルでタイトルが 1 ずれていた。

### 真因 (MC バージョンによる予約スロット数の違い)
PMD memo ブロックのスロット割り当ては MC バージョンで変化する (PMDDATA.DOC AH=1Dh AL 値):

| MC バージョン | 予約スロット数 | スロット構成 | タイトル位置 |
|---|---|---|---|
| < v4.2a (1993 以前) | 1 | `[0]`=PCMFile | `ent[1]` |
| v4.2a-v4.7x | 2 | `[0]`=PPSFile `[1]`=PCMFile | `ent[2]` |
| v4.8a+ (1994-) | 3 | `[0]`=PPZFile `[1]`=PPSFile `[2]`=PCMFile | `ent[3]` |

旧コードは 3 予約スロット形式を前提に `ent[3]` 固定参照 → 旧バージョン MC の曲で 1〜2 スロットずれてタイトルではなく作曲者や PCMFile 名を返していた。

### 修正 (web/player/pmdmeta.js)
`titleOffset` を以下の 2 段で動的検出:
1. **`data[ent[0]] === 0xFF`**: PPZFile 空スロットマーカー (MC v4.8a+) → `titleOffset=3`
2. **ヘッダサイズ** (`.M` 先頭 2 バイト LE = PMD パートオフセット表サイズ):
   - `>= 0x2A` (42) → PMDPPZ 形式 → `titleOffset=3`
   - `>= 0x1A` (26) → PMD86 形式 + MC v4.2a-v4.7x → `titleOffset=2`
   - それ未満 → 旧 PMD → `titleOffset=1`

`ent.length <= titleOffset` で最小エントリチェックも更新 (旧: `ent.length < 5` 固定)。
`cand.length < 4` → `< 2` に緩和 (1 スロット形式対応)。

### 修正範囲
サイドバー下部 (ファイル選択時の `♪ タイトル` 表示) と Play ダイアログ (タイトル/作曲/編曲/コメント) の
両方に効く。`parseMemo` の呼び出しは `openMusic` の 1 箇所のみで、両表示で `meta` を共有しているため。

### 検証
- `tools/pmd_meta_test.js` に 1/2/3 スロット形式の合成 .M バイナリテストを追加 (3/3 PASS)。
- 東方旧作コーパス 45/45 回帰なし (全て MC v4.8a+ = 3 スロット形式で `ent[0]=0xFF` 検出)。
- JS のみの変更・Wasm 不変。デプロイ済。

---

## [AH=3Fh cooked 行入力の 3 点修正 — 拡張キー NUL / SJIS BS / want<2] — 2026-06-30

### 背景
コードレビュー (Sonnet) で `int21_3f_read_stdin` に 3 点の正確性バグを発見・修正した。

### 修正内容 (native/dos_int21.c)

1. **拡張キー (矢印/Fn) が NUL バイトとしてバッファに書き込まれる**
   - 真因: `kb_get_word()` が拡張キーを `0xXX00` で返すと `ch = (uint8_t)(w & 0xFF) = 0x00` になるが、
     `0x0D`/`0x08` どちらにも一致しないため容量ガードを通過して `poke8(dst+len, 0x00)` が発火していた。
     AH=0Ah は `dos_next_input_byte()` 経由で `softkey_fill(scan)` を呼ぶが、この経路には同処理がなかった。
   - 修正: `ch == 0x00` なら `continue`（矢印/Fn キーを cooked モードで無視）。

2. **SJIS 2 バイト文字入力後の BS がリードバイトをバッファに残す**
   - 真因: `kb_get_word()` は SJIS のリード/トレイルを 1 バイトずつ 2 回に分けて返し、各回 `poke8+len++`。
     BS は `len--` を 1 回だけ行いトレイルのみ論理的に除去するため、リードバイト (例: 0x83) が
     `dst[len-1]` に孤立したまま残り、Enter 確定時に不正な SJIS 文字列として返っていた。
   - 修正: BS 処理時に `peek8(dst+len-2)` が SJIS リードバイト範囲 (0x81-0x9F / 0xE0-0xFC) なら
     `del=2` にして 2 バイト同時削除し、BS エコーも 2 回分 (`0x08 0x20 0x08` × del) 出力する。

3. **want==1 のとき文字が全て捨てられ Enter で CR のみ返る**
   - 真因: 容量ガード `(int)len + 2 < (int)want` は `want=1, len=0` で `2 < 1 = false` となり、
     いかなる文字も poke8 できず。Enter 時は CR のみ書かれ (LF なし) AX=1。typed 文字は
     エコーもされず消えていた (want<2 の時点で行入力として CR+LF 両方が収まらない)。
   - 修正: `if (want == 0)` を `if (want < 2)` に拡張して早期リターン (AX=0, CF=0)。

### 付随修正
- IOCTL `case 0x00` の外側コメントが旧来のハンドル別ビット割り当て (h=0→bit0, h=1→bit1, h=2→bit7) を
  記述したままだったのを、現実装 (h=0/1/2 全て 0x80D3) に合わせて更新。

### 検証
- `tools/stdin_read_test.js` / `tools/dev_info_test.js` が全て PASS (回帰なし)。
- touhou 4/4 + bio100 (ALIVE21/CRASH0) 回帰ゼロ。

---

## [AH=3Fh handle 0 (STDIN) の cooked 行入力を実装 — getchar/scanf/gets が全滅していた stdin バグを根治 (SimK PC98IN)] — 2026-06-30

### 背景
SimK 氏が X で「QuuBee の stdin がおかしいかも」と指摘し、検証用に TEXTTEST(2) に **PC98IN.COM (コンソール入力テスト)** を
追加 (AH=01/06/07/08/0A/0B/0C/3F を網羅、np21w 正解スクショ 9 枚付き)。全数突合した。

### 真因 (AH=3Fh が STDIN を読めない非対称)
AH=01/07/08/0A/0B/0C は既存実装で正常 (PC98IN1 = AH=01 ページが np21w とコード一致: qwertyui→AL=71/77/65/72/74/79/75/69)。
**唯一壊れていたのが AH=3Fh (Read Handle)**。`int21_3f_read` は handle を `fh_get(h)` で引くが、**標準ハンドル 0-2 は g_fh に
登録されておらず** (ユーザハンドルは 5+)、`fh_get(0)=NULL` で **STDIN 読みが AX=6 (invalid handle) エラー**になっていた。
AH=40h (write) は h=1/2 を tty へ特別分岐するのに、**read 側に STDIN の分岐が無い非対称**。これにより **TurboC の
getchar/scanf/gets/fgets(stdin) (= cooked モードで AH=3Fh handle 0 を使う) が全滅**していた。np21w (PC98IN8) は実機通り
"Hello"+Enter → **行 + CR LF を返す** (48 65 6C 6C 6F 0D 0A、count=7)。

### 修正 (native/dos_int21.c)
- AH=3Fh で **handle 0 を STDIN cooked 行入力に分岐** (`int21_3f_read_stdin`)。Enter まで待ち、行 + CR LF を返す。
  行編集 (BS)・エコーあり (AH=0Ah と同じ cooked 挙動)。再ポーリング跨ぎ状態を `g_3f_*` に保持し `qb_dos_tty_reset` で初期化。
  raw(binary) モードは未対応 = cooked 固定 (実需は cooked 行入力)。
- **効果**: AH=3Fh STDIN 読みが np21w 通り「行 + CR LF」を返す。getchar/scanf/gets 型の TurboC プログラム全般が直る。

### 検証
- **新規回帰 `tools/stdin_read_test.js`**: 合成 COM で AH=3Fh BX=0 → "Hi"+Enter が **count=4・48 69 0d 0a ("Hi"<CR><LF>)** を
  返すことを確認 (np21w PC98IN8 の "Hello"→48..6F 0D 0A と同書式)。
- PC98IN を headless 駆動し **AH=01 ページが np21w PC98IN1 とコード/エコー一致**を確認 (基本入力経路は正常)。
- 全テスト (stdin_read/dev_info/graph_mode/sgr/esc_seq/intdc_*/csi_priv)・touhou 4/4・bio100 triage (ALIVE21/CRASH0) 回帰ゼロ。
- 残: 拡張キー (ファンクション/矢印の 00+scancode) は np21w 参照が通常キーのみで未比較。[[reference_dos_con_device_info_buffering]]

## [CON の IOCTL device info を 0x80D3 に修正 — YY のオープニングが入力前に表示されない不具合を根治] — 2026-06-30

### 背景 (前日の誤結論の訂正)
bio_100「ある勇者の憂鬱」(YY、MARKA 1991、TurboC 製テキスト ADV) は triage で WAIT/colors=1。前日 (2026-06-29)
「YY は起動時に getch を先読みする作りで、出力は入力後にしか出ない = 実機同様 faithful・直す対象なし」と結論したが、
**これは誤りだった**。ユーザーが公式レビュー (bio100.jp/game_review/game12.html — YY は「状況を読んで Yes/No や方角を選ぶ」
read-then-choose な ADV と明記) を根拠に「入力前に何か出るのが自然」と再指摘。詰め直すと真因が判明した。

### 真因 (stdout の full-buffer 化)
**決定的証拠**: 入力前 (最初の getch でブロック中) にメモリを走査すると、プロンプト文字列 "Y)es or N)o" が **2 箇所**に存在
(EXE 原本には 1 回のみ)。余分な 1 つは **TurboC の stdio バッファのコピー** = YY はオープニング+プロンプトを getch の
**前に** printf 済みで、バッファに溜まっているだけだった (バッファ内に改行があるのに 1 行も画面に出ていない = full-buffer)。
真因 = **INT 21h AH=44h AL=00 (IOCTL Get Device Info) が CON に不完全な値 0x82 を返していた**こと。実機 DOS は CON に
**0x80D3** を返す。欠けていた **bit6 (0x40)** が無いと TurboC ランタイムが stdout を「リダイレクト先のファイル」と判定して
full-buffer 化し、`conio` の `getch()` (=AH=07h、stdio を flush しない) で待つ YY のオープニングがバッファ滞留したまま
最初の入力まで画面に出なかった (BUFSIZ 到達か exit まで AH=40h が発行されない)。

### 修正 (native/dos_int21.c)
- AH=44h AL=00 の CON ハンドル (0/1/2) を **0x80D3** (実機 CON 値: char/console-in/console-out/special(INT29h)/非EOF) に。
  ビット二分法で**決め手は bit6 (0x40)** と特定 (AX ミラーは不要・TurboC は DX を読む)。AUX/PRN (3/4) は従来の 0x80 を維持。
- **効果**: YY が**入力前にオープニング全文+「[ Y)es or N)o ? ]」を表示**し入力待ちになる (実機/公式レビュー通り)。
  TurboC 系の printf→getch 型プログラム全般に効く systemic な修正。

### 検証
- **入力ゼロで YY のオープニングが framebuffer に描画**されることをスクショ確認 (triage の YY も colors 1→2 に変化)。
- 入力前のメモリ走査で stdout バッファのコピー出現 = 真因の直接証明。
- 新規回帰 `tools/dev_info_test.js` (CON 0/1/2 が 0x80D3・bit6 込みを合成 COM で検証)。
- 全テスト (graph_mode/sgr/esc_seq/intdc_*/csi_priv)・touhou 4/4・bio100 triage (ALIVE21/RENDER4/CRASH0) 回帰ゼロ
  (samegame 等 5 ハンドルを照会する系も不変)。
- **教訓**: 「AH=40h が getch 前に無い」≠「printf していない」(full-buffer なら溜まるだけ)。前日の早合点はこの取り違え。
  ユーザーの粘り (公式レビュー提示) と「原本 vs メモリのコピー数」での切り分けが決め手。[[reference_dos_con_device_info_buffering]]

## [グラフ文字モード (ESC)0/)3・INT DCh AH=0Eh) を実装 + SGR 2 縦線属性を根治 (TEXTTEST 突合)] — 2026-06-29

### 背景
SimK 氏 TEXTTEST の np21w 正解スクショ (実機照合済) と QuuBee の現表示を全 6 本・全ページで上下に並べて
突合 (1bpp/4bpp BMP デコーダ + 各ページのブロック点自動検出捕捉 + 比較 PNG 生成)。**先日の DSR (ESC[6n)・
ESC=・INT DCh AH=0Ch/0Dh の修正がグリフ/バイト単位で np21w と一致**することを確認した上で、残る本質的な差を
3 点に絞り、うち 2 系統 (グラフ文字モード・SGR 2 縦線属性) を根治した。

### グラフ文字モード (ESC)0 / ESC)3 と INT DCh CL=10h AH=0Eh DX=0/3) — native/dos_int21.c
- **正体**: 「漢字 2 バイト結合の ON/OFF」。グラフモード (ESC)3 / DX=3) は SJIS 第1バイトを全角結合せず
  各バイトを ANK 1 文字として描く (実機/np21w: SJIS "テ"=83h 65h の 65h が 'e' として出る)。漢字モード
  (ESC)0 / DX=0) で 2 バイト結合へ戻る。
- **修正**: ① `g_graph_mode` フラグ新設 (既定 OFF=漢字)。② tty ESC パーサに `ESC ) n` / `ESC ( n` を消費する
  `TTY_ESC_DESIG` 状態を追加 (`n=='3'`→グラフ、それ以外→漢字)。**旧実装は `ESC )` を 2 バイトで消費して末尾
  `0`/`3` を文字として描画していた** (行末に "テスト0"/"テスト3" が残る漏れ) のを根治。③ TTY_NORMAL でグラフ
  モード中は漢字結合せず各バイトを `tty_normal_putc` (ANK) へ。④ INT DCh AH=0Eh を **no-op から `g_graph_mode`
  操作へ** (旧「SJIS 直接解釈なので no-op が忠実」は誤りで、np21w 実機照合でグラフモードは表示が変わると判明)。
  ⑤ `qb_dos_tty_reset` でリセット。**ESC/INT DCh 両経路とも np21w とグリフ一致** (PC98ADV1 P8 / PC98DCH P7)。

### SGR 2 (縦線属性) が 2x4 ブロックに化けるのを根治 — gdc.mode1 DEGB を OFF に
- **真因**: np2kai maketext は属性 bit `0x10` を **`gdc.mode1` bit0 (DEGB=簡易グラフィックモード) で二義的に
  解釈** — DEGB=0 なら縦線 (TXTATR_VL)、DEGB=1 なら 2x4 ブロック (TXTATR_BG)。我々の SGR 2→0x10 写像は正しい
  が、QuuBee は **np2kai POST 既定の `gdc.mode1=0x99` (DEGB=1) を引き継ぎ** ブロックに化けていた。実機 + 実
  MS-DOS はブート時にテキストモードを整え DEGB=0 (縦線) になる (np21w は同じ maketext で縦線表示 = DEGB=0 の証)。
- **修正**: `qb_dos_tty_reset` で `gdc.mode1 &= ~0x01` (DEGB OFF) + 全セル再描画通知。実 MS-DOS 起動状態の再現
  なので faithful・ゼロ回帰 (簡易グラフを使うソフトは自分で OUT 0x68 して設定する)。SGR 2 が np21w 通り縦線で
  表示 (PC98ADV2 P5)。

### 検証
- **新規回帰 `tools/graph_mode_test.js`** (4 アサーション): ESC)3 / INT DCh DX=3 でテ(83 65) が ANK 2 文字
  ((r,0)=83 (r,1)=65='e')・ESC)0 / DX=0 で全角結合 ((r,1)!=0x65)。
- `tools/sgr_test.js` に **DEGB=0 ガード**を追加 (gdc.mode1 bit0==0)。
- 全回帰 PASS (esc_seq/intdc_screen/intdc_cursor/csi_priv/sgr/graph_mode)・touhou 4/4・bio100 triage
  ベースライン一致 (ALIVE21/RENDER4/WAIT2/CRASH0)。
- **未対応に留めた差** (ユーザー判断): ① fkey 表示行 (実 MS-DOS の機能・HLE は持たない) と それに伴う 24 行
  スクロール領域、② 20 行モードのセル高 (GDC 再プログラム)、③ SGR 5/blink の捕捉位相差 (バグでない)。
- 比較方法は np21w 兄弟ゆえ強い参照だが絶対の正解ではない (ユーザー指摘)。グラフモード/DEGB の結論は
  ソース (maketext.c の TXTATR_BG/VL 二重定義・bios18.c の DEGB セット) と gdc.mode1 実測で np21w 非依存。

### 副産物: YY (bio_100「ある勇者の憂鬱」) の WAIT を調査し正常と確定 (コード変更なし)
ユーザーの「DEGB 修正で YY が表示されるのでは」という見立てを検証。YY は **DEGB/グラフモードを未使用**
(属性 0x10 セル=0) で DEGB 修正とは無関係だったが、**INT 21h AH=40h (stdout) で日本語を正しく描画**し動作は正常。
triage の WAIT/colors=1 は「起動時に getch を先読みする作り (最初の 1 キーを読んでからタイトル/本文/プロンプト/
答えをまとめて出力)」で**出力が最初の入力後にしか出ない**ためと判明 (C 側 stdout 書き込みダンプで getch→出力の順を
実データ確認)。入力前に何も出ないのは実機 PC-98 でも同じ=faithful なので、でっち上げ表示はしない方針 (調査用の
一時計装は撤去・コード変更ゼロ)。詳細 [[reference_int_dch_cl10_screen]] / [[feedback_hle_honest_failure]]。

## [ESC/CSI シーケンスの「消費するが無視」系を根治 — DSR / カーソル保存復元 / 逆インデックス (SimK TEXTTEST)] — 2026-06-29

### 背景
SimK 氏 (Neko Project 21/W 作者) 提供のテキスト画面テスト群 TEXTTEST (DOSTXT/PC98ESC/PC98ADV1/
PC98ADV2/PC98HW/PC98DCH、ChatGPT 生成・np21w 正解スクショ付き) を QuuBee でヘッドレス全数実行し、
未対応機能を洗い出した。**INT 21h / INT DCh の API レベルは未対応ゼロ**だったが、tty/CSI パーサが
「受理はするが何もしない」ANSI シーケンスが数点あり、これらは診断ログに出ないまま挙動だけ崩れていた
(実行画面ダンプとソース突合で発見)。とりわけ **ESC[6n を無視していたため PC98ADV1 が応答待ちでハング**
(PAGE 6 で停止し pages 7-8 に到達せず) していた。

### 修正 (native/dos_int21.c のみ・既存機構を流用)
- **ESC[6n (DSR・カーソル位置レポート)**: 応答 `ESC[<row>;<col>R` (1-based) を**入力ストリームへ注入**
  (`qb_dos_inject_input`、ホスト IME 注入 FIFO→0x502 経路を流用)。BIOS INT 18h 直読み / DOS AH=01-08 の
  どれで読んでも届く。`ESC[5n` には端末異常なし `ESC[0n` を返す。私的マーカ付き (ESC[>6n) には無応答。
- **ESC[s / ESC[u (カーソル位置・属性の保存/復元)**: PC-98 CON は属性も保存するので
  `g_saved_row/col/attr` を一組保持し、復元時に CON ワークエリア 0:071Dh も同期。
- **ESC M / ESC D / ESC E (生 ESC の単一文字シーケンス)**: tty ESC パーサが未知 ESC として破棄していたのを実装。
  ESC D=index (1 行下・下端スクロール)、ESC E=next line (桁0+1行下)、ESC M=reverse index (1 行上・上端で
  `vram_insert_lines(0,1)` 逆スクロール)。INT DCh AH=04/05 の生 ESC 版に相当。
- **ESC = l c (VT52/PC-98 直接カーソル位置指定)**: `ESC = <0x20+row-1> <0x20+col-1>`。tty 状態に
  `TTY_ESC_EQ_ROW`/`TTY_ESC_EQ_COL` を足し、2 バイトを行/列として確定 (`row=byte-0x20`)。**ブラウザ実機で
  ユーザーが PC98ESC PAGE 5 (PC-98 specific) の上半分の崩れを発見**して判明 — 旧実装は `ESC =` を未知 ESC として
  破棄し、続く位置バイト 2 つを素の文字として描画していた (カーソルが動かず文字が散らばる真因)。
- **ESC[r (スクロール領域)** は全画面スクロール固定のため意図的に未対応 (良性無視、コメントに明記)。

### 検証
- **新規回帰 `tools/esc_seq_test.js`** (合成 COM・10 アサーション全 PASS): DSR 応答を 0x502 キーバッファから直接
  検証 ("ESC[14;51R")・save/restore のカーソル+属性復元・reverse index の逆スクロール/1 行上・ESC= の位置指定
  (Q@(7,9)・位置バイト漏れなし) を VRAM で検証。
- **TEXTTEST 全 6 本が "completed/Done" まで完走** (修正前は PC98ADV1 が ESC[6n でハング)。全 6 本で
  `UNIMPL`/`unimpl`/`unimpl CSI` 診断ログ **ゼロ**。
- 既存 `intdc_screen`/`intdc_cursor`/`csi_priv`/`sgr`/`vz`/`vz_cursor`/`touhou(4/4)` 全 PASS。
- **bio100_triage (--fresh)**: ALIVE21/CRASH0・描画到達25/動作確認27 = ベースライン一致 (回帰ゼロ)。

## [INT DCh CL=10h を AH=04-0Eh まで完成 — カーソル移動 / 行挿入・削除 / 漢字モード (追補)] — 2026-06-29

### 背景
前項で CL=10h の核 (AH=00/01/02/03/0A/0B) を実装したが、AH=04-09 (カーソル移動)・0Ch-0Dh (行挿入/削除)・
0Eh (漢字-グラフモード) は「実需が出るまで no-op」で残していた。lpproj 氏の gist (FreeDOS(98) INT DCh
サポート状況) ではこれらも全て「実装済 (○)」であり、忠実な HLE として穴を埋めるべきとのユーザー判断。

### 修正 (native/dos_int21.c のみ・既存 tty 機構へ橋渡し)
前項と同じ思想で、新規描画ロジックを最小化し既存の CSI ディスパッチへ流す:
- **AH=06-09h (カーソル ↑↓→← n 移動)** → `intdc_csi('A'/'B'/'C'/'D', DX)`。DX=n、`n=0` は ESC[A 同様に
  既定 1 移動 (`has_digit=(n!=0)` で csi_param に既定値を返させる)。
- **AH=04h (1 行下移動, ESC D 相当)** → 行++、下端では LF と同じく `vram_scroll_one()`。
  **AH=05h (1 行上移動, ESC E 相当)** → 行--、上端クランプ (逆スクロール非対応)。いずれも桁は保持。
- **AH=0Ch/0Dh (行挿入/削除)** → 新ヘルパー `vram_insert_lines`/`vram_delete_lines` を追加し
  `csi_dispatch('L'/'M')` 経由で呼ぶ。**CLAUDE.md が「ESC[nL/nM 未発火」と記していた既知ギャップも同時に
  解消** (ESC シーケンス経路と関数経路の両方が同じ実体を叩く)。行ブロックは重なるので `memmove`。
- **AH=0Eh (漢字/グラフモード ESC)0/ESC)3)** → no-op が忠実。我々の tty は SJIS リードバイトを常に直接
  全角解釈し、切替モードを持たないため (グリフ化や状態破壊をしない明示的 no-op)。
- ついでに **AH=02h (属性設定) で CON ワークエリア 0:071Dh も同期** (`ESC[m`/`tty_sync_conarea` と一貫)。
- 未対応 AH は `[intdc] CL=10 unimpl AH=xx` 診断ログに恒久化 (旧 `default: break;` の沈黙を解消)。

### 検証
- **新規回帰 `tools/intdc_cursor_test.js`** (合成 COM、corpus 非依存、14 アサーション全 PASS): AH=06-09 の
  上下左右移動 (clamp 込み)・AH=04/05 の 1 行移動・AH=0Ch 挿入 (下シフト)・AH=0Dh 削除 (上シフト) を
  テキスト VRAM のセル配置で直接検証。行操作テスト同士の行シフトが干渉しない順序で配置。
- 既存 `intdc_screen_test`/`csi_priv_test`/`sgr_test`/`vz_test`/`vz_cursor_test`/`touhou_test` 全 PASS。
- **bio100_triage**: ALIVE21/CRASH0・描画到達25/動作確認27 = ベースライン一致 (回帰ゼロ)。

## [INT DCh CL=10h (文字・画面制御) を実装 — 蟹味噌の左上テキスト残留を根治 (OTENKI も推定根治)] — 2026-06-29

### 背景 (OTENKI スクショ報告 + lpproj 氏の指摘 + ブラウザ実機)
おてんきぶっく'91 (OTENKI.EXE) の文字描写不具合のスクリーンショット報告を発端に、lpproj 氏から
「INT DCh が足りないのでは」との指摘と資料 (gist: FreeDOS(98) の INT DCh / IO.SYS 内部領域サポート
状況) を頂いた。あわせて、長く未解決だった蟹味噌 (KANI123) の「起動直後に左上へ『KANI.SCRを作成
します』が残り続ける」課題も同根と判明した。

### 真因
INT DCh は CL (サブ機能番号) で大きく枝分かれする。QuuBee は VZ/JED 対応で CL=0Ch/0Dh (プログラマ
ブルキー定義の取得/設定) のみ実装し、CL=10h (文字・画面制御) を含む他の CL を良性 no-op で握り潰して
いた。CL=10h は NEC PC-98 DOS のコンソール BIOS で、AH=00h 1文字/01h $終端文字列/02h 属性/03h カー
ソル位置/0Ah 画面消去/0Bh 行消去… を提供する (DOS の AH=09h や ESC シーケンスを関数で叩く API に相当)。
**蟹味噌は CL=10h AH=01h で `ESC[2J` (画面消去) を含む文字列を発行**しているが、QuuBee が CL=10h を
無視するため消去が効かず、起動メッセージが残留していた。

2026-06-06 の調査で「蟹味噌は HLE tty を通らず (AH=09h 皆無)、直書きでクリアしない」と結論したのは
誤りだった。当時 INT DCh ハンドラ自体が存在せず (2026-06-20 追加) CL=10h 経由の消去を観測できな
かったための見落とし。当時の自分も「断定には逆アセンブル/遷移時観測が必要」と未確定で残していた。

### 切り分け (実トレース = 正典)
- **蟹味噌 実トレース**: INT DCh ハンドラに診断ログを仕込み headless 起動 → CL=10h AH=01h が `ESC[2J`
  を 3 回発行することを確認 (DS:DX の中身に `ESC[2J` が埋め込まれていた)。
- **SimK 氏 (Neko Project 21/W 作者) 提供の TEXTTEST スイート**: 6 経路 (INT 21h/ESC/INT DCh/ADV×2/
  VRAM 直書き) のテスト + np21w 正解スクリーンショット。実 PC98DCH.COM の CL=10h トレースで AH=01h/02h/
  03h/0Ah/0Bh を網羅的に使うことを確認 (gist の AH 一覧と整合)。**同梱 .asm は実 .COM と内容が食い違って
  おり (旧版が同梱されていた)、実 COM の dump が正典**だった (asm を信じて 2 度誤読した教訓)。
- YY (テキスト ADV) は INT DCh 呼び出しゼロ = 別系統 (VRAM 直書き + dirty 疑い)。後回し。

### 修正 (native/dos_int21.c のみ・既存 tty へ橋渡し)
`qb_dos_intdc_hook` に CL=10h を実装。新規描画ロジックは皆無で、各 AH を既存 tty へ流すだけ:
AH=00h → `tty_putc(DL)` / AH=01h → DS:DX を `$` まで `tty_putc` (ESC パーサ込みで蟹味噌の `ESC[2J` も
解釈) / AH=02h → `g_tty_attr=DL` / AH=03h → `g_cur_row=DH; g_cur_col=DL` / AH=0Ah/0Bh →
`csi_dispatch('J'/'K')`。AH=04-09 (カーソル移動)・0Ch-0Eh (行挿入/削除/漢字モード) は実需が出るまで
no-op。未対応 CL は `[intdc] unimpl CL=xx` 診断ログ (ブラウザ Console) に恒久化。

### 検証
- **PC98DCH.COM**: 実装前は headless の text VRAM dump が空 → 実装後は本家相当に全行表示
  ("…INT DCh CL=10h Console Test…")。
- **DOSTXT/PC98ESC/PC98HW**: 実装前後で dump 完全同一 = 回帰ゼロ。
- **蟹味噌**: ブラウザ実機で左上の「KANI.SCRを作成します」残留が消滅 (ユーザー確認)。headless では起動
  メッセージ段階に到達しない (入力待ち) ため実機確認に委ねた。
- **bio100_triage**: ALIVE21/RENDER4/CRASH0・描画到達25/動作確認27 = ベースライン一致 (回帰ゼロ)。
- 恒久回帰 `tools/intdc_screen_test.js` (合成 COM が CL=10h で表示→画面消去→再描画し row0 空+row3
  "CLEAN" を検証・corpus 非依存) + vz/jed/csi/sgr PASS。

### 残・謝辞
OTENKI はバイナリ未入手 (スクリーンショットのみ) で同経路と推定するが断定はしない。YY/PC98ADV1・2 は
別系統で後回し (PC98HW.COM が足場)。指摘と資料を頂いた lpproj 氏、テストスイートを提供頂いた SimK 氏に
感謝。

## [AMEL の MIDI モードを根治 — MIDRV を MIDI ドライバとして認識し on-demand MIDI 結線を発火] — 2026-06-28

### 背景 (amel133 作者報告・ブラウザ実機)
BEEP ブースト確認のついでに、AMEL (amel133.lzh) の MIDI モード (`amelmidi.bat`) で **FM は鳴るが MIDI が
無音**と判明。画面の `midrv.com` (Midrv Ver1.60 Copyright(C)1994 Youderng) は「MPU・SB98 の装着が確認
できないので RS232C へ出力します／Stayed on Memory.」と表示して RS-MIDI へフォールバック常駐していた。

### 真因
QuuBee の MIDI (MPU98II の attach・SF2 ロード・RS-MIDI 結線) は「**MIDI レシピを Run した時だけ**」
on-demand で結線する (非 MIDI ゲームは 32MB の SF2 を一切落とさず即プレイ維持)。その判定 `qbBatScript.usesMidi`
が認識する MIDI ドライバ名は `MIDDRV / MMD` 系だけで、**AMEL 同梱の `midrv.com` (MIDDRV とは別物) が
漏れていた**。そのため `amelmidi.bat` を Run しても MIDI が一切結線されず、midrv が MPU98II を見つけられず
(未 attach)・RS232C にフォールバックしてもその先 (cmmidi→TSF) が未結線で、どちらの経路も無音だった。

### 修正 (JS のみ・`web/player/batscript.js`、Wasm 不変)
`midrv` を MIDI ドライバとして登録:
- `MIDI_DRIVER_NAMES` に追加 → `amelmidi.bat` で **on-demand MIDI 結線が発火** (ensureMidiLoaded →
  SF2 fetch + `enable_midi_now` で MPU98II attach + RS-MIDI 結線)。midrv は MPU98II 検出時は MPU 経由、
  検出に失敗しても RS-MIDI (com_serial→cmmidi→TSF) が結線済みなので、いずれの経路でも合成器に届く。
- `DRIVER_NAMES` にも追加 → midrv をドライバ TSR として正しく分類 (見出しの主プログラムが `MIDRV.COM`
  → 正しく `AMEL.EXE` に。逐次列は `midrv(常駐)→amel.exe→midrv` で不変)。

### 検証
- `tools/batscript_test.js` に AMEL の MIDI/FM レシピ回帰を追加 (amelmidi: usesMidi=true・主=amel.exe・
  逐次列 midrv→amel→midrv / amelfm: usesMidi=false) → 55/0 PASS。`batch_test` 21/0 PASS。
- **ブラウザ実機で MIDI が綺麗に鳴ることをユーザー確認 (2026-06-28)**。MIDDRV/MMD 以外の MIDI ドライバ TSR
  も同様に名前を足せば対応できる (汎用の当たり方)。

## [BEEP 音量を既定 ~4x にブースト — FM/MIDI 楽曲の下で効果音が埋もれる件を根治 (qbDebug.beepgain)] — 2026-06-28

### 背景 (amel133 作者報告)
AMEL (amel133.lzh) の作者から「**FM 音源は良いが BEEP 音が聴こえない・すごく小さい**」との感想。このゲームに
限らず FM/BEEP/MIDI のバランスが適切かを headless 実測で検証した。

### 実測 (修正前、`/tmp/.../audio_balance.js` 相当)
各音源を単独再生し定常区間の peak/RMS を測定 (フルスケール=32767=0dBFS):
| 音源 | peak | 備考 |
|---|---|---|
| FM (fmgen, PMD 曲) | 29766 (**-0.8dBFS**) | フルレンジを使う |
| MIDI (TSF, 6 音和音) | 17015 (**-5.7dBFS**) | QB_OUT_SCALE=8000 設計どおり |
| BEEP (連続矩形波, 既定) | 2048 (**-24.1dBFS**) | **peak 2048 で頭打ち** |

→ **FM↔MIDI は ~5dB で問題なし** (両者は同時に鳴らず互いをマスクしない)。**BEEP は FM/MIDI より 18〜23dB
低く**、楽曲の下で完全にマスクされて聴こえない (作者報告と一致)。原因は np2kai の BEEP 音量モデルで、
`beepcfg.vol` が **0..3 の 4 段階 (DIP スイッチ相当・既定 2)** しか持たず、矩形波の振幅が `±4×vol×256` =
**peak 2048 で頭打ち**になるため (最大 vol=3 でも 3072=+3.5dB で全く足りない)。一方 FM(fmgen)/MIDI(TSF) は
16bit フルレンジを使う。QuuBee 固有のバグではなく np2kai 標準の音量設計だが、我々の fmgen FM がフルスケール
まで使うぶん相対的に BEEP の小ささが際立つ。

### 修正 — BEEP だけを既定 ~4x (+11.7dB) に持ち上げる (`np2kai_set_beep_gain`、native + Wasm)
**`vol_master` は fmgen FM にも TSF MIDI にも効かず、BEEP と ADPCM/PCM だけに効く**という性質
(`native/bridge.c` の既存知見) を利用。`vol_master` を上げて BEEP を持ち上げ、`vol_adpcm`/`vol_pcm` を
同率で下げて相殺すれば、**FM・MIDI・ADPCM/PCM を一切変えず BEEP だけ**を増幅できる。
- `np2kai_set_beep_gain(gain_pct)` を新設 (`native/bridge.c`/`.h`、CMakeLists エクスポート)。`vol_master`
  (UINT8、上限 255) と `BEEP_VOL` (0..3 → 最大 ×1.5) の組合せで増幅し、`vol_adpcm`/`vol_pcm` を
  `6400/vol_master` に補償。純設定での上限は **BEEP_VOL=3 × vol_master=255 ≈ 383% (+11.7dB)**。
- `np2kai_create` が既定で `np2kai_set_beep_gain(400)` を呼ぶ (→クランプ 383%)。`np2kai_reset` は np2cfg を
  再初期化しないので Run を跨いで保持。
- **実行時 A/B ノブ `qbDebug.beepgain(x)`** (`web/player/bridge.js`、worker/local 両 emu に `setBeepGain`)。
  x=倍率、既定 4。beep は即時反映 (beepg が `vol_master` を実時間で読む)、ADPCM/PCM 相殺は次の Run で反映。
  worker 構成 (既定) でも `emu` 経由で worker エンジンに届く。`qbDebug.beepgain(1)` で素の np2kai に戻せる。

### 検証 (実測・回帰ゼロ)
- 修正後の BEEP peak = **7833 (-12.4dBFS) = 素の 3.82x (+11.7dB)**。`beepgain(1)` で 2048 に戻る。
  **FM (29766)・MIDI (17015) は修正前と完全に同一** (= FM/MIDI 無影響を実測確認)。FM↔BEEP の差は
  23.2dB→**11.6dB**、MIDI↔BEEP は **6.7dB** に縮小 = SE が楽曲の下で抜けてくる。
- 新規回帰 `tools/beep_gain_test.js` (corpus 不要・PIT/sysport を叩く極小 COM): 既定 peak>=6000・
  `beepgain(100)`=素レベル・倍率 ~3.8x を判定。3/3 PASS。
- 既存音声回帰: `pmd_test` 2/0 (FM 不変)・`rhythm_test` 2/0・**`fmp_test` 3/3 (ちびおと/.ovi ADPCM が
  peak 27746 で鳴る = 相殺補償が効いて回帰なし)**・`pmd_stereo_test` 2/0・`touhou_test` 4/0。
- `bio100 triage` = **CRASH=0・描画到達25・動作確認27** でベースライン一致 (音声設定のみの変更で
  実行/描画に無影響)。

### 残
最終的な音量バランスは耳で決める主観領域なので、ブラウザ実機での A/B (特に amel133 作者の確認) で
4x が適切かを詰める。4x を超える増幅は要コア改変 (beepg.c のゲイン項) で、現状は純設定の上限 383% で打ち止め。

## [WinDy (wd113) の画面崩れを根治 — NEC ANSI CSI 私的マーカ '>' をパラメータの後でも受理 + FCB I/O 全数調査] — 2026-06-28

### 背景 (ユーザー報告 / X 経由)
X で「QuuBee で表示がおかしい」という動作報告が 2 件。① **おてんきぶっく'91** (OTENKI.EXE、1991 年の雑誌付録、
書庫は手元になく**スクショのみ**) は地図・タイトルは出るが右パネルの都市名が全部左端へ潰れて重なる。② ユーザーが
追加した **WinDy (wd113.lzh)** はテキストエディタ兼ファイラ環境で、EXE 実行後に Enter 数回で初回コンフィグを抜けると
メイン画面になり、そこで**画面が崩壊**する。

### 真因 (wd113)
WinDy はファンクションキー行の表示制御を `ESC[1>h` / `ESC[1>l` という **NEC PC-98 ANSI 形式 (パラメータ → '>' の順)**
で送る (バイナリ内の ESC 列を `grep -P '\x1b\['` で確認: `ESC[1>h` `ESC[1>l` `ESC[2J` の 3 種のみ)。我々の tty CSI
パーサ (`native/dos_int21.c`, TTY_CSI) は私的マーカ '>'/'?' を「'[' の直後 (数字より前)」でしか受理せず、**数字の後の
'>' を終端文字に誤認** → `csi_dispatch('>')` が unimpl になり状態 NORMAL へ戻る → 続く **'h'/'l' を素の文字として描画**
していた (メイン画面左上に居座る謎の 'h' の正体)。WinDy はこれを多用するため fkey 行制御が効かず画面が崩れる。

### 修正
- `'>'/'?'` を**位置によらず** `g_csi_priv` に記録 (TTY_CSI の条件から「数字より前」制約を除去)。これで `ESC[>1h`
  (標準) と `ESC[1>h` (NEC param→'>') を同一視。標準系の挙動は不変 = ゼロ回帰。既存の `>1h/l`(fkey 行) `>3h/l`
  (20/25 行) `>5h/l`(カーソル) ハンドラがそのまま適用される。コア (`core/np2kai`) 改変ゼロ・JS 不変。

### FCB ファイル I/O の全数調査 (OTENKI の容疑潰し)
OTENKI の都市名潰れを「**FCB I/O 未実装**が原因では」と仮説立て (FCB read 系 AH=0Fh/11h/14h/21h/27h は未実装で
default 落ち)、bio_100 全 30 本を headless で走らせ未対応 DOS コール (`UNIMPL AH`) を集計 → **FCB レンジはゼロ**。
疑われた **KANI123 も FCB 不使用** (`kani.scr` の open 失敗は初回スコアファイル不在の忠実通知で不具合でない)。FCB は
1980 年代前半の CP/M 流儀で、90 年代の同人/フリーソフトはハンドル I/O (AH=3Dh/3Fh)。→ 「表示崩れ = FCB 未実装」
の線は corpus では否定。OTENKI 本体はバイナリ未入手のため原因未確定 (報告者にコンソールログ/書庫を打診中)。
**診断手段を確立**: `web/player/emu-worker.js` の `printErr→console.warn` により、`[int21h] UNIMPL AH=..` や EXEC/
open 失敗が**ブラウザ DevTools コンソールに全部出る**ので、書庫が手元になくても報告者にログを頼める。

### 検証
- 新規回帰 `tools/csi_priv_test.js` (合成 ESC・corpus 不要): `ESC[1>h`/`ESC[1>l` 消費後に印字センチネル 'X' が (0,0) に
  来る = 'h'/'l' 漏れなしを decisive 判定。PASS。
- headless で wd113 を framebuffer→PNG ダンプし、左上の 'h' 消滅・メイン画面クリーン (緑ステータスバー + fkey 行
  「機能 メニュー Editor Resume Jump 検索 eXec 改行」) を目視。
- 回帰: `sgr_test` / `vz_test` / `touhou_test` (4/4) PASS。bio100 triage = ALIVE21/CRASH0・描画 25/動作 27 (基準と
  完全一致 = ゼロ回帰)。
- **ブラウザ実機確認済 (2026-06-28、ユーザー)**: WinDy の fkey 行が正しく表示され崩れ解消。

### 残 (wd113)
ファイラ画面の「ルート空」は find のバグではない (我々の `*.*` 列挙は `wildcard_find_test` PASS・`wd.def` FindFirst も
成功)。WinDy の設定コンパイル後のファイラ到達状態を headless で安定駆動できず原因は未確定。各ソフトが独立した /run に
隔離される QuuBee の構造上、ファイラの本領 (ディスク探索) が限定的という側面もある。実機側の追加情報待ち。

詳細メモ: [[reference_pc98_nec_ansi_csi_priv]] / [[reference_browser_console_diagnostic]]。

## [font.bmp の漢字の縦位置ズレを根治 — irori 版 (Shinonome 正規化) へ乗り換え + 再生成パイプラインを vendoring] — 2026-06-28

### 背景 (ユーザー報告)
「今使っている font.bmp は縦位置が微妙にズレている」。素材の **SimK 版 font.bmp** (さざなみ + 東雲 +
美咲 + M+ + Ayu + Oradano + Kappa + NP2 内蔵の合成、修正 BSD) は複数フォントの寄せ集めでベースラインが
不揃いで、漢字に**最大 1px のランダムな縦ズレ**がある (例: VZ で「閉」等が他の文字と縦位置がずれる)。
ユーザーから irori 氏の np2-wasm `adjust-fontbmp` ブランチを教わり、内容・統合可否・ライセンス・優劣を調査した。

### 調査結論
- **irori 版の実体** = SimK 版を base に、**二バイト JIS グリフだけを東雲フォント (Shinonome `shnmk16.bdf`,
  Public Domain) で上書きして縦位置を正規化**したもの (irori コミット a97249a が明言)。実測でも SimK base の
  漢字は元々 ~99.7% が東雲 (6490 完全一致 + 743 が 1px ズレ東雲)、別デザインは区1-2 の記号 25 個のみ。
- **非東雲は NEC 機種依存文字 (区9-13) と単バイト ANK だけ**で、irori はそこを上書きせず **SimK 版を保持** =
  乗り換えても PC-98 固有グリフは失わない (実測で base==irori を確認)。
- **ライセンス OK** = 東雲 (Public Domain) は既に `licenses/fonts/shinonome-LICENSE.txt` 同梱・base (修正 BSD) は
  既に帰属済み・`makefont.cjs`/np2-wasm は BSD-3-Clause。新たな義務ゼロ。
- **区8 罫線は irori 版も持たない** (0/32、makefont の `ispc98jis` が区8を除外) ので、乗り換え後も我々の
  `gen_keisen_glyphs.py` での区8注入が引き続き必要 (実証済み)。→ 結論: **「irori の縦位置補正版 + 我々の区8」が最良**。

### 区8 罫線の史実訂正 (重要)
調査の副産物として、過去の理解の誤りを正した。**区8 (全角罫線 / 罫線素片) は JIS C 6226-1978 には無く、
JIS X 0208-1983 で初追加**された。NEC PC-9800 は JIS78 ベースで、NEC 独自の罫線/グラフィックは **区9-11 の
半角グラフィック (NEC 拡張領域)** に置かれた。よって **SimK 版・irori 版が区8 を持たないのは「欠け (バグ)」では
なく実機 faithful**。QuuBee の区8 注入は「実機再現」ではなく、JIS83 区8 を前提に書く一部ソフト (VZ Editor の
GAME 等) を動かす**意図的な拡張** (= 厳密エミュでなく「フリーソフトを再体験するプレイヤー」という立場と整合)。
これに伴い 我々の font.bmp は「NEC PC-98 配列 + 区8 を足した superset」であり、EPSON 互換機 (JIS83 ベース) とは
区8 の有無の一点でのみ似て、全体は NEC 配列のまま。

### 実装 (`tools/font_build/` に再生成パイプラインを vendoring)
- `makefont.cjs` (irori, BSD-3) + `base/base.bmp` (SimK 版) + 東雲 BDF×3 + `package.json`/`package-lock.json`
  (ビルド時依存 `erkkah/BDF.js`=MPL2.0、配布物には入らない) を収録。`node_modules` と中間 `font.bmp` は gitignore。
- 手順 = `cd tools/font_build && npm install && node makefont.cjs` → 出力を `web/assets/font.bmp` へコピー →
  `python3 tools/gen_keisen_glyphs.py` で区8注入。`tools/font_build/README.md` に明記。
- 再現性実証: `makefont.cjs` の出力は irori の `adjust-fontbmp` の `font.bmp` と **md5 完全一致**。
- `web/assets/font.bmp` md5 `adf8d8`→`e6a4ab` (= irori 縦位置補正 + 区8)。runtime アセットなので wasm 不変。
- `CREDITS.md` に irori (BSD-3)・東雲 (PD) の帰属と「区8 は意図的拡張」を明記。

### 検証
区8 注入 32/32・ラウンドトリップ一致、間の縦位置補正反映、NEC 機種依存 (区13 83/94)・NEC 半角 (区9 94/94) 保存を
確認。**VZ Editor で「閉」等のベースライン整合・罫線無崩れをブラウザ実機確認 (ユーザー)**。区8 (0x84xx) は実機 NEC
では空なので他用途と衝突せず回帰リスクなし。デプロイ済み。

## [仮想 30行BIOS (qbDebug.lines30) — VZ で 30 行テキスト表示 (Phase 1)] — 2026-06-28

### 背景
PC-98 の「30 行表示」は、画面を 25 行から 30 行に拡張して情報量を増やす定番のカスタマイズで、
実機では 30行BIOS / 30行計画 といった常駐ソフトが NEC の CRT-BIOS ROM をパッチして提供していた。
QuuBee は本物の `bios.rom` を積まない (著作権クリーン) ため、これらの ROM パッチ型常駐は原理的に
動かない (`30BIOS.COM` は「対応していないDOS」を表示して自滅する。実態はパッチ対象の CRT-BIOS コードを
合成 BIOS から見つけられないだけ = neccheck 壁の一種)。一方、拡張 CRT-BIOS (INT 18h AH=30h) を直接叩く
PC-9821 系ツール (EXTs21 等) は HLE 改変ゼロで 30 行が出ることを 2026-06-27 に確認済みだった。

### アプローチ — 「30BIOS が常駐済みの最終状態」を HLE が用意する
ROM パッチ型常駐そのものを動かすのではなく、その**到達点** (30BIOS-API が応答し、画面が 640×480・30 行に
なっている状態) を HLE が直接合成する。一次情報は 30TECH.DOC (30BIOS-API 仕様)。既定 OFF =
IVT[0x18] 不変 = ゼロ回帰。`qbDebug.lines30(1)` / `np2kai_set_lines30` で次の Run から ON。

### 実装
- **INT 18h フロントエンド** (`qb_dos_int18_hook`、新トランポリン 0xFEEC0、`native/dos_int21.c`): ON のとき
  loader-start が IVT[0x18] をここへ横取りし、30BIOS-API を処理する。
  - インストールチェック (AH=0Bh, BX=0xC0A3): AL に bit6 (常駐)・bit4 (拡張モード) を立てて返し、
    ES:DI が `"30BIOS_EXIST=0"` を指していれば末尾を `0`→`1` に書換 (Ver0.20+ の厳密チェック対応)。
  - 独自ファンクション (AX=FFxx): バージョン取得 / 画面モード PUSH・POP (30 行固定なので no-op 成功) /
    画面行数取得 / 設定可能行数 / 行間ラスタ数 を返す。
  - それ以外 (キーボード AH=0/1・モード設定等) はオリジナル `bios0x18` へパススルー = フック無しと等価。
- **GDC 30 行化** (`qb_dos_apply_lines30_gdc`、`native/dos_loader.c`): loader-start で INT 18h AH=30h
  (AL=0x0C / BH=0x32) を合成発行し 640×480・31kHz・30 行へ (EXTs21 が使う拡張 CRT-BIOS と同じ経路)。
- **tty / DOS ワークエリア**: `g_text_rows` を実行時変数化して 30 行に拡張し、0:0712h=29 (行数−1)・
  0:0713h=1 を `tty_sync_conarea` が `qb_lines30_enabled` から設定。
- **黒画面根治**: AH=30h の 640×480 経路は 256 色 (PEGC) アナログモードを強制 ON にするが、それだと
  テキスト面が見えなくなる。256 色だけ戻し (`gdc_analogext(FALSE)` + GDCANALOG_256E クリア)、続けて
  AH=0Ch (テキスト表示開始) を発行して表示ゲートを開く (実機は呼び元が AH=0Ch で再開する仕様)。

### Canvas-98 (グラフィックキャンバス) は Phase 2 として見送り
30 行で増えるのはテキスト面のみで、グラフィック面は 400 ライン据置 (PC-98 16 色 VRAM が 1 プレーン
0x8000B = 640×400 ちょうどで 480 ライン分が物理的に入らない)。Canvas-98 のようにグラフィック面を
480 ラインに広げる描画は別クラスの難物のため、テキストエディタ系 (VZ) を実用到達点として Phase 1 で
一区切り。詳細は [docs/30line_spec.md](docs/30line_spec.md) §4。

### 検証
- core 改変は bios.c の dispatch case 0xFEEC0 のみ (`01_dos_loader_hooks.patch` 再生成)。
- `tools/lines30_test.js`: ON で 30BIOS-API 応答 + 0:0712=29 + フレームバッファ 640×480 にテキスト表示、
  OFF で 640×400 (原 BIOS 挙動) を確認 = ゼロ回帰。
- bio100 ALIVE21/CRASH0 一致・touhou 4/4・vz/jed/sft/int27/sgr/tsr_vsync 全 PASS。
- **VZ Editor で 30 行テキスト表示をブラウザ実機確認済**。

### 【訂正 2026-06-28】Canvas-98 と 30行BIOS / 30行計画 の結びつけは誤解だった (恋塚氏本人より)
本エントリおよび [docs/30line_spec.md](docs/30line_spec.md) では、グラフィックエディタ **Canvas-98**
(canvas.exe 1992/12/30、©恋塚) を「30行計画世代のソフト」として 30 行表示の検証対象に挙げ、その実現を
恋塚氏に相談する前提で記述していた。これに対し**恋塚氏本人より「それは別のアプリの話」との指摘を受けた**。
Canvas-98 を 30行BIOS / 30行計画 の文脈に結びつけた当時の理解は誤解を含むため、誤情報の伝播を避けて
ここに訂正を記す (上記本文・検証欄の「恋塚氏」周りの記述、および当初の「30行BIOS 作者=恋塚氏」という
役割の取り違えを含む)。実際に我々の canvas.exe 静的解析でも Canvas-98 は **30BIOS-API を使わず行数
ワークエリア (0:0712) も読まない (= 環境を検出しない)** ことが判明しており、本訂正と整合する。

**人物関係の訂正**: 当初「30 行表示の作者各位 (恋塚氏・さかきけい氏) と交流中」と書いたが、これも誤り。
**恋塚氏は Bio_100% の一員 (Canvas-98 等の作者) であり 30行BIOS とは無関係** (交流はあり、本 Canvas-98 の
訂正も恋塚氏本人からの指摘)。**さかきけい氏 (30行BIOS の保守) とは交流はなく**、関連サイトを参照として
挙げただけである。

なお、30 行表示の実装そのもの (Phase 1・VZ Editor でブラウザ実機確認) と、「PC-98 16 色 VRAM は 1 プレーン
640×400 ちょうどで 480 ライン分が物理的に入らない」という技術的結論は、どのアプリの話であるかに関わらず
成立し、本訂正の影響を受けない。

## [games/ コーパスをカテゴリ別に整理 + bio100 triage を並列化してタイムアウトを根治] — 2026-06-27

### 背景 (ユーザー報告 2 件)
1. `games/` 直下に検証用書庫が散乱 (ゲーム・ツール・音源ドライバ・曲データ・画像・テスト素材が
   ごちゃ混ぜ)。「テスト用途/ゲーム/ツール/ドライバなどに分けて、テストスクリプトも書き換えたい」。
2. `tools/bio100_triage.js` (bio 100% の headless ブートトリアージ) が **ほぼ毎回タイムアウトし、
   やり直していた**。

### games/ 整理 (Option A、ローカルのみ・`games/*` は gitignore なのでコミット対象外)
既存のコーパス (`bio_100/` `touhou/` `mem_test/` = 多数本の回帰コーパス) は据置き、**直下に散乱して
いた 26 書庫をカテゴリ別サブディレクトリへ移動**:
- `game/` — 単発ゲーム本体 (rabbit/ray/sam/zar/brpn)
- `tool/` — エディタ/ビューア/お絵描き/開発参照 (MUAP/Canvas/gbox/magd/pi24/mtlib/trkei)
- `driver/` — 音源ドライバ/ビジュアライザ (mdrv/pmd48o/fmp428u/fmds/mxd)
- `music/` — 曲データ (th5_12pmd/fmpdata/fmp_bundle ほか)
- `image/` — 画像データ (C165_206 = MAG/PI ペア)
- `fixture/` — テスト専用入力 (dostest/mouse/frway102)

レイアウトを `games/README.md` (ローカル) と `docs/structure.md` (コミット) に明文化。
パスで書庫を参照していた **6 スクリプトを新パスへ更新** (`fmp_test`=driver+music / `pmd_test`=driver+
music+touhou / `pmd_stereo_test`=driver / `tsr_vsync_test`=fixture / `pi_test`=image /
`mouse_chain_probe`=fixture)。`int27_tsr_test` のコメント参照も追従。実行時に `games/` を読むのは
これらテストのみで、`web/` 側 (bridge.js 等) の `games/` 言及は全てコメント/散文 (挙動に影響なし)。
- 検証: 移動パスを踏む全テスト PASS (`pi_test` 2/2・`pmd_stereo_test` 2/0・`tsr_vsync_test` 2/0・
  `fmp_test` 3/3・`pmd_test` 2/2)。

### bio100 triage 並列化 (タイムアウト根治)
**真因の解明**: 旧版は 31 本を **1 プロセスで逐次** に回し、各本ごとに wasm モジュールを生成して捨てて
いた。グラフィカルなゲームは 3000 フレームで実 **40〜86 秒/本** (テキスト系 DADA が 2 秒なのは早期に
DOS 入力待ちの HLT に落ちるから) かかり、30 本逐次 = **15〜20 分**相当 → 2 分のツールタイムアウトに
収まらず毎回やり直しになっていた。当初「13 分 0-CPU でストール」と見えたのは、エミュレーションが
Emscripten の worker スレッドで回るため**メインスレッドの CPU 計測が 0 と誤読**していただけで、実際は
ただ遅かった (デッドロックではない)。

**対策 (全面書き換え `tools/bio100_triage.js`)**:
- ① **プロセス毎分離**: 1 ゲーム = 1 子プロセス (`--worker <書庫>`)。各子は wasm を 1 回だけ生成。
- ② **並列**: 既定 `min(8, CPU数)` ワーカーを同時実行 (`--jobs N`)。
- ③ **個別タイムアウト** (`--timeout`、既定 150 秒): 子が超過したら SIGKILL して TIMEOUT 記録。
  1 本が固まってもバッチ全体を道連れにしない。**TIMEOUT する本がラン毎に変わる** (GS100→CX92→…)
  ことから、これらは真のハングではなく **8 並列の競合スパイクによる一時的な遅延**と判明 (だから
  90 秒では誤殺が出た → 150 秒へ。真のハングは観測されず)。
- ④ **再開キャッシュ** (`/tmp/qb_bio100/results.json`): 各結果を逐次保存し、再実行は済みをスキップ。
  途中で切れても続きから完走する。`--fresh` で再計算 (filter 付き `--fresh` は対象分だけ無効化し、
  範囲外のキャッシュは保持)。FRAMES 変更時は自動失効。
- ⑤ **早期確定**: 多色 + アニメ済を確認した時点で残りフレームを打ち切る (tier は ALIVE のまま不変)。
  重い ALIVE 本 ~20 本が半減し、競合も減って全体が大きく速くなる。

**結果**: フルラン **15〜20 分 (逐次) → 約 2〜3 分 (8 並列・コールド、競合で前後)**、再実行は **0.2 秒** (全本
キャッシュヒット) = 「やり直し」が消えた。集計は最新ベースラインと**完全一致**:
**● ALIVE21 ◐ RENDER4 ▫ BOOT3 ⌨ WAIT2 ⏏ EXIT0 ✗ CRASH0 ? BUSY1、描画到達 25/31・動作確認 27/31**。
GS100 (gsnake、`0 0 0`) は旧版の逐次ストールの実体だったが、競合の少ない状況で 41.5 秒で ALIVE 確定。

## [常駐ソフト (FreeWay) の VSYNC アニメが静止する件を根治 — 最上位 TSR の idle を IF=1 に] — 2026-06-27

### 背景 (ユーザー報告: frway102.lzh で夜景が動かない)
FreeWay (frway102.lzh、FKS 作・1990) は「3D ドライブ環境常駐ソフト」で、起動すると VSYNC ごとに
擬似 3D の道路と遠景の夜景をアニメーションさせる。`freeway` で常駐 (TSR)・`freeway -r` で常駐解除。
ブラウザで動かすと TSR はするが**画面が静止**して夜景が動かない、という報告。

### 真因 (最上位 TSR の idle が IF=0 で常駐 ISR が走らない)
freeway は **VSYNC (PC-98 IRQ2 = INT 0Ah) をフック** (100:103) し、その ISR が毎フレーム道路/夜景を
描く。INT 21h `AH=31h` (TSR) は IF をクリアした状態でハンドラに入るため、最上位プログラムが TSR した
ときの我々の idle (halt loop = `HLT; JMP -3`) が **IF=0 のまま**で、`HLT` が VSYNC 割り込みで起きず
**常駐 ISR が一度も走らない** → 画面静止。実 DOS なら制御は COMMAND.COM (IF=1 のプロンプト) に戻り、
VSYNC ごとに freeway の ISR が動き続ける。PMD 音楽 TSR の「IF=0 アイドルだと最初の1音だけ」と同型。

### 修正 (`native/dos_loader.c`、Wasm 再ビルド)
- `qb_dos_signal_tsr` の最上位 TSR ブランチ (親=シェルが居ない場合の idle) で **`CPU_FLAG |= I_FLAG`**
  を立て、halt loop 中も VSYNC/timer 等のハードウェア割り込みが常駐 ISR に届くようにした。
- worker tick は `exited` を見ず `run_frame` を回し続けるので、IF=1 さえ立てば常駐 ISR が VSYNC 毎に動く。
  `exited` の扱い・受動 TSR (mouse 等) の挙動・正常終了 (signal_exit) の halt loop (IF=0 のまま=凍結) は不変。
- 影響は「最上位プログラムが AH=31h/INT 27h で TSR」する経路のみ。EXEC 子 TSR (Ray RIN.COM・.bat の音源
  ドライバ) は親復帰の別経路で不変。

### 検証
- **freeway**: 画面静止 (フレームハッシュ 1 種) → **夜景/道路がアニメーション** (TSR 後フレームハッシュ
  15 種・PC が常駐 ISR 0x100:18xx で実行)。
- 新規回帰 `tools/tsr_vsync_test.js` (corpus、不在なら SKIP): freeway を TSR まで進めた後フレームが
  変化することを確認 (= 常駐 VSYNC ISR が IF=1 で動く)。
- `int27_tsr_test` (mouse 型 INT 27h 最上位 TSR) PASS 維持・batch/batscript/pmd/touhou/exe_maxalloc PASS。
- bio100 triage: ベースライン維持 (CRASH=0)。
- **ブラウザ実機 T3 確認済 (2026-06-27、ユーザー)** — 夜景/道路がアニメーション・カーソルキーで操舵を確認。


## [bound NE 実行ファイル (ぶろっくでポン等) の黒画面を根治 — staged EXE で e_maxalloc を honor] — 2026-06-27

### 背景 (ユーザー報告: brpn100.lzh が真っ黒・停止せず)
`brpn100.lzh` (ぶろっく で ポン、YONE 氏、1992) をドロップ→Run すると**画面が真っ黒のまま**
(クラッシュ・停止はしない) という報告。headless 調査で `brpn.exe` の正体が判明 = **bound NE
実行ファイル** (MZ スタブ + NE 本体、3 セグメント、リンカ 4.2)。MZ スタブが自身を高位へ退避し、
自分の EXE を開いて NE セグメントを実モードへロードする自前ローダ。`main()` (seg1:0x34ea) を
`call` した直後に `jmp far 0xb982:dc82` (= 未割当 VRAM、全 0xFF) へ暴走し #UD ループ → 黒画面。

### 真因 (コア HLE のメモリモデル乖離: staged EXE が e_maxalloc を無視)
NE ローダは読み込み用の一時バッファを `AH=48h` で確保するが、我々の `qb_dos_stage_exe` /
loader-start は **MZ ヘッダの `e_maxalloc` を無視**し `body + e_minalloc` paragraphs だけを
プログラムに割り当てていた (brpn は e_minalloc=0 なので本体 237 para のみ)。そのため空きアリーナが
**0x020D から**始まり、`AH=48h` が低位 `0x020E` を返す。この一時バッファ (0xFFF para = linear
0x20E0〜0x120D0) が **seg1 の最終ロード先 0x121 (linear 0x1210〜0xE000) と重なる**。
ローダの読み込みは「read 1 → seg1 を 0x121 へコピー → read 2 (seg3 の残り) を再び 0x020E へ読む」
順で、read 2 が seg1 最終領域 0x20E0〜0x4923 (= seg1 offset 0xED0〜0x3713) を **seg3 のデータで
上書き**。ここに `main()` (0x34ea) が含まれて消滅 → `call main` がデータへ飛んで暴走。

実 DOS は EXE に `body + clamp(e_maxalloc, e_minalloc, 空き)` paragraphs を割り当てる
(`e_maxalloc=0xFFFF` = ほぼ全 EXE の既定 → **全コンベンショナルメモリを占有**)。よってこの `AH=48h` は
実機では**失敗**し、ローダは衝突しない直接ロード経路を取る。我々が e_maxalloc を無視して小ブロックしか
与えていなかったのが乖離点。

### 修正 (`native/dos_loader.c`、Wasm 再ビルド)
- `qb_dos_stage_exe` が MZ `e_maxalloc` (offset 0x0C) をパースし `g_stage.exe_maxalloc` に保持。
- loader-start の EXE ブランチで alloc_base (空きアリーナ起点 = プログラム占有の末尾) を
  **`body + clamp(e_maxalloc, e_minalloc, 空き)`** で計算 (旧: `body + e_minalloc + 0x10`)。
  `e_maxalloc=0xFFFF` なら alloc_base=0xA000 = プログラムが全メモリを所有 → 自前ローダ型 EXE の
  `AH=48h` 一時バッファ要求は実機同様に失敗し衝突が消える。スタック頂点 (SS:SP) は必ず収める floor 維持。
- 標準 C cstartup は起動直後に `AH=4Ah` で self-shrink するので、その後の malloc/EXEC は解放された
  メモリで通常どおり動く (= 全メモリ所有でも回帰なし。EXEC は親 shrink 後にアリーナへ子をロード)。
- bound NE / 自前ローダ・自己展開型 EXE 全般に効く systemic な faithfulness 修正。

### 検証
- **brpn.exe**: 黒画面 (colors=1・cs=0xb982 VRAM #UD ループ) → **タイトル画面描画** (framebuffer
  100% 非黒・6 色フルスクリーン、CS=0x121 user code、brpn.chr ロード・BRPN.SC0 生成・キー入力待ち)。
- 新規回帰 `tools/exe_maxalloc_test.js` (4/4): 合成 EXE (e_maxalloc=0xFFFF) で「起動時は全メモリ所有
  → AH=48h 大確保が失敗」かつ「self-shrink 後の AH=48h は成功」を 1 本で確認 = faithful + 回帰なし。
- 全 headless テスト PASS (batch/batscript/exec_env/touhou 4/4/xms/vz/pmd/sft 他 30+本)。
- bio100 triage: **同一コードで本修正あり/なしを A/B 比較 → 完全一致 (ALIVE=21 RENDER=4 BOOT=3
  WAIT=2 EXIT=0 BUSY=1 CRASH=0、描画到達 25・動作確認 27/31)** = **回帰ゼロ**。bio100 の 31 本は
  直接 EXE か .bat (子は EXEC=本修正の対象外) で、本修正は brpn 等のトップレベル staged EXE のみに効く。
  (memory の 2026-06-09 baseline ALIVE20 からの差は本修正でなく以降の累積変更由来 = A/B で確認。)
- **ブラウザ実機 T3 確認済 (2026-06-27、ユーザー)** — brpn がタイトル画面まで表示・問題なし。


## [.M プレビューの曲差し替えで前曲の残響が冒頭に乗る件を根治] — 2026-06-27

### 背景 (ユーザー報告・JS のみ・Wasm 不変)
`.M` (PMD) を単体プレビューで次々に再生すると、**前の曲の演奏音がちょっとだけ残って次曲の冒頭が汚く**なる、
という報告。真因 = 「再起動なしの曲差し替え」(PMD86 常駐のまま PMP を再 EXEC して曲だけ差し替え) で、
**worker の SAB 音声リングに溜まった前曲のバッファ (最大 ~341ms) が破棄されず次曲の頭で鳴り出す** + 差し替え窓
(シェル wake → `PMP <曲>` ロードの間) に前曲が鳴り続ける分が乗ること。worker モード固有 (SAB リング) なので
headless では再現しない (ブラウザ実機の現象)。

### 修正 (`web/player/emu-worker.js` — Approach A「前曲を止めてから新曲をロード」)
- `musicPlay` 受信時、**2 曲目以降 (差し替え) だけ** ① リングをクリア (`writeIdx←readIdx` で前曲バッファを破棄)
  ② 差し替え窓を覆う数ブロック (~120ms 相当) を無音で埋める (`g_swapSilence`、`drainBlockToRing` が消費)。
- **初回再生 (`g_musicStarted=false`) はスキップ**しイントロを削らない。`reset` で `g_musicStarted` を倒すので
  新セッションの初曲も無音化しない。無音マスク中は `audioActive` を立てない (前曲の窓で計時開始しないため)。
- 通常再生・ゲーム実行は `g_swapSilence`/`g_musicStarted` が立たず従来と完全に同一 (drainBlockToRing は mute=false で不変)。
- ローカル経路 (?local, ScriptProcessorNode 直 pull) はリング backlog が無いので元から最小 (変更なし)。

## [ちびおと(86+ADPCM)を既定 ON 化 + 既定クロックを 27→20 に差し戻し] — 2026-06-27

### 背景 (JS のみ・Wasm 不変・ブラウザ実機で確認)
前項の FMP/ちびおと対応をユーザーが実機で試し、**FM・ADPCM・FMDSP すべて問題なし**と確認。
toggle 無しで ADPCM が鳴るよう **ちびおとを既定 ON 化**することにした。あわせて FMDSP で音が
わずかに詰まり、`qbDebug.multiple(20)` がちょうど良いとの実機判断を受け、**既定クロックを
27(≈66MHz)→20(≈49MHz) に差し戻し**た (2026-06-26 の引き上げを撤回。ちびおと既定 ON で
run_frame が少し重くなるぶん、20 の方が音の余裕がある)。

### 変更 (`web/player/bridge.js`)
- `forceChibi` の初期値 `false → true` (全ブートで SOUND_SW=0x14=86+ADPCM)。`qbDebug.chibioto(0)` で
  従来の素の 86 (0x04) に戻せる。0x14 はメイン status レジスタ読み (timer/busy=FM ドライバの主経路) を
  変えず、ADPCM 未使用なら無音ストリームを足すだけ = FM のみ曲は発音同一 (headless で実証済・bio100 回帰ゼロ)。
- `DEFAULT_MULTIPLE` `27 → 20`。autoClock の cur/OFF 戻り先/表示文字列も 20 基準に同期 (定数参照なので自動)。
- 関連コメント (リファレンス機種表・CLAUDE.md) を 20 / 既定 ON に更新。

## [FMP (Guu) 音楽ドライバ + 「ちびおと」(86+ADPCM) 対応 — FMDSP の code 7 を根治] — 2026-06-27

### 背景 (ユーザー報告: FMDSP.COM が exited code 7 で動かない)
FMP (Guu 氏の FM 音源ドライバ、KAJA の PMD と双璧) の定番ビジュアライザ **FMDSP** が起動できなかった。
headless triage で真因を確定: **FMDSP はドライバ常駐前提のビジュアライザで自身はドライバを持たない**。
FMP も PMD も常駐していないと `code 7` で終了する (FMDSP.DOC「対応音源ドライバ及び FMDSP が常駐確認/動作
制御する TSR」)。`FMP s` (サイレント常駐) を先に EXEC すると **code 7 が消え FMDSP が起動**。FMP は我々の
86 ボードを正しく認識した (`Found YM2608, Access I/O=0188h, Used INT5h(=IRQ12), Hooked INT d2h`) =
**ボード/IRQ 構成は既定のまま完全一致**で、音源側の作業は不要だった。`FMP s` → `PLAY *.opi` で FM 音楽が
実音再生 (headless audio peak ~15000) することも確認。

データ拡張子の対応 (FMC.DOC の表): `.mpi/.mvi/.mzi` = MML **ソース** (FMC コンパイラ入力)、
`.opi/.ovi/.ozi` = **コンパイル済み演奏形式**。`.opi`=ノーマル FM (現状の素の 86=0x04 で鳴る)、
`.ovi`=スピークボード(ADPCM)、`.ozi`=PPZ。**`.ovi` の ADPCM 声部を鳴らすには「ちびおと」が必要**。

### 実装 ①「ちびおと」= PC-9801-86 + ADPCM RAM のセッション限定有効化 (`native/bridge.c`/`bridge.h`)
- `np2kai_set_chibioto(on)` を新設。on で `np2cfg.SOUND_SW = SOUNDID_PC_9801_86_ADPCM (0x14)`、off で
  素の 86 (`0x04`)。SOUND_SW は `pccore_reset → pccore_set` で `pccore.sound` に読まれ `fmboard_reset` が
  ボードを再 bind するので、設定後の次 Run (reset) から反映 (`np2kai_set_pmd_irq` と同型)。
- **既定 OFF** (opt-in)。`0x14` は `board86_reset` で `OPNA_HAS_ADPCM` を立て `opna_readExtendedStatus` が
  ADPCM ステータスビットを混ぜる等 OPNA の実時間挙動を変える副作用があり、ADPCM 不要なタイトルに恒常的に
  課す利得がない。よって ADPCM が要るセッションだけ on にする (bridge.c が以前から予告していた方針)。
- JS: `qbDebug.chibioto(0|1)` トグル (local/worker 両モード)。`forceChibi` を runStaged の reset 前に
  `emu.setChibiOto()` で適用。FM のみ (.opi) には無影響 (headless で peak 15005/15005 = OFF/ON 同一を実証)。

### 実装 ② INT 21h の小ギャップ補完 (`native/dos_int21.c`)
- **AH=0Eh** (Select default drive): A:(=/run) 単一なのでドライブ切替は no-op、AL=論理ドライブ数(5)を返す。
- **AH=34h** (Get InDOS flag address): HLE では DOS 再入が無く常に 0。`QB_LOL_SEG` 未使用域に 0 バイトを
  置いて ES:BX で返す (直前 = critical-error flag も 0)。FMP/FMDSP 等が install 時に呼ぶ。

### 検証
- 新規 `tools/fmp_test.js` (games 不在で SKIP): `FMP s`→`PLAY .opi` で FM 発音、ちびおと OFF/ON で .opi が
  同一発音 (回帰なし)、ちびおと ON + `PLAY .ovi` で ADPCM 発音 = **3/3 PASS** (peak: opi 15005、ovi 27746)。
- 全回帰グリーン (touhou 4/0・batch 21/0・batscript 51/0・pmd 2/0・sft・wildcard)。bio100 triage 回帰なし
  (ALIVE21・描画到達25・動作確認27/31・**CRASH0/EXIT0**、ベースライン同等以上)。

## [既定 CPU クロックを 66MHz (multiple=27) に引き上げ] — 2026-06-26

### 背景 (JS のみ・Wasm 不変・ブラウザ実機で確認)
既定クロックは `multiple=20`(≈486DX2-50MHz)だったが、ZUN 推奨環境の **66MHz**(≈486DX2-66)に合わせて
`multiple=27`(27×2.4576MHz≈66.4MHz)を既定化。ユーザーがブラウザ実機で `qbDebug.multiple(27)` を試し、
東方等で音楽・テンポの破綻が無いことを確認した上での変更。

### 実装 (`web/player/bridge.js`)
- `DEFAULT_MULTIPLE = 27` を新設。起動時に一度だけ `emu.setClockMultiple(DEFAULT_MULTIPLE)` を呼ぶ。
  `np2kai_set_clock_multiple` は **`np2cfg.multiple` も書く**(`native/bridge.c`)ので、一度適用すれば
  以後の Run(reset)でも 66MHz が保持される(毎ブックフックもエンジン改変も不要)。
- `emu` 抽象に `setClockMultiple` を追加(local=cwrap 直叩き / worker=call 経由)。両モードで効く。
- autoClock の既定値(`cur`)・OFF 時の戻り先・表示文字列を `DEFAULT_MULTIPLE` 基準に更新。
  autoclock の floor=20 は「ON 時の安全下限」として維持(重い時はここまで自動で下げる)。
- 過去 2026-06-14 に「倍率↑は音楽もたつき」と判断し 20 既定にしたが、ユーザーの実機 A/B で 27 は
  問題無しと確認できたため引き上げ。autoclock を既定 OFF にする方針自体は維持。

## [ライセンス整合性の修正 — 配布バイナリから GPL を除去し permissive に整合] — 2026-06-26

### 背景 (指摘: msonrm/quubee Issue #1)
配布バイナリ(`np2kai_core.wasm`)が **GPL の DOSBox 由来 FPU** と **GPL 非互換の fmgen**(cisc 氏独自
ライセンス: フリーソフト配布限定・商用要許諾)を同時にリンクしており、どちらのライセンス条件も同時に
満たせない(配布不能)状態だった。CREDITS/LICENSE の「配布物全体は GPL」表記はそもそも実現不可能だった。

### 修正 (`native/CMakeLists.txt` + Wasm 再ビルド)
- FPU を **`fpemul_dosbox2.c`(GPLv2+) → `fpemul_softfloat3.cpp` + `softfloat3/*.c`(Berkeley SoftFloat 3e,
  BSD-3)** に差替(`SUPPORT_FPU_DOSBOX2` → `SUPPORT_FPU_SOFTFLOAT3`)。本家 NP21/W も rev.98 以降この構成。
- SoftFloat FPU は FPU/MMX 共有レジスタ状態(`FPU_STAT.mmxenable`)を要求するため **`USE_MMX` を追加**
  (副作用は MMX 命令が UD でなく実行されるようになるだけ・実害なし)。
- **fmgen は維持**(GPL が消えたので非互換問題は解消。QuuBee は無償配布なので fmgen の「フリーソフト配布」
  条件も満たす)。これで配布バイナリから GPL が消え、全体が寛容ライセンス(BSD/MIT/fmgen 独自)で整合。
- **検証**: 再ビルド OK、ヘッドレス回帰 33 本全 PASS、東方旧作 4/4 PASS、FreeDOS ブート(FPU 実動)完走、
  bio100 triage CRASH=0・描画到達 25/31(回帰なし)。FPU 差替の性能影響は A/B 実測で誤差レベル(変化なし)。
- `LICENSE`(GPLv2 全文 → permissive 集合体の概要・GPLv2 全文は `licenses/GPL-2.0.txt` へ退避)・
  `LICENSE-MIT`(MIT 単独化)・`CREDITS.md`・`README.md`・`docs/structure.md`・`CLAUDE.md`・独自コードの
  SPDX ヘッダ 6 本(`MIT` 単独)を改訂。

### あわせて: 同梱アセットの帰属を公開ビルドに同伴 (著作権クリーンの詰め)
- `font.bmp`(修正BSD)等の構成フォント個別ライセンスを `licenses/fonts/` に収録、SF2 ライセンス全文を
  `licenses/soundfont-GeneralUser-GS-LICENSE.txt` に。`tools/deploy.sh` が `CREDITS.md` + `licenses/` を
  `dist/` に同梱(BSD のバイナリ再配布条項を満たす)。歓迎パネルに `CREDITS.md` リンクを追加。
- PMD 同梱バイナリの再現性を担保(ソースを commit に pin・SHA-256 記録・再ビルドで byte 一致を確認)。
- 公開ドキュメントの市販タイトル名(プリンセスメーカー/ロードモナーク)を汎用表現に置換。

## [画像/音楽 (.MAG/.PI/.M) を単体で開けるように — 閲覧専用形式の非破壊オープン] — 2026-06-25

### 背景と方針 (JS のみ・Wasm 不変・実機確認はユーザーに委任)
プレビュー対象 (画像 .MAG/.PI・音楽 .M) は、これまで **＋Add 限定** (しかも ASCII 8.3 名・要ロード済み)
でしか単体受け入れできず、Open / ドラッグ&ドロップでは `Unsupported file` で弾いていた。CG 1 枚や曲 1 個を
サッと見る/聴くのに書庫が要るのは惜しいので、**実行されない閲覧専用形式は単体でも開ける**ようにした。

### 設計 — 閲覧専用形式は「非破壊オープン」
`isPreviewOnlyName = isImageName || isMusicName` (画像 + 音楽。テキスト/readme は対象外 = ユーザー判断で
書庫経由のまま)。これらは実行されないので束 (ゲーム) を壊さない、を軸に:
- **D&D / Open / ＋Add のどれでも単体受け入れ**。`!append` でも `closeBundle` しない — 誤って画像を
  落としても前のゲーム/書庫が消えない。束が空なら新規 1 個・ロード済みなら重ねる (常に非破壊で追加)。
- /run 名は SJIS 生バイトの latin1 写像が正準形 (書庫展開名と同形) なので `encodeSjis` で SJIS 化 →
  **日本語名の CG もそのまま開ける** (SJIS 表現不能名のみ弾く)。従来の ＋Add 単体 (ASCII 8.3) は Save 往復
  対称性が目的なので別経路で維持。
- 開いたら種別に応じて `openImage` / `openMusic` を自動で開く (1 個落とす → 即表示/試聴)。
- Open ピッカーの `accept` に `.mag,.pi,.m` を追加 (一覧で選びやすく)。**実行形式 (.com/.exe) / 書庫の
  D&D は従来どおり「新規」(束を閉じる)**。状態機械上 Open ボタンは空状態専用なので「ロード中に Open」は
  発生しない (ロード中の追加は D&D / ＋Add 経由)。

### 検証
`node --check web/player/bridge.js` PASS、既存 JS テスト回帰ゼロ。ファイラの DOM クロージャ内コードのため
ヘッドレス回帰の対象外。**ブラウザ実機確認はユーザーに委任** (各経路の単体オープン・非破壊・自動プレビュー)。

## [PI (Pi 形式) 画像のプレビューに対応 — MAG と並ぶ PC-98 同人 CG の 2 大形式] — 2026-06-25

### 背景 (JS のみ・Wasm 不変・ブラウザ実機確認済)
PC-98 のフリーソフト/同人 CG 文化で標準的に流通した画像形式は **MAG (MAKI02)** と **Pi** の 2 大巨頭。
MAG は対応済み (`web/player/magimage.js`) だったので、次点の Pi を追加してカバー率を伸ばす。Pi 形式は
柳沢明氏が考案 (X68 版 Pi.r が原典)、PC-98 用ローダ/セーバは電脳科学研究所/BERO (石尾孝弘氏) による。
ライセンスは MAG 以上にクリーン — ドキュメントに「資料が完全に公開」「転載・使用は承認不要で自由」
「組み込みのソース変更も可」「営利目的も可」と明記され、唯一の条件が「Pi を使う旨をどこかに一言書く」。

### 精読で確定したフォーマット (組み込み用ローダ pi24.lzh の piloadc.asm をリファレンスに参照・逐語移植せず)
- ヘッダ: `"Pi"` + コメント(`0x1A` 終端) + **追加情報(`0x00` 終端、機種名等)** + palflag(1) + aspect(2,LE)
  + planes(1, 4=16色) + machine(4) + ext_size(2,**BE**) + ext data + width(2,**BE**) + height(2,**BE**)
  + パレット(16×3=48B, **R,G,B 順・各成分は上位ニブルが値 0-15**) + 圧縮ストリーム。
  **ext_size/width/height は BE、palflag/aspect は LE の混在**。`0x1A` の後にもう一段 `0x00` 終端領域がある。
- 圧縮: 出力は 1 バイト 1 px(色番号を上位ニブル)・2px=1word 単位。各 word は**位置予測コピー**
  (直前word `-2`/2つ左 `-4`/真上 `-W`/2つ上 `-2W`/右上 `-W+1`/左上 `-W-1`、予測位置が前回と一致するかで分岐)
  か**新規色読み**。コピー長は Elias-γ 風の可変長。色は「**直前色をコンテキストにした MTF カラーリスト
  + rank のハフマン符号**」(rank 0/1=2bit、2-3=3bit、4-7=5bit、8-15=6bit)。
- VRAM プレーン変換 (gtrans) はブラウザでは不要 → リングバッファをやめ、**上に番兵 2 行を置いたフルフレーム
  展開**に単純化 (真上/2つ上参照がそのまま効く)。

### 実装
- `web/player/piimage.js` 新規 — 自前 Pi デコーダ (`QBPi.decode`、`magimage.js` と同じ返り値型
  `{width,height,scaleY,rgba,comment,colors,consumed}`)。画像ファイルも第三者ローダのバイナリ/ソースも非同梱。
- `web/player/bridge.js` — `isImageName` を `/\.(mag|pi)$/i` に拡張 + `openImage` を**シグネチャ自動判別**
  (`QBPi.isPi` ? Pi : MAG、拡張子でなく中身で出し分け)。アイコン `▨`・コメント表示・`⛶ View` 別窓モーダルは流用。
- `web/index.html` — `piimage.js` を読み込み。
- `CREDITS.md` — Pi 形式の項を追加 (ライセンス条件「一言書く」を充足)。

### 検証
**同一画像の Pi 版と MAG 版がペアで入った書庫 (C165_206.LZH、版権物につき非コミット) で色番号をピクセル突合**。
MAG は 8bit パレット・Pi は 4bit パレットなので RGB 生値は一致しないが、各成分を上位ニブル (= 元の色番号) に
量子化すると **c165/c206 とも全 256000px が MAG と完全一致** = 展開・パレット順・寸法すべて正しいことの強い証拠
(MAG/Pi は別アルゴリズム)。回帰 `tools/pi_test.js` (素材不在で SKIP)。既存 JS テスト (zip/lzh/batscript/pmd_meta)
回帰ゼロ。**ブラウザ実機で `.pi` プレビュー・拡大モーダル・MAG との見比べを確認済 (2026-06-25、ユーザー)**。
次候補 = PIC (Pi の前身)・GIF/BMP (ブラウザネイティブで安い)。

## [＋Add がいま見ているフォルダ (currentDir) に展開 — サブディレクトリ起動ゲームのセーブ往復が成立] — 2026-06-25

### 背景と動機 (JS のみ・Wasm 不変・ブラウザ実機確認済)
ユーザー指摘: ファイラの **＋Add** は、サブフォルダに移動した状態でも常にルート (`/run` 直下) に
展開していた。これがサブディレクトリ起動ゲームの**セーブ往復**を壊していた — Super Depth のように
本体が `DEPTH/depth.exe` にあるゲームは CWD=`DEPTH/` でセーブを `DEPTH/SAVE.DAT` に書くが、Save
ボタンは `baseName()` で `SAVE.DAT` としてダウンロードし、再 ＋Add するとルート `/run/SAVE.DAT` に
落ちる → ゲームは CWD=`DEPTH/` で探すので見つからず往復不成立だった (ルート直下常駐の Canvas-98
だけ偶然成り立っていた)。「わざわざサブフォルダへ移動して Add する人はそこへ置きたいはず」という
判断 (ユーザー) で、**＋Add はいま見ているフォルダに展開する**に統一した。

### 修正 — destDir を 1 度確定し全展開経路に通す (`web/player/bridge.js`)
- `openDropped(file, append)` 冒頭で `const destDir = append ? currentDir : ''` を確定。＋Add は
  `currentDir` 配下、新規ドロップ/オープンは束を閉じてルート (`closeBundle` が `currentDir=''`)。
- 4 経路すべてに `destDir` を前置: ① 書庫 `extractArchiveToFs(file, true, destDir)` ② ディスク
  イメージ `writeEntriesToRun(res.files, destDir)` ③ COM/EXE `rel = destDir + file.name` ④ 単体
  ファイルは配置も case 比較も `destDir + file.name` 基準 (サブフォルダ内の同名セーブを上書き)。
- ヘルパー `writeEntriesToRun(entries, destDir='')` / `extractArchiveToFs(file, append, destDir='')`
  にデフォルト引数を追加。**ルート (`destDir=''`) では全経路が従来と完全一致 = 回帰ゼロ**。
  `mergeEntries` はフルパスキーの last-wins なので `DEPTH/SAVE.DAT` と root の `SAVE.DAT` は非衝突。
  `emu.writeRun` が親ディレクトリを mkdir -p するので追加配線は不要。
- 副次: **＋Add 時に `currentDir=''` へ戻していた旧挙動を廃止**。Add 後もそのフォルダに留まるので
  追加分がその場の一覧に現れて分かりやすい (新規ドロップは従来どおりルート表示へ)。
- **書庫も `currentDir` 配下に展開する** (ユーザー判断)。`DEPTH/` を開いた状態で中身が `DEPTH/foo` の
  パッチ書庫を重ねると `DEPTH/DEPTH/foo` とネストするが、これは展開先を選んだ本人の責任とし、将来の
  ファイル操作 (ディレクトリ/ファイルのコピペ等) で救済する方針。

### 検証
`node --check web/player/bridge.js` PASS。ブラウザ実機で確認済 (2026-06-25、ユーザー「問題なし」) —
サブフォルダを開いた状態の ＋Add (単体ファイル/書庫/COM・EXE) がそのフォルダ配下に着地・その場の
一覧に出現、ルート表示の新規ドロップは従来どおり。ファイラの DOM クロージャ内コードのためヘッドレス
回帰の対象外 (既存 `tools/*_test.js` は C/Wasm の DOS 層が対象)。

## [INT 27h (旧式 TSR) を実装し Microsoft マウスドライバ mouse.com の「停止」を根治] — 2026-06-25

### 症状と真因
ユーザー報告: Vector で公式配布されている Microsoft マウスドライバ `mouse.com` (Mouse Driver
Version 7.06、QuickBasic 等に同梱) を Run すると「Mouse driver installed」のバナーを出した後に**停止**
(画面が固まる)。ヘッドレス診断で INT 21h 全コールをトレースし、逆アセンブル (`ndisasm`) と突合した結果、
真因は **HLE-DOS が INT 27h (Terminate and Stay Resident、DOS 1.x 旧式 TSR) を未実装**だったこと。
mouse.com の正規インストール経路 (0x2331-0x2335) は

```
2331  mov dx,[0x2105]   ; 常駐サイズ (byte)
2335  int 0x27          ; ★ TSR で常駐
2337  call 0x2341       ; ↓ 本来到達しない
233A  mov ah,0x4c; int 21  ; 通常終了 (プログラムを解放)
```

と、INT 33h ベクタを自分のセグメント (0100:0B84) へ張った直後に `int 27h` で常駐する。我々は INT 27h を
**未使用 INT 用の裸 IRET スタブ**に向けていたため、`int 27h` が素通りして直下の `AH=4Ch 通常終了`に
フォールスルー → DOS がプログラム (= INT 33h ハンドラの実体) を解放 → **INT 33h ベクタがダングリング**。
後続ゲームが INT 33h を呼ぶと解放/再利用済みメモリへ飛んで暴走するのが「停止」の正体だった。

### 修正 — INT 27h を AH=31h と同じ TSR 機構へ結線 (native + Wasm)
- **トランポリン `QB_TRAMP_INT27` (F000:EEB0) を新設** (`native/dos_loader.h`)。`qb_dos_install_trampolines`
  で NOP+IRET を設置し、loader-start の IVT 構築で `IVT[0x27] → F000:EEB0` に上書き (未使用 INT ループで
  一旦 IRET パッドにされた分を INT 29h/DCh と同じ作法で差し替え)。`bios.c` の `biosfunc()` に
  `case 0xFEEB0: return qb_dos_int27_hook()` を追加 (patch 01 を再生成)。
- **`qb_dos_int27_hook()`** (`native/dos_loader.c`): INT 27h は DX = PSP 先頭からの常駐**バイト数**
  (CS=PSP 前提)・終了コード 0 固定なので、`(DX+15)>>4` で paragraph に丸めて既存の
  `qb_dos_signal_tsr()` へ委譲 (AH=31h と同一機構)。signal_tsr が CPU を親 (EXEC 子なら) / halt loop
  (最上位なら) へリダイレクトするのでトランポリンの IRET は踏まれない。
- 非対象プログラムは従来どおり (INT 27h を呼ばなければ no-op) で**ゼロ回帰**。

### 検証
- **新規回帰 `tools/int27_tsr_test.js`** (自己完結の合成 COM・再配布物に非依存): `int 27h` の直後に
  フォールスルー検出マーカを書く COM を走らせ、「マーカが書かれない = TSR で常駐し AH=4Ch に落ちない」
  ことを判定。PASS (ran=0x11 / fallThrough=0x00)。
- **end-to-end `tools/mouse_chain_probe.js`** (mouse.com 不在なら SKIP): シェル列 `MOUSE.COM`→INT 33h
  プローブ COM を 1 セッションで EXEC。mouse.com が `TSR keep=528 para (常駐)` で常駐し、後続 COM が
  **INT 33h AX=0 (reset) に AX=0xFFFF (= マウス在り) を受け取って完走** (暴走なし)。常駐ドライバの
  INT 33h ハンドラが正しく応答することを確認。
- 既存回帰ゼロ: `exec_env_test` PASS / `batch_test` 21-0 / `batscript_test` 51-0 / `touhou_test` 4-0 /
  `sft_test` PASS / `pmd_test` 2-0 / `vz_test` PASS。**bio100 triage: CRASH=0・EXIT=0 維持** (ALIVE=21、
  従来 20 から退行なし)。
- **ブラウザ実機 T3 確認待ち** (mouse.com + INT 33h 使用ゲームでの実マウス動作)。INT 27h の TSR と
  INT 33h 応答までは確認済み。実マウス移動は OPNA タイマ割り込み + 8255 読みの実時間挙動に依存するため
  ブラウザ確認が必要。詳細 docs/dos_hle_gaps.md / [[feedback_dos_exec_launcher]]。

## [ブート時のメモリカウント (BIOS POST) をスキップ + コードレビュー修正 5 件] — 2026-06-24

### ブート時の ITF (BIOS POST) を既定スキップ — `np2cfg.ITF_WORK = 0` (native + Wasm)
音楽 Run のたびに目に付く「メモリカウント (Memory xxxxx KB のカウントアップ)」と起動ピポ音は、
PC-98 BIOS の **ITF ROM POST** が出していたもの。NP2kai の `bios_itfcall` (`core/np2kai/bios/bios.c:702`)
は `ITF_WORK` の値に関係なく**必須の初期化 (memclear / vectorset / bios0x09_init / reinitbyswitch /
bios0x18_0c) を先に走らせ**、`ITF_WORK=0` のときだけ ITF ROM への far call を踏まず MSW 既定を入れて返す。
我々は自己起動ディスク (loader.d88) でブートし NEC BIOS のブートストラップに依存しないので **POST 本体は
不要** → `native/bridge.c` の create config で `np2cfg.ITF_WORK = 0` に設定。
- **音楽 Run・ゲーム Run とも起動が即座になる** (実機ノスタルジーより「書庫ドロップ→即プレイ」を優先 =
  「エミュレータでなくプレイヤー」のコンセプト [[project_concept_v3]] に合致)。
- **トグルを用意**: 実機 POST を見たい層向けに `np2kai_set_itf_post(int on)` (= **`qbDebug.itfpost(1)`**) で
  復活、`itfpost(0)` で既定スキップに戻す (次 Run/reset から反映)。ローカル/worker 両モードに配線。
- 検証: ブートを実走する `touhou_test` 4/4・`pmd_session_test` 3/3・`batch_test` 21/0 PASS。
  **bio100 triage 回帰ゼロ (むしろ +1)**: 描画到達 25/31・動作確認 27/31・CRASH=0・EXIT=0 (従来 24/26)。
  ブラウザ実機確認済 (ユーザー「すんごく速くなりました」)。詳細 [[reference_np2kai_post_memcheck]]。

### コードレビュー修正 5 件 (現状コードのざっと点検で見つけた downside なしの小修正)
- **worker モードの音声ピーク判定が左チャンネルのみ** (`emu-worker.js`): ローカル経路と同じ
  `Math.max(|l|,|r|)` に。完全右パンの曲で `audioActive` が立たず音楽プレイヤーの計時が 0:00 で
  止まる非対称を解消 (worker は既定モード)。
- **worker モードでアセット二重 fetch** (`bridge.js`): font.bmp / リズム WAV 6 本 / boot.d88 の fetch を
  `!QB_USE_WORKER` でガード (後段 `makeWorkerEmu` が worker FS へ取り直すため二重だった)。
- **worker の audio-resume リスナーが外れない** (`bridge.js`): resume 成功後に self-remove (ローカルと統一)。
- **`stage_name` の大文字化が DBCS 非対応** (`dos_loader.c`): basename スキャンは DBCS-aware なのに
  コピー兼大文字化ループがバイト単位で、SJIS トレイル `0x61-0x7A` を誤大文字化していた。兄弟の
  `stage_dir` と同じイディオム (SJIS ペアは verbatim) に統一。
- **EXEC ネスト過多を正直に失敗** (`dos_loader.c` + `dos_int21.c`): 上限 (8) 到達時に WARN だけ出して
  子を走らせ、子終了で別 EXEC の frame を pop して誤った CS/IP/PSP を復元していた。確保前に `return -11`
  で弾く (CF=1/AX=8) よう変更 → 子ブロック/env リークも誤復元もゼロ。リーク懸念のあった in-place の
  if/else 分岐も削除 ([[feedback_hle_honest_failure]] の原則)。corpus では未到達のため実害は元々なし。
- 回帰: `exec_env` / `subdir_cwd` 6/0 / `subdir_bat_argv0` 4/0 / `vz` / `vz_cursor` / `jed_cursor` /
  `sft` / `wildcard_find` / `sgr` 含む全テスト PASS、bio100 triage 一致。

## [JED のカーソルキーを根治 — INT DCh の 1 キー単位 setkey に対応] — 2026-06-24

ユーザー報告: `games/mem_test/jed194n.lzh` (テキストエディタ JED 1.94、H.Orikawa 氏) で JED.CFG を
開くと**カーソルキーで編集位置が動かない** (文字入力は 4 行目あたりに出るが矢印キーで移動できない)。
**native + Wasm 再ビルド**。テキストエディタ互換クラス ([[project_text_editor_class]]) の宿題
「残=JED 別機構」を消化。

### 真因 = INT DCh setkey の「1 キー単位 API」を未対応だった
JED.EXE を逆アセンブルして確定 (推測でなく実機契約を読む):
- JED のキー読みは **INT 21h AH=06h (DL=FF 非ブロッキング) → AL=0xFF なら拡張キーと判断し AH=07h で
  2 バイト目 (scan) を読む** という 0xFF プレフィックス方式。
- そのため起動時に **INT DCh の 1 キー単位 setkey (`CL=0Dh`, `AX=key# 1..31`, `DS:DX=発行文字列`)** を
  31 回呼び、各ソフトキーに `FF <scancode> 00` を割り当てる (↑=key#25 に "FF 3A"、←=26 "FF 3B"、
  →=27 "FF 3C"、↓=28 "FF 3D")。コードはちょうどそのキーの PC-98 scan コード。
- 一方 **VZ Editor は「全体一括」setkey (`CL=0Dh`, `AX=0`, `DS:DX=テーブル全体 386byte`)** を使う。
- 旧 `qb_dos_intdc_hook` は AX=0 前提で「渡された linear をそのまま `g_fkeytbl_lin` に保持」していた。
  JED の 1 キー単位呼び出しは**使い捨ての 2 byte バッファ** (`095C:0C40`) を渡すので、ループ後
  `g_fkeytbl_lin` がそのゴミバッファを指し、`softkey_fill` が編集キースロット (+320) のつもりで
  範囲外を読み → カーソルキーが char=0x00 のまま発行文字列に翻訳されず死んでいた。
  (実機 BIOS は 1 つの標準テーブルを両 API で読み書きするのに、我々は AX=0 経路しか持っていなかった)

### 修正 (`native/dos_int21.c`)
- **C 側に正準テーブル `g_keytbl[386]` (KTBLSZ レイアウト) を持ち、両 API で populate**:
  - `CL=0Dh, AX=0`: テーブルを丸ごと `g_keytbl` へ (VZ、従来と同等)。
  - `CL=0Dh, AX=key#`: `keynum_issue_slot()` で key# → スロットオフセットに写し、発行文字列だけ書込み
    (1..20 = fkey/SHIFT-fkey スロット +6、21..31 = 編集キー 320+(n-21)*6 — `softkey_fill` の
    scan→オフセットと一致)。
  - `CL=0Ch` get も AX=0/key# 両対応。
- `softkey_fill` は `g_keytbl` (正準コピー) を読む。install 判定は `g_keytbl_set` (未 install =
  従来どおり char をそのまま返す → **非エディタはゼロ回帰**)。Run 毎に `qb_dos_tty_reset` でクリア。

### 検証 / 回帰
- **JED の ↑↓←→ が編集位置を動かすことを headless で確認** (ステータス行 "行:桁" が
  1:1→DOWN 2:1→3:1→RIGHT 3:2→UP 2:2→LEFT 2:1)。恒久回帰 `tools/jed_cursor_test.js`
  (jed194n.lzh が無ければ SKIP = 再配布不可・local-only)。
- 全回帰 PASS: `vz_cursor_test` (VZ の全体一括 setkey が無傷) / `vz_test` (Illegal mode 不発) /
  `batch_test` 21/0 / `touhou_test` 4/4 / `exec_env` / `sft` / `pmd` 2/0 / `wildcard_find` / `sgr` /
  `ime_inject`。**bio100 triage ベースライン一致** (ALIVE20/RENDER4/BOOT4/WAIT2/EXIT0/CRASH0、
  描画到達 24/動作確認 26)。
- **ブラウザ実機 T3 確認済 (2026-06-24、ユーザー)**: jed194n.lzh をドロップ→JED.CFG を開き、カーソルキーで
  カーソル位置表示 (行:桁) とカーソル行の下線が移動することを確認。

### 残: 点滅カーソルが左上に居座る (別系統・今回未修正)
ユーザー報告のもう 1 点「カーソルらしきものが最上行の左端で点滅・本来は 4 行目」を調査した結果、
**JED は GDC テキストハードウェアカーソルを表示 (INT 18h AH=11h) するが位置を一切設定しない** ことが判明
(逆アセンブル全数走査で `INT 18h AH=13h` も GDC `CSRW` 直書きも皆無、画面描画は text VRAM 直書き・
tty 出力ゼロ)。`gdc.m.para` を直読みすると CSRFORM=0x8F (表示 ON)・EAD=0 (row0col0) のままで、
カーソルキーで論理カーソルを動かしても EAD は動かない。**JED が自分の編集位置を BIOS/GDC に伝えないため、
HLE 側からはハードウェアカーソルを正しい位置へ置けない**。tty 出力にカーソルを追従させる案も試したが
JED は tty を使わず無効と判明 (撤回)。**JED はエディタ面に自前カーソルを描かない** (編集セルの属性は
トグルしない=ソフトカーソル無し。ユーザー指摘どおり JED.CFG にカーソル色定義が無いのと整合) ので唯一の
カーソルはハードウェアカーソルだが、JED は GDC に CCHAR (形状) しか送らず CSRW (位置) を一切送らない。
**JED 1.94 のバイナリにはカーソル位置設定コードが存在しない**ため実機でも同じはず (ユーザーは行下線+
桁ゲージ+"行:桁" で位置判別)。最終確認は実機/参照エミュ突合。

## [VZ の 20/25 行判定用 CON ワークエリア 0:0713h (dosscrn_25) を初期化] — 2026-06-24

PC-98 版 VZ Editor の「ファンクションキー表示を出せるか」「30 行対応と一緒にやるべきか」の調査
(VZ ソース vcraftjp/VZEditor を精読) の副産物として、CON ワークエリアの**実在する取りこぼし**を 1 点是正。
**native + Wasm 再ビルド**。

調査の結論 (fkey 表示そのものは別件・今回は未着手):
- **VZ 本体の fkey ラベルは「一時表示」専用**だった。描画関数 `dispkeymode` (DISP.ASM) の呼び出し元は
  `getalpha` (KEY.ASM、`^Q`/`^K` 等コマンドプレフィックスのキー待ち) と `domacro` 系 (MACRO.ASM、マクロ
  入力待ち) の計 7 箇所で、**すべてキー待ちプロンプト中だけ**描いて受信後 `clrkeymode` で消す。よって
  **通常の編集画面で底行 (row 24) が空なのは VZ の正しい挙動**で、バグではない。headless で `^Q`/`^K` を
  注入すると row 24 に `^Q`/`^K` が出ることを確認 = **VZ の底行描画は我々の既存 VRAM 経路で正しく表示される**
  (描画機構は壊れていない)。
- 常時表示 (SHIFT で裏に切り替わる F·1…F·10 行) は **`EZKEY.COM` という別の常駐 TSR** が出すもので
  (配布物 `VZ-PC98/EZKEY.COM`、INT 09h フック)、VZ 本体は出さない。実機でも EZKEY を常駐させない限り
  VZ 単体では常時 strip は出ない (これは将来の別タスク候補)。
- VZ が出す ESC シーケンスは `ESC[>3h`(20 行)/`>3l`(25 行)/`>3n`(31 行) の 3 つだけで、未対応は
  `>3n` のみ・しかもハイレゾ機 (30BIOS) のときしか送らない → fkey 表示とは無関係。

是正した実在ギャップ = **CON ワークエリア 0:0713h (dosscrn_25) を一切セットしていなかった**。VZ の
`check_20` (SCRN98.ASM) はここを `tstb` で読み、`dosheight` が行高を `lineh=15` (25 行) か `19` (20 行)
で選ぶ。非ゼロ=25 行・ゼロ=20 行。我々は 0:0711/0712/071D は埋めていたが 0:0713 は未初期化 (=0) のままで、
既定の 25 行モードでも VZ に **20 行と誤認**され縦のラスタ/カーソル計算がずれていた (マニュアル FAQ
「ファイラに戻ると画面下部にゴミ」と同系統)。今回 fkey 表示はブロックしていない (編集中は VZ の sysmode が
SYS_DOS でなくスキップ条件が発火しないため) が、行高の正確性に効く軽微な是正。

修正 (`native/dos_int21.c`):
- `tty_sync_conarea` に `mem[0x713] = g_tty_lines20 ? 0 : 1` を追加 (既定 25 行=1、`ESC[>3h` で 20 行=0)。
  `qb_dos_tty_reset` が毎ブート `tty_sync_conarea` を呼ぶので起動時 (=1) に確定。VZ は nonzero テストのみ
  なので 25 行=1 で足りる。

回帰 = `tools/vz_cursor_test.js` に「起動後 0:0713 が非ゼロ」のアサーションを追加。`vz_test`/`vz_cursor_test`
PASS、`sgr_test`/`touhou_test` (4/4) PASS、bio100 triage ベースライン一致 (ALIVE20/RENDER4/BOOT4/WAIT2/
EXIT0/CRASH0・描画到達 24/動作確認 26)。0:0713 は起動後 0→1 を確認。

## [サブディレクトリ起動 .bat (cd + 本体) で子の argv[0] にサブディレクトリを含める] — 2026-06-23

ユーザー報告: サブディレクトリ内の `depth.exe` を**直接 Run すると動く**ようになった (2026-06-22 の案A 修正)
ものの、ルートに自作した `depth.bat`:

```
cd depth
depth
```

を Run すると**エラーになる**。**native + Wasm 再ビルド**。

真因 = **EXEC 子の argv[0] にサブディレクトリが入らない**。`.bat` の `cd depth` + `depth` はミニ
COMMAND.COM が `\depth\depth.exe` を `AH=4Bh` EXEC する経路に入る。その子の per-child env を作る
`build_child_env` が **basename (`depth.exe`) しか受け取っていなかった**ため、argv[0] が
`A:\DEPTH.EXE` (サブディレクトリ欠落) になっていた。Super Depth の `depth.exe` は **argv[0] の
最後の `\` でデータディレクトリを切り出す** (CHANGELOG 既出・`build_env` のコメントにも明記) ので、
`A:\` を見てデータを探し当てられず破綻していた。直接 Run (`build_env` 経路) は `g_stage.dir` 込みで
argv[0]=`A:\DEPTH\DEPTH.EXE` を作るので動く、という非対称が症状の核心。`cd depth` 自体は成立しており
(論理カレント `g_cwd`=depth)、**相対パスでデータを開くゲームなら .bat でも元から動いていた** — argv[0]
依存のゲームだけが踏む地雷だった。

修正 (`native/dos_int21.c` / `dos_loader.c` / `dos_loader.h`):
- EXEC ハンドラ (`int21_4b`) が argv[0] 用に **/run 相対フルパス**を `read_dos_rel(DS:DX)` で取得して
  `qb_dos_exec_load` へ渡す。`read_dos_rel` は drive 除去・cwd 前置・先頭 `\` 除去済みの正準形を返すので、
  SHELL が EXEC した `\depth\depth.exe` → `depth/depth.exe`、cwd=GAME で相対 `CHILD.EXE` を EXEC →
  `GAME/CHILD.EXE` と、サブディレクトリ込みの正しい argv[0] 元になる。
- `qb_dos_exec_load` に `child_path` 引数を追加 (argv[0] 用フルパス)。**SFT note 用の `child_name`
  (basename) は別途維持** — `qb_dos_sft_note_load` は pmd86 install-check の 8.3 名照合に basename を要求するため
  (TH03 夢時空が依存)。`child_path` が空なら `child_name` にフォールバック。
- `build_child_env` が `child_path` を受け、`A:\[SUB\DIR\]NAME` (大文字・`/`→`\`) で argv[0] を組む
  (直接起動の `build_env` と同じ書式)。argv[0] バッファを 32→192 byte に拡張。

ルート直下の EXEC 子は `read_dos_rel` がスラッシュ無しの basename を返すので argv[0]=`A:\NAME` のまま
(余計なサブディレクトリは付かない) = **既存の .bat→exe+drv ランチャ群 (ザルバール / Ray / 東方 / MKD /
POLA / ROLL / SSP / TW212 等) はゼロ回帰**。回帰 = `tools/subdir_bat_argv0_test.js` 新設 (本番経路
batscript.js→serialize→stage_batch を通し、Case A=サブディレクトリ本体で argv[0] にサブディレクトリ込み・
相対 open 成功 / Case B=ルート本体で余計な subdir 無しを確認、4/4) + `tools/exec_env_test.js` (root argv[0]
回帰なし) + `tools/subdir_cwd_test.js` 6/0 + `tools/batch_test.js` 21/0 + `tools/touhou_test.js` 4/0 +
`tools/sft_test.js` PASS + bio100 triage **ALIVE20/RENDER4/BOOT4/WAIT2/EXIT0/CRASH0・描画到達24/動作確認26**
(ベースライン一致)。**ブラウザ実機確認済 (2026-06-23、ユーザー)** — ルートの depth.bat (`cd depth` / `depth`)
が Run で起動。

**追補 (再発防止リファクタ)**: 上記バグの正体は **argv[0] 整形ロジックが `build_env` (最上位プログラム) と
`build_child_env` (EXEC 子) で別々に書かれていてドリフトした**こと (2026-06-22 に `build_env` 側だけ
サブディレクトリ対応を入れ、子側が取り残された) だったので、整形を共有ヘルパ `format_argv0(rel, out, cap)`
に集約した (`native/dos_loader.c`)。両関数とも /run 相対パスを組んで同ヘルパへ委譲する形に統一。振る舞いは
不変 (`g_stage.name` は `stage_name` で大文字化済み = 再大文字化は no-op、出力は従来同一) で、回帰テスト
全 PASS のまま「同種バグの再発」を構造的に塞いだ。詳細 [[feedback_dos_env_argv0]]
## [空の IME 入力欄でカーソル/編集キーをゲストへ透過 (空欄 = 透明なキーボード窓)] — 2026-06-23

ユーザー案: 「下部のテキスト入力欄が**有効・フォーカス中・空**のときだけ、カーソルキーと
BackSpace/Delete の押下をそのままエミュレータへ透過したら気持ちよくないか?」を実装。
**JS のみ (Wasm 不変・次回ロードで反映)**。

着想がきれいで、空欄では矢印/BS/DEL は欄内編集として **no-op** (カーソルは先頭で動かず、消すものも
無い) なので、透過させても「打って送る」コア機能を一切壊さない。結果、**入力欄を構えたまま** メニュー
移動やエディタ (VZ/みゅあっぷ) のカーソル操作ができる = 「空の IME バー = エミュレートされたキーボードへの
透明な窓」という一貫したメンタルモデル。文字が入っていれば従来どおり欄内編集を優先する。

実装 (`web/player/bridge.js`):
- `IME_PASSTHROUGH_KEYS` = 矢印4 + Backspace + Delete + **Enter + Home + PageUp + PageDown + Insert + Tab**
  (どれも空の単一行欄では no-op、PC-98 マッピング既存 = ARROW/BS/DEL/HOMECLR/ROLLUP/ROLLDOWN/INS/Enter/Tab)。
  `Escape` (blur) は空欄でも副作用があるため**意図的に除外**。
- グローバル `keydown`: `imePassThrough(e)` = `e.target.id==='ime-input' && value==='' && !e.isComposing &&
  IME_PASSTHROUGH_KEYS.has(e.code)` のとき `inField` ガードを抜けて `emu.keyDown(NKEY)` へ。
  透過キーは欄の既定動作を `preventDefault` で抑止 (BS/DEL は KEY_PREVENT_DEFAULT 外なので追加で抑止)。
- グローバル `keyup`: `if (inField(e) && !pressed.has(e.code)) return;` に変更。**透過したキーは `pressed` に
  入っているので keyup も透過 = keydown の透過と過不足なく一致**し、押しっぱなしの取り残しが起きない。
- **Enter 経路を統合**: 従来「空欄 Enter = `injectText(CR 0x0D)`」(BIOS キーバッファ直流し・**生スキャンコードを
  読むゲームには届かない別経路**) を廃し、空欄 Enter は上のグローバル透過 (`keyDown 0x1c`) に一本化。
  injectText(CR) の上位互換 (BIOS キーバッファに CR が入るのは同じ + 生スキャンコードを読むメニュー/ゲームの
  「Enter で決定」にも届く)。**文字ありの Enter だけ** が input 要素側で `injectText(SJIS文字列)` を担い、
  `stopPropagation()` で透過経路へ渡さない (二重 Enter 防止)。IME 変換確定の Enter は従来どおり送信に使わない。
- **Tab 追補 (同日・ユーザー報告)**: 当初 Tab は「フォーカスが逃げる副作用」を理由に除外していたが、欄を
  構えている間はそれが逆に邪魔 (透明窓モードでは Tab はフォーカス移動でなくゲームキーであるべき)。input 要素の
  keydown で**変換中でない Tab を常に `preventDefault`** してフォーカスを欄に留める + Tab を透過集合に追加し、
  空欄なら実 Tab スキャンコード(`0x0f`)をゲストへ送る (文字ありは no-op で欄に留まるだけ)。

「自然すぎて気持ち悪い」(ユーザー実機確認・Tab 追補も同評) = 透過 UI が存在を感じさせない狙いどおりの兆候。
キーボードイベントは DOM 依存でヘッドレス回帰が無い領域 (ブラウザ実機確認のみ)。

## [hotfix: 制御フロー .bat (東方旧作 4 作) が起動しなくなった回帰を根治] — 2026-06-23

ユーザー報告: 公開サイトで東方旧作 4 作 (TH02-05) が起動しなくなった (「たぶん .bat がだめ」)。
kai_ts1.exe を自己展開させた後 game.bat を起動すると失敗。

**真因 = 2026-06-22 の 0cc0ab0 (サブディレクトリ CWD 設定) の副作用**。`stage_shell_image`
(ミニ COMMAND.COM をステージする関数) が、呼び出し側の **「表示ラベル」** をそのまま
`qb_dos_stage_com` の name 引数に渡していた。0cc0ab0 で name から起動時 CWD を切り出す
`stage_dir` が追加されたため、bridge.js が渡すラベル `"GAME.BAT (if/goto 分岐を実行時評価,
N cmd)"` の中の **"if/goto" の '/' を区切りと誤認**し、起動時 CWD を `"GAME.BAT (if"` という
存在しないディレクトリに設定。→ GAME.BAT が EXEC する本体の root 相対 open が全滅し、
**制御フロー (if/goto) .bat = 東方旧作 4 作が全部起動不能**になっていた。

ヘッドレス回帰 (`tools/batch_test.js` 等) が見逃したのは、テストハーネスが `/` を含まない
clean な name (`'batch_test'`) を渡すため。bridge.js のラベルだけが "if/goto" を含む。
6/11 にユーザー実機確認した後 0cc0ab0 がコミットされ、本日のデプロイで初めて本番に乗って顕在化した。

修正 (`native/dos_loader.c` `stage_shell_image`): シェル (COMMAND.COM 相当) は常にルートで
起動するのが正しい (`.bat` の cd は文インタプリタ `QB_BATCH_CD` が処理、EXEC される本体は
root-absolute パス先頭 '\' で解決) ので、表示ラベルを stage に渡さず **name=NULL** でルート起動を
保証 (batch ③ / script ② / music の全シェル経路に一律に効く)。回帰ガード = `tools/batch_test.js`
サイクル 5 新設 (スラッシュ入りラベルで staging し root 相対 open が通ることを確認、`qb_dos_set_cwd_rel`
は存在検証せず生文字列を g_cwd に入れるため bogus CWD なら open 失敗で確実に捕捉)。

検証: build clean。batch (cycle 5 込み 21/0) / batscript / touhou (4/4 e2e) / subdir_cwd (6/0、0cc0ab0
が救済した単一 image サブディレクトリ起動は不変) / pmd・pmd_session (music シェル) / exec_env / sft 全 PASS。

## [コードレビューで見つけた「直しても downside の無い」小修正をまとめて適用] — 2026-06-22

現状コードの棚卸しレビュー (native C + web JS 全体) で見つかった、ASCII/通常ケースの挙動を一切
変えずに純粋な改善になる項目だけを選んで修正。挙動が変わりうる項目 (IOCTL/read のハンドル0 不整合、
LZH Level 2 の終端誤検出) と、現状無害な将来向け硬化項目 (extractArchiveToFs の死んだ append 引数、
到達不能 reloc チェック、qb_audio_fill の frames==s_samples 契約、beep mute の reset desync) は
意図的に保留 (どれも今すぐの実害なし)。

JS のみ (Wasm 不変・次回ロードで反映):
- **モーダルを跨いだキー押しっぱなしを解消** (`web/player/bridge.js`): ゲームキーを押したまま
  ビューア/音楽ポップアップ/About を開き、モーダル表示中に離すと `keyup` がゲストへ届かず
  (モーダル中は keydown/keyup を素通しさせない設計のため)、そのキーがゲスト側で押しっぱなしになり
  以後 `pressed` に残って効かなくなっていた (window blur まで復帰しない)。`releaseHeldKeys()` を新設し
  各モーダルを開く瞬間に保持中キーを全 keyUp + 追跡集合クリア (ゲームパッドの「モーダル中は全解放」と
  同じ思想)。モーダル中はどのみちキーがゲームに届かないので解放が正しい状態 = 無 downside。
- **ゲームパッドが音楽ポップアップを無視していた**のを修正 (`pollGamepads`): キーボード経路は
  ビューア/音楽の両モーダルを見るのに、パッドは `viewerModalEl.hidden` しか見ず音楽ポップアップ表示中も
  ゲストへ入力が届いていた。`playerModalEl.hidden` も条件に追加し対称化 (条件が偽になれば既存の
  エッジ検出で `padPressed` が全解放される)。
- **書庫を閉じても音楽ポップアップのタイマー/モーダルが残る**のを修正 (`closeBundle`):
  `playerTimer` (250ms interval) を停止しモーダルを隠す。`closePlayer` は使わない — あれは
  `stopMusic`→`setPaused(true)` で `resetToIdle` の `setPaused(false)` を打ち消し HELLO 待機が凍るため、
  UI (タイマー/モーダル) だけを片付ける (再生セッション自体は `resetToIdle` が破棄済み)。
- **実行中に消えたファイルが `viewedEntry`/`focusedEntry` に残る**のを修正 (`syncRunDir`):
  従来は `selectedEntry` だけクリアしていたため、表示中/Save 対象のファイルをゲームが消すと
  Save が stale バイトを書け、一覧に幽霊ハイライトが残った。両者も対称にクリア (+Save ボタン無効化)。
- **デッドコード `readTree` 削除** (`web/player/emu-worker.js`): ライブ反映は `scanRun`+`readFile` が
  担っており、`readTree` メッセージは bridge.js から一度も送られていなかった (関数 + ハンドラを削除)。

native (要 Wasm 再ビルド・実施済):
- **`stage_name`/`stage_dir` の DBCS 非対称を解消** (`native/dos_loader.c`): 同ファイル内の他の全関数は
  DBCS-aware (`qb_dos_sft_note_load` の basename スキャン等) なのに、この 2 関数だけパス分割が
  バイト単位で、SJIS トレイルの 0x5C ("表"=0x95 0x5C 等) を区切り '\' と誤認していた。同じイディオム
  (SJIS リードバイト 0x81-0x9F/0xE0-0xFC の次を対で飛ばす) に統一し、`stage_dir` の '\'→'/' 変換も
  DBCS ペアを verbatim コピーに除外。**ASCII 名では分岐に入らず従来と完全同一** (無 downside)。
  CLAUDE.md「サブディレクトリ CWD」項の残課題 (日本語名サブディレクトリの 0x5C 誤分割) の C 側を解消
  (端から端の日本語名サブディレクトリ動作は JS→C のパス符号化都合で未実機確認・別途)。

検証: `bash emscripten/build.sh` clean (patch 01-03 適用・exit 0)。ローダ系テスト 9/9 PASS
(subdir_cwd / batch / batscript / exec_env / touhou / sft / find_sjis / create_sjis / wildcard_find)。
bio100 triage 回帰ゼロ (CRASH=0・描画到達 24/31・動作確認 26/31、ベースライン一致。native 変更は
ASCII 8.3 名コーパスでは literal no-op)。

## [サブディレクトリに在る image を直接起動すると起動時カレントがそこに設定されず Super Depth が起動しない — を根治] — 2026-06-22

ユーザー報告: Super Depth をサブディレクトリに置くと起動しない。

真因は **サブディレクトリに在る image を直接起動するとき、起動時カレントディレクトリ (`g_cwd`) を
その image のディレクトリに合わせていなかったこと**。書庫はサブディレクトリ構造を保持して展開するので
(`web/player/bridge.js` の `dosPathToSlash`/`writeEntriesToRun`)、ゲームがサブフォルダ配下に在る書庫は
`/run/DEPTH/depth.exe` + データ群のように展開される。一方で Run のたびに `qb_dos_tty_reset` が
`g_cwd` をルートへ戻す (`native/dos_int21.c`) だけで、起動 image のディレクトリへ CWD を合わせる処理が
無かった。Super Depth の `depth.exe` は `depth.bos`/`depth.bgm` 等を相対パスで開くため、`g_cwd=""`(ルート)
基準で `/run/depth.bos` を探して見つからず、データ読み込み段で起動失敗していた。

これは半分は実 DOS の挙動でもある (実機でも `A:\>DEPTH\DEPTH.EXE` と打てば CWD はルートのままで失敗する。
当時のユーザは `cd DEPTH` してから `DEPTH.EXE` を実行していた)。つまり欠けていたのは「ファイラから
サブディレクトリ内の実行ファイルを Run した時に、実 DOS でユーザがやる `cd` 相当の CWD 設定を代行する」点。
`.bat` 起動の `cd` 経路は既に `g_cwd` をサブディレクトリへ設定して正しく解決できている (東方等で実証済) ので、
本修正は直接起動時にも**同じ `g_cwd` を自動で立てるだけ** = 実証済み経路と挙動的に等価。

修正 (案A):
- `native/dos_loader.c`: `g_stage` に `dir[]` を追加し、staging 時にパスからディレクトリ部を抽出する
  `stage_dir()` を新設 (`qb_dos_stage_com`/`exe` の両方で呼ぶ)。`qb_dos_loader_start_hook` の
  `qb_dos_tty_reset()` (CWD をルートへ戻す処理) の**直後**に `qb_dos_set_cwd_rel(g_stage.dir)` を呼んで
  起動時 CWD をその場所に設定 (ルート直下は `dir` 空で no-op)。`build_env` の argv[0] も `A:\DEPTH\DEPTH.EXE`
  のようにサブディレクトリ込みに整形 (実 DOS のフルパス argv[0] と同じ大文字・`\` 区切り。argv[0] から
  自分のデータディレクトリを切り出すゲームのため)。
- `native/dos_int21.c`/`.h`: `g_cwd` を /run 相対パスで直接設定する `qb_dos_set_cwd_rel()` を追加。
- `web/player/bridge.js`: Run 経路で C の image 名引数に、従来の表示用 `label` ではなく **実 `/run` 相対パス
  `target.name`** (例 `"DEPTH/depth.exe"`) を渡すよう配線 (C 側 `stage_name`/`stage_dir` が basename と CWD を
  切り出す)。表示 `label` は `runStaged` の UI 用として分離。`emu-worker.js` の `stageCom`/`stageExe` も同様に更新。

ルート直下起動は `dir` 空のため完全な no-op (回帰なし)。検証 = 恒久回帰 `tools/subdir_cwd_test.js` 新設
(相対パスで自データを open する最小 COM を、サブディレクトリ起動 / ルート起動の 2 構成で stage して exit code と
argv[0] を確認、6/0)。既存スイート全 PASS (exec_env / batscript 51 / batch 19 / touhou 4 / sft / xms / pmd 2 /
find_sjis / wildcard_find / create_sjis)、bio100 triage ベースライン一致 (ALIVE20/RENDER4/EXIT0/CRASH0・
描画到達24・動作確認26/31、triage は主 exe をルートで stage するため本変更は literal no-op)。
**ブラウザ実機 T3 確認済 (2026-06-22、ユーザー)**: Super Depth を `DEPTH/` サブフォルダに入れた zip をドロップ →
ファイラで `DEPTH/depth.exe` を Run で起動・プレイ可能。公開中の (更新前) サイトでは同 zip がエラー = 再現を確認。回帰なし。

既知の限界: 日本語 (Shift-JIS 2 バイト) を含むサブディレクトリ名は、`stage_dir` がトレイルバイト 0x5C を区切りと
誤認しうる (`stage_name` の既存挙動と同じ)。ASCII フォルダ名 (Super Depth の想定ケース) は完全動作。実タイトルで
踏んだら `read_dos_rel`/`CHDIR` 同様 DBCS-aware に直す。

## [font.bmp の JIS 区8 (罫線) 欠落を補完 — VZ Editor の GAME (テトリス) の枠線を表示] — 2026-06-22

ユーザー報告: VZ Editor の `GAME.BAT` で起動するテトリス風ゲームで、プレイフィールドの枠線が表示されない
(実機 image_02.png では白い細枠で囲まれる)。

真因は **`web/assets/font.bmp` (sazanami 由来の自作生成フォント) が JIS 区8 (罫線 / box-drawing) を
まるごと取りこぼしていたこと**。全 ku のカバレッジを実測すると、区8 だけが 0/94 点 (完全に空) で、区1-7・
区9-13・漢字は正常だった (区14/15 が空なのは JIS 未定義行で実機 ROM も空、区84 末尾の稀少字が薄いのは無関係)。
GAME.DEF はプレイフィールド枠を区8の太線罫線 (`┏ ━ ┓ ┃ ┗ ┛`、ラベル `20:`) でテキスト VRAM に直接書くが、
NP2kai のテキストレンダラがフォント ROM (= font.bmp) を引くと区8グリフが空のため枠が不可視になっていた。
ブロックは区2 (`□ ■`、font.bmp に在り) なので表示される、という非対称が症状だった。PC-98 は区8も通常の
CG ROM 引きで描く (専用ハード経路はない) ので、フォント側の欠けだけで完全に説明がつく。

修正 = 区8 点1-32 の罫線32文字 (細線 ─│┌┐┘└├┬┤┴┼ / 太線 ━┃┏┓┛┗┣┳┫┻╋ / 細太混在 ┠┯┨┷┿┝┰┥┸╂) を
**プログラムで生成して font.bmp の区8ストリップに注入** (`tools/gen_keisen_glyphs.py`、**font.bmp のみ・Wasm 不変**)。
16×16 セルに中央寄せ (細線 1px / 太線 2px)、中央 7,8 を跨いでアームを伸ばしセル間で接続する。font.bmp は元々
NEC フォントのクリーン代替なので、罫線の自前生成も同じクリーン素材方針。配置は NP2kai `fontpc98.c:pc98knjcpy`
の逆写像で、読み出し式が font.c と同一かつ未改変 font.bmp から □/■/ひらがなを既知形状どおり抽出できることを
確認済み (= エミュレータが実際に見る内容のグラウンドトゥルース)。注入後、同式での読み戻しが意図グリッドに
一致することをスクリプト内で全32字ラウンドトリップ検証。region 外 (区2/7/9・総バイト数) は不変。

なお VZ のファンクションキー行 (ファイル/窓換/…) が出ないのは別系統の既知ギャップ (VZ fkey 行ラベル表示)。
ただしラベルの囲み枠も区8罫線なので、本修正で fkey 行の枠は一緒に直り、残りはラベル行を出す機構の話になる。
ブラウザ実機での枠線表示はユーザー確認待ち。

## [ゲームパッドに L1→Ctrl / R1→Shift を追加 — 東方旧作と Super Depth をパッド単体で快適化] — 2026-06-21

ユーザー要望で、東方旧作と Super Depth をゲームパッドだけで快適に遊べるよう割り当てを拡張 (`web/player/bridge.js`
の `pollGamepads`、**JS のみ・Wasm 不変**)。

東方旧作の操作 (ショット=Z/Space・ボム=X・**低速移動=Shift**・スキップ=Ctrl・ポーズ=ESC) のうち、既存の割り当て
(button 0→Z / 1→X / 2→Space / 3→Enter / 9(Start)→ESC) で **Shift (低速移動) だけが欠けていた**。標準 mapping の
**R1 (button 5)→Shift (NKEY 0x70)** を足して東方旧作がパッド単体で完結。あわせて **L1 (button 4)→Ctrl (NKEY 0x74)**
も追加 (東方旧作には実は Ctrl スキップは無く TH06 以降の仕様だが、害ゼロなので残置)。Super Depth (左攻撃=Z/Space=
button 0/2・右攻撃=X/Enter=button 1/3) は既存割り当てで元から完結していたため変更なし。NKEY コードは `PC98_KEYMAP`
の ShiftLeft/Right=0x70・ControlLeft/Right=0x74 と同一なのでキーボードと同挙動でゲストに届く。ビューアモーダル中は
全解放する既存ガードもそのまま。**ブラウザ実機で R1 低速移動を確認 (ユーザー)**。回帰テストは無し (Gamepad API は
ポーリング型でヘッドレス不可)。

## [ia16-elf-gcc 製 EXE が起動できない (stage -9) を根治 — MZ reloc の負セグメントを 8086 16-bit ラップで解決] — 2026-06-21

近年のモダンツールチェーンでビルドされた PC-98 homebrew が QuuBee で**起動段階ごと失敗**していた問題を根治。
発端はユーザー報告 (yarufu/pc98 の ADV98.EXE = ChatGPT + Codex で開発された PC-98 16 色 ADV エンジン、
`ia16-elf-gcc` ビルド)。ドロップして Run しても画面が真っ黒のまま何も起きなかった。

真因は **MZ relocation の「負」セグメント値**。ADV98.EXE は reloc を 1 本だけ持ち `r_seg=0xFFFE,
r_off=0xF2FC`。我々のローダ (`native/dos_loader.c`) はこれをフラットに `r_seg*16 + r_off = 0x10F2DC`
(1.1MB) と計算し、「イメージ本体 (82KB) の外を指す」と判断して `qb_dos_stage_exe` が **-9 (起動不能)** を
返していた。だが実機 8086 / MS-DOS はロードセグメントとの加算を**16-bit で行うのでラップする**:
`(0x0110 + 0xFFFE) & 0xFFFF = 0x010E` となり、解決先は**イメージ内オフセット `0xF2DC`**。そこに格納された
語は `0x0F65` = この EXE の初期 SS で、ごく正規の reloc だった。`FFFE:0020` という CS:IP もこのラップを
前提にしたトリック。これは `ia16-elf-gcc` / 近年の GNU ia16 binutils が small-model EXE で出す負セグメント
慣用で、当時の MASM / LSI-C 製 EXE は `r_seg` が小さく踏まなかったため今まで露見しなかった。

修正 = `reloc_body_off(r_seg, r_off) = (r_seg*16 + r_off) & 0xFFFFF` ヘルパーを導入し、**stage / EXEC 子 /
overlay の 3 経路 × (範囲検証 + 適用) = 計 6 箇所**を 8086 16-bit ラップに統一。正規の小さい `r_seg` では
マスクは no-op なので既存 EXE への回帰はゼロ。検証 = `tools/exe_debug.js` で ADV98 がタイトルメニュー
(はじめから / ロード / 終了) まで起動、**ブラウザ実機ではデータ同梱の自動読込で本編デモまで動作 (ユーザー
確認)**。回帰 = exec_env / batch 19-0 / touhou 4-0 / vz / sft 全 PASS、bio100 triage 不変。`ia16-elf-gcc`
製 PC-98 homebrew 全般に効く systemic fix。詳細は [[reference_ia16_exe_negative_reloc]]。

## [ホスト IME 注入を BIOS INT 18h 直読みアプリにも届かせる — 0x502 キーバッファ経由に一本化] — 2026-06-21

ホスト IME 入力 (同日実装) はゲストの DOS 文字入力専用 FIFO に積んでいたため、**BIOS INT 18h を直読みする
アプリ**(VZ Editor 起動時の「新規ファイルですか？(Y/N)」プロンプト等)や **DOS AH=0Ah 行入力**には届かず、
ツールバーから答えられなかった (物理キーは 0x502 経由なので効く=切り分けの決め手・ユーザー報告)。真因は
注入 FIFO が、BIOS INT 18h (`bios18.c keyget`) と DOS 文字入力 (`kb_get_word`) が共に読む**実 BIOS キー
バッファ 0x502 とは別物**だったこと。

修正 = 注入 FIFO を **0x502 へペース供給** (`inject_pump`: 投入時 + `np2kai_run_frame` 毎 + `dos_next_input_byte`
毎)。0x502 は 16 エントリと小さいので 1 枠残して埋め、溢れは FIFO に保持し次回補充 (boot 前は保留して不正
番地書き込みを防止)。`dos_next_input_byte` の専用 FIFO 直読みは廃止し **全経路を 0x502 に一本化** → BIOS
INT 18h / DOS AH=01/06/07/08 / AH=0Ah が物理キーと同じ扱いで注入を受ける (FEP が確定文字列をキーバッファへ
流すのと等価)。char=byte / scan=0 (文字コード判定アプリは OK、稀に scan を見るアプリは別途)。

検証: `tools/ime_inject_bios_test.js` 新設 — INT 18h AH=00h を 0xFFFF リトライで読む合成 COM に「あ」(SJIS
82 a0)+「Y」を注入しバイト完全一致を確認 (2 バイト SJIS のリード/トレイルも素通り)。既存 `ime_inject_test`
(DOS 経路) も 0x502 経由で PASS、`vz_cursor_test` (INT DCh ソフトキー) 回帰なし。全回帰 PASS。

## [モバイル: 100vh → 100dvh でアドレスバー対策 + ソフトキーボードで入力欄を残す] — 2026-06-21

Pixel 10 (Chrome) で「画面全体がアドレスバー分だけ下がり、下部の入力ツールバーが見えない/横向きで上が
欠ける」報告。原因は `#app { height: 100vh }`: モバイルの `100vh` は**アドレスバーが隠れた時の最大ビュー
ポート高**を指すため、アドレスバー表示中は可視領域より高くなり下部がはみ出す。ユーザー設定不要で先回り
する形で `100dvh` (動的ビューポート高、可視領域に追従) に変更 (`100vh` は dvh 非対応ブラウザ用フォール
バックとして残す)。あわせて viewport meta に `interactive-widget=resizes-content` を追加し、IME 入力欄を
タップしてソフトキーボードが出たときレイアウトが縮んで**入力欄がキーボードの上に残る**ように (下端固定の
入力欄に必須)。モーダルの `80vh` も `80dvh` に。`fitCanvas` は resize で追従するのでアドレスバー/キーボード
増減にキャンバスも自動でフィット。CSS/HTML のみ・Wasm 不変。

## [ホスト IME 日本語入力 (プロトタイプ) — FEP を持ち込まず OS/ブラウザ IME で DOS アプリへ入力] — 2026-06-21

PC-98 用 FEP (ATOK/VJE/WX 等) は今や自由に再配布できるものが乏しく、辞書ライセンスの壁もある。そこで
「ゲストに FEP を常駐させる」のでなく「**ホスト (ブラウザ/OS) の IME で確定した文字列を Shift-JIS にして
ゲストの DOS 文字入力へ流し込む**」経路を新設した。実機で FEP が確定文字列をキー入力ストリームへ流すのと
等価で、ゲストには「FEP がタイプした」と区別がつかない。FEP/辞書のライセンス問題を丸ごと回避でき、ユーザー
自身の使い慣れた IME で日本語入力できる。きっかけは NP2 系開発者の X での FEP 言及からの周辺調査。

### native: 注入 FIFO + np2kai_inject_text (`dos_int21.c` / `bridge.c` / 各 `.h` / `CMakeLists.txt`)
確定文字列 (SJIS バイト列) を積む FIFO を新設し、`dos_next_input_byte` が**キーバッファより優先**して 1 バイト
ずつ返す (`kb_available` も非空を「入力あり」に含める、Run 毎に `qb_dos_tty_reset` でクリア)。VZ も INT 21h
文字入力 (AH=06/07/0A) でキーを読むのでこの経路で日本語が届く。INT DCh ソフトキー注入 (2026-06-20) の一般化。
BIOS (INT 18h) 直読みアプリ向け注入は後日 (現状は DOS 文字入力経路のみ)。

### JS: Unicode→Shift-JIS エンコーダ (外部テーブルなし) + 下部入力ツールバー (`bridge.js`/`emu-worker.js`/`index.html`)
- `encodeSjis`: ブラウザ内蔵の `TextDecoder('shift_jis')` を全 SJIS 域で**逆引き**して Unicode→SJIS 表を遅延
  生成 (`decodeSjisText` と同じ素性・依存ゼロ)。Save/＋Add で意図的に避けてきた SJIS エンコーダを、入力用途に
  限ってここで導入。半角 (ASCII/半角カナ) と全角 2 バイトを網羅、表現不能文字はスキップ。
- `emu.injectText(bytes)` を local/worker 両ファサードに追加 (worker は postMessage 経由)。
- `#stage` 下部に常設の入力ツールバー (`#input-bar`)。**✎ トグル**で入力欄を展開/格納、IME で打って **Enter で
  送信** (空欄 Enter = 改行 0x0D)。入力欄フォーカス中は `inField` ガードで通常キーがゲストへ行かない = 二重
  入力なし。ツールバーは通常フロー要素なのでゲーム画面の上マージンが自然に減り、将来ソフトキーボード/
  バーチャルパッドもここへ並べられる。スマホは入力欄タップで OS のソフトキーボードがそのまま出る。

検証: `tools/ime_inject_test.js` 新設 — AH=07h で 6 バイト読む合成 COM に「日本語」(SJIS `93 fa 96 7b 8c ea`)
を注入しバイト完全一致を確認。`encodeSjis` は node で日本語/ASCII/半角カナ/混在の正当性を確認。**ブラウザ実機
で VZ への日本語入力をユーザー確認済 (worker 既定モード)**。回帰ゼロ。

## [CREDITS: font.bmp の埋め込みライセンス本文を 2 条項 → 修正 BSD (3 条項) に訂正] — 2026-06-21

font.bmp 配布元 (SimK / Nekosan development team) が「とりあえず付けていたライセンス文書が誤って 2 条項 BSD に
なっていた (正しくは本文記載どおり修正 BSD)」と訂正したのを受け、QuuBee の `CREDITS.md` を追従。見出しは元から
正しく「修正 BSD」だったが、**埋め込んでいたライセンス全文が古い 2 条項版のコピー** (条項 3 = 非推奨/名称利用
条項が欠落) だったので、正規の 3 条項 BSD に差し替え (条項 3 追加 + 免責文の `<COPYRIGHT HOLDER>` 未埋め
プレースホルダを正規文言に整形)。著作権表記は不変。ライセンス分類 (寛容 → GPL-2.0-or-later 配布に内包) は
2/3 条項で変わらないため配布可否・デュアル方針への影響なし = 表記の正確性のみの修正。

## [コードレビュー修正 — worker 音声失敗時のフリーズ防止 + worker モードの qbDebug ライブ制御配線] — 2026-06-21

「ここまでのコードをレビューして変なところがないか」点検し、worker 既定化 (2026-06-19) で入った非対称・
堅牢性ギャップを修正した。**回帰ゼロ** (vz/vz_cursor/audio_rate/vol/sgr/batch/sft/exec_env/touhou/pmd/
xms/rhythm/find_sjis/wildcard_find 全 PASS)。

### 🔴 worker で音声初期化が失敗すると映像ごと固まるのを防止 (`web/player/bridge.js`, `emu-worker.js`)
worker tick は「音声リングに空きがある間だけ」run_frame を進める設計 (DAC 同期で drift 防止)。だが
`makeWorkerEmu` は AudioWorklet のロード失敗時 (catch で warn するだけ・`audioCtx` を null にしない) でも
`start()` が `audioOn` を無条件に立てていたため、リングを排出する consumer が居ないままリングが満杯になり
**run_frame が止まって映像ごと永久に固まる** (worklet ファイルの取りこぼし等のデプロイ事故で全体ハングに直結。
ローカル経路は rAF が音声と独立なので無音で走り続ける)。修正 = `audioReady` フラグを追加し worklet が確実に
繋がった時だけ `audioOn` を立てる (失敗時は steady-tick で無音だが映像は動く=ローカルの劣化挙動に一致)。
あわせて `emu-worker.js` に**ウォッチドッグ**を追加: consumer が 1.5s リングを排出しなければ steady-tick で
映像だけ救い、復帰後に通常の音声同期へ戻る (gesture 前 suspended / context 中断にも効く・通常再生では不発)。

### 🟠 worker 既定モードで qbDebug のライブ制御が死んでいたのを配線 (`web/player/bridge.js`)
worker 時は M がスタブ (cwrap=noop) のため `qbDebug.vol`/`fmgen`/`midifx`/`multiple`/`xms`/`midi`/`memprobe`
が**黙って no-op / 0 を返していた** (最近追加した音量バランス調整が既定モードで無反応)。worker facade に汎用
`ctl` (fire-and-forget) / `query` (Promise) を追加し、これらライブ制御を worker へ転送して実際に効かせる
(setter は即時、getter は Promise を返すので await)。同期取得が必須のメモリ/レジスタ/FS インスペクタ
(`cs`/`regs`/`dump`/`textVram`/`ls` 等) は worker スレッド外から引けないので、黙って 0 を返さず「?local で
再読み込みを」と正直に案内する。ローカル経路は不変。

### 🟠 worker が np2kai_create 失敗を握りつぶしていたのを surfacing (`web/player/bridge.js`)
init reply の `error` を拾って `showFatal` + throw (handle=0 で boot disk 挿入へ進ませない)。ローカルの
`if (!handle) showFatal` に揃えた。

### 🟡 INT DCh softkey_fill のスロット跨ぎ over-read + コメント訂正 (`native/dos_int21.c`, Wasm 再ビルド)
ソフトキー発行文字列の読み取り上限が常に 16byte だったのを実スロット長 (編集キー 6byte / fキー 10byte) に
し、定義文字列が NUL 終端されていない場合の隣スロット食み出しを解消。コメント `0x35..0x3f` → 実コードの
`0x36..0x3f` に訂正。挙動不変 (VZ 定義は NUL 終端で実害は無かった)。

## [VZ Editor 対応 — Illegal mode! 根治 + INT DCh でカーソル/編集キー] — 2026-06-20

PC-98 版 VZ Editor (Ver1.60) がブラウザで起動・編集できるようになった。BSD-3 で公開された
本物のソース (vcraftjp/VZEditor、原作 中村満 c.mos) を読み、推測でなく実機契約どおりに正直実装。
**1 つの INT DCh 実装で VZ + みゅあっぷ98 (MUAP) の両エディタでカーソルが動く**=「フルスクリーン
テキストエディタは同じ互換クラス」の実証 (MUAP の MML エディタ CAL.COM の既知カーソル課題も無償解決)。
きっかけは「似た思想のものを発見」(MS-DOS Player) からの周辺調査。

### Illegal mode! の根治 (`native/dos_loader.{c,h}`)
VZ.COM はバナー直後に `checkhard` (VZ ソース scrn98.asm) で **INT DCh と INT DDh のベクタ offset が
等しいと CY=1 → "Illegal mode!"** で起動を拒否する (実機では DCh/DDh は別々の BIOS ルーチンを指し
offset が異なる)。我々は未使用 software INT 0x22..0xFF を**全部同一の IRET スタブ**に向けていたため
一致していた。IRET スタブを 16byte パッド (0xEE40..0xEE4F = 0xCF×16) にし、各ベクタを
`EE40 + (vec & 0x0F)` に分散 → 隣接ベクタは必ず別 offset。挙動は全部「裸 IRET」のまま=ゼロ回帰。
「2 ベクタが別物か」を見る検査全般に効く忠実化。

### INT DCh (PC-98 ファンクション/編集キー定義 BIOS) を実装
`native/dos_int21.c` + 新トランポリン `0xFEEA0` + patch 01 の biosfunc dispatch (`case 0xFEEA0`)。
VZ は `setkey` (INT DCh CL=0Dh) で**自前のキー定義テーブルを BIOS に流し込み**、各ソフトキー
(f1-f10 / カーソル・編集キー) を押すと定義文字列 (`0x7F`=FKEYCODE + コード) が発行される仕組みに
依存する。INT DCh を no-op スタブにしていたため、カーソルキーが bios09 の char=0x00 のまま誤解釈され
(エディタのステータス行に全角Ｃ/Ｐ)、移動できなかった。CL=0Ch (get) / 0Dh (set) を実装し、DOS コンソール
入力 (`int21_06` / `dos_getch_block` が新 `dos_next_input_byte` 経由) が install されたテーブルを引いて
ソフトキーを発行文字列に翻訳して 1 バイトずつ返すようにした。編集キーの並びは
**RLUP/RLDN/INS/DEL/↑/←/→/↓/CLR/HELP** (scan 0x36 起点、slot = scan−0x36。VZ のテーブルを一時 dump して
実レイアウトを確定し、当初 −0x35 の off-by-one で Right が下・Left が右に scramble していたのを修正)。
カーソル: ↑0x3a→slot4 / ←0x3b→5 / →0x3c→6 / ↓0x3d→7。**非対応ゲームは setkey を呼ばず
テーブル未 install → 従来どおり char 返却=ゼロ回帰**。

### 検証 / 残ギャップ
ブラウザ実機 T3 確認 (VZ + MUAP のカーソル移動、ユーザー)。恒久回帰 `tools/vz_test.js` (Illegal mode
不発) + `tools/vz_cursor_test.js` (VZ 実起動→README.DOC→↑↓←→ で行:桁が動く)。VZ.COM / DEF / README は
BSD-3 で `tools/testdata` に同梱 (CREDITS 記載)。全回帰 PASS (batch/touhou/exec_env/xms/sft/pmd)。
**残 (未着手)**: ① JED (jed194n.lzh) は別機構でカーソル不可 (要調査)。② VZ のファンクションキー行
(F1-F10 ラベル) が画面に出ない (キー発行自体は機能、ラベル表示のみ未=装飾。MUAP は自前で表示)。

## [音楽のピッチが高い回帰を根治 — set_audio_rate が無効化されていた] — 2026-06-20

ユーザー報告「音楽のピッチがちょっと高い。Super Depth を YouTube と比較で確認、**Beep も MIDI も FM も**
一様に発音周波数が高い」。実測で真因を特定し根治(ブラウザ実機で修正後の音をユーザー確認済み)。

### 真因
エンジンが**常に既定 44100 で音を生成**していた。`np2kai_set_audio_rate(48000)` が一切効かず:
- `np2kai_create` 内の **`initload()`→`pccore_setdefault()`** が np2cfg を既定構造体に丸ごと戻し
  **samplingrate を 44100 にリセット**する。`set_audio_rate` は create より**前**に呼ばれる(bridge.js の
  main/worker 両方)ため、指定値が initload に上書きされていた。
- さらに **`soundmng_create` 先頭の `if (s_opened) return 0;` ガード**で sound は最初の 1 回しか rate を確定
  しない。その「最初」が create 内の `pccore_reset→sound_init→sound_create` で、そこが 44100 に固定 → 以後の
  reset でも `s_rate` は不変。
- 結果エンジンは永久に 44100。**AudioContext が 48000 の端末**(モダン Chrome の多く・要求も `{sampleRate:48000}`)
  では再生 48000 / 生成 44100 で **48000/44100 ≒ 約 1.5 半音 高く**鳴る。FM/beep/MIDI(TSF)は全て
  `np2cfg.samplingrate` を共有(TSF も `qb_vermouth.c` で `midimod_create(np2cfg.samplingrate)`)ので一様に高い。
- 44100 端末では生成=再生で偶然正しく鳴っていたため長く見逃されていた。切り分けの決め手は **MIDI(TSF) も
  高い**点(TSF はノート絶対音高なので、高い=共有 samplingrate 段の不整合以外あり得ない)。

### 修正
`native/bridge.c` に `static uint32_t s_req_audio_rate` を追加。`np2kai_set_audio_rate` が要求レートを退避し、
`np2kai_create` の **initload() 直後**(最初の sound 作成より前)で `if (s_req_audio_rate) np2cfg.samplingrate =
s_req_audio_rate;` と再適用。これでエンジン = AudioContext レートになりピッチが一致する。

### 検証
- `tools/audio_rate_test.js` 新設(恒久回帰): `set_audio_rate(R)` → `get_rate==R` を 44100/48000/22050/96000 で
  確認、initload に上書きされないことを保証(4/4。修正前は全部 44100)。
- ピッチ実測(一時診断): 同曲を 44100/48000 で鳴らし支配周波数の Hz 比を測定 → 修正後はレート不変(≒1.0)。
- 回帰: vol/pmd/rhythm/sgr/batch すべて PASS。**ブラウザ実機でユーザーが修正後の音程を確認(2026-06-20)**。
- 残: AudioContext が非対応レートを返す稀な端末では set_audio_rate がスキップされ既定 44100 のまま再生と食い違う
  (TODO の「worker パスの audio rate フォールバック欠落」保留メモと同根。対応レートなら本修正で解決)。

## [emulator を Web Worker へ移行し FM 音楽の揺れを根治 — worker を既定化] — 2026-06-19

ユーザー報告「FM 音楽のテンポの揺れ・フレームが詰まるスキップ」を根治。`qbDebug.audioStats()` の実機計測で
真因を特定: 音声配信(ScriptProcessor バッファ)は無事で、**emulator が rAF 律速でメインスレッド飽和し、
楽音の cadence(ノートのタイミング)が不均一になる**こと。コア載せ替えでも過負荷対策でも直らず、
**emulator を専用スレッド(Web Worker)へ移すのが唯一の根治**だった。

### アーキテクチャ
- **Stage 0**: cross-origin isolation。`web/_headers`(Cloudflare、COOP/COEP) + `tools/devserver.js`
  (ローカルは emrun がヘッダを出せないため)。SharedArrayBuffer(音声リング)の前提を最初に確定。
- **`web/player/emu-worker.js`**: NP2kai を Worker で駆動。framebuffer は postMessage transfer で main へ、
  音声は**音声駆動 production**(リング空きでゲートして DAC にロック = drift しない)で SAB リングへ。
- **`web/player/emu-audio-worklet.js`**: 音声スレッドで SAB リングを読む consumer(SPSC、2の冪+ビットマスク)。
- **emu ファサード**: closure の emulator 接点を `emu.*` 経由に段階リファクタ(起動/FS/入力/制御/描画ループ)。
  `emu.start(onFrame)`、共有 `drawFrame()`。各カテゴリ完了ごとに従来パスで実機回帰確認。
- **モード対応 closure**: トップを `async main()` に統一、`makeStubM()`(worker 時のローカル初期化を無害化)+
  `makeWorkerEmu()`(emu I/F を worker メッセージで実装)で `QB_USE_WORKER ? worker : local` に差し替え。
  共有 UI(フィラー/ビューア/音楽プレイヤー/MIDI/Save/pause/gamepad/計時)が両モードで動く。

### 既定化(対応環境のみ・自動フォールバック)
- `QB_USE_WORKER` = SAB + `crossOriginIsolated` + AudioWorklet が揃う環境で**既定 ON**。非対応(古いブラウザ/
  ヘッダ未適用ホスト)/`?local`/`?worker=0` は従来パス(メインスレッド)に**自動フォールバック**。起動時に console へ
  どちらで動くか表示。本番(Cloudflare Pages の `_headers`)で訪問者は自動 worker。

### 効果(ブラウザ実機検証済)
- **映像滑らか・音滑らか・揺れ根治・OPNA リズム鳴・東方/PMD .M 動作・pause/gamepad/音楽プレイヤー計時**すべて両モード。
- **バックグラウンド再生**(タブ背面でも音が続く = Worker は rAF throttle を受けない)— 決定的な副産物で、
  「作業しながら当時の BGM を浴びる」という"文化の再体験"の質を上げた。実機 CPU とサウンドチップのクロック一体感の回復。
- 従来パス(`?local`)は emu-local で挙動不変。ユーザー実使用で「快適さが全然違う」。

### 副産物
- パート別音量バランス API(`np2kai_set_vol`/`get_vol`、`qbDebug.vol()`、live 反映、`tools/vol_test.js`)。
- 計測ハーネス `qbDebug.audioStats()`(音声 CB の遅刻 / エミュ飽和を分離して切り分け)。

詳細・残は [docs/audio_worker_migration.md](docs/audio_worker_migration.md)。残 = 下げ側のみの適応クロック(任意・低スペック保険、現状 multiple=20 固定)。

## [ザルバールの本編 FM 音楽が無音化する回帰を根治 — 86 ボード IRQ12 を全ブート既定に] — 2026-06-17

ユーザー報告: 「ザルバール (zarfw.lzh) のオープニングの数秒は音が鳴るが、タイトル/本編の FM 音楽が
鳴らなくなった。東方旧作も .M ファイルも鳴っているのに」。ユーザーの追加観察「オープニングは BEEP で
本編は FM 音源なのかも」が決定的な手がかりになり、**OPNA 系だけが壊れている**と切り分けられた。

### 真因: 86 ボードの割り込み線。`snd86opt|=0x0C` (IRQ12) のグローバル撤去 (deae233) の巻き添え
- PC-98 86 ボードの FM ドライバの多くは **INT5=IRQ12 を前提に ISR を hook** する de-facto 標準。
  ザルバールの常駐 FM ドライバ **SIZ3/SIZ4P は IRQ12 決め打ち**で、既定 IRQ だと FM タイマ割り込みが
  ISR に届かず**曲送りが止まる** (オープニングの BEEP は OPNA 非依存なので無傷、タイトル/本編の FM だけ無音)。
- 履歴: `a0fe8a4` (6/16) が我々の PMD `.M` プレイヤ用に `snd86opt|=0x0C` をグローバル適用 → `deae233` (6/17) が
  「グローバル IRQ12 が東方 (gen_ts1/pmd86) の音楽を実時間で壊す」として**音楽セッション限定に縮めた**。
  しかしこの診断は誤りで、IRQ12 を必須とする SIZ3/SIZ4P を**巻き添えで無音化**していた。
- **東方の pmd86 (KAJA) は board の IRQ 設定に追従**するので IRQ12 でも既定でも鳴る。**実機 A/B で確認**:
  全ブート IRQ12 (qbDebug.snd86irq(1)) でも東方の BGM は正常・.M も正常・ザルバールも復活。→ deae233 が
  当時「東方が壊れる」と見たのは別要因の誤帰属 (当時まだ無かった OPNA リズムサンプル欠如での pmd86 の
  引っかかり等) と判断。**IRQ12 は 3 つ (SIZ3/我々の PMD86/東方 pmd86) すべてを満たす唯一の設定**。

### 修正: 全ブートの既定を IRQ12 に (JS のみ・Wasm 不変)
- `web/player/bridge.js` の `loadLoaderDisk` が毎ブート `np2kai_set_pmd_irq(1)` を既定で呼ぶ
  (音楽セッション限定だった出し分けを撤去)。上書きトグル `qbDebug.snd86irq(0|1)` + 内部 `forcePmdIrq` を残し、
  将来 IRQ12 非対応ドライバが出たときの逃げ道にする。`native/bridge.c` の関連コメントを実態に更新。
- **切り分けの経緯**: この回帰は**ブラウザの実時間でだけ顕在化**しヘッドレスの決定論ステップ実行では再現しない
  (一時プローブで現ビルドでもザルバールの FM はヘッドレスでは鳴り続けると確認 = 自動テスト素通りの理由、
  deae233 の IRQ12 回帰と同クラス)。**ブラウザ実機で A/B 確認**: `qbDebug.snd86irq` で IRQ12 を立てると
  ザルバールが復活 → 既定化後トグル無しで 3 作とも正常 (ユーザー確認、2026-06-17)。

### あわせて: 86+ADPCM (SOUND_SW=0x14) 既定化を revert (native + Wasm 再ビルド)
- 当初ザルバール無音の容疑として 86+ADPCM を疑い 0x14 → 素の 86 (0x04) に戻したが、**真因は上記 IRQ で
  ADPCM は無関係**だった。ただし 0x14 は「.PPC 等 ADPCM PCM 声部の将来対応」の前倒しで現コーパスに実需ゼロ
  (no-op)・OPNA の実時間挙動を変える副作用があるため、**revert したまま据え置く** (利得ゼロのものを抱えない)。
  必要になったら再生セッション限定で有効化する (IRQ12 と同型)。回帰 = rhythm 2/0・pmd_session 3/0・pmd_stereo 2/0・
  touhou 4/0 すべて 0x04 で PASS (現コーパスは ADPCM 不使用)。

## [OPNA リズム音源 (ハイハット等) の欠落を根治 — クリーン代替サンプルを同梱] — 2026-06-17

ユーザー報告: 「YouTube の実機プレイ動画と聴き比べると、実機ではリズム音源 (ハイハット) が聴こえるのに
QuuBee だと聴こえない。動画では左から鳴ってる気もする」。**真因を特定し根治** (JS/asset のみ・Wasm 不変)。

### 真因: OPNA リズム ROM サンプル (`2608_*.wav`) を未同梱
- YM2608(OPNA) の内蔵リズム音源 (バスドラ/スネア/シンバル/**ハイハット**/タム/リム) は、チップ内蔵 ROM
  相当のサンプルデータを fmgen/opngen が**実行時にファイルから読む** (`getbiospath()+"2608_*.WAV"`)。
  QuuBee はこのファイルを一切積んでいなかったため、リズム部 (reg 0x10 キーオン) が**全部無音**だった。
- **実証 (headless A/B、`tools/rhythm_test.js`)**: 同じ東方曲 (th1_01.M=永遠の巫女) を「サンプル無し/有り」で
  比較 → 無しは peak26991・L/R 非対称 0.0%、有りは peak29441・**L/R 非対称 2.1%**。サンプルを置いた瞬間に
  リズムのヒット (peak 上昇) と**左右パン**が出る = 曲は確かにリズムを叩いており、パンも付いていた
  (ユーザーの「左から鳴る」と一致)。欠けの真因はサンプル未同梱で確定。

### 修正: クリーンな代替リズム音色を同梱
- 本物の YM2608 リズム ROM はヤマハ著作物なので同梱不可 (NEC BIOS 不同梱と同じ理由)。font.bmp が NEC フォント
  ROM の代替であるのと同様、**クリーンな代替音色**を使う: メモル氏 (J'aime la musique, http://sound.jp/jaime/)
  が**独自に作成**した「YM2608風リズム音源音色データ」**2608modoki2** (作者明示で「組み込み・再配布は有償無償
  問わず自由」、ヤマハ ROM のダンプではない自作素材)。ユーザーが提示してくれた出典。
- `web/assets/rhythm/2608_{bd,sd,top,hh,tom,rim}.wav` (計 136KB) を同梱 + 原文 `PROVENANCE_2608modoki2.txt`。
  `bridge.js` が init で FONT.BMP と同様にデータディレクトリへ fetch (fmgen 用大文字 `2608_BD.WAV` と opngen 用
  小文字 `2608_bd.wav` の両方を MEMFS に置く・最初の reset より前)。CREDITS にメモル氏の項を追加 (③敬意=使用報告
  したい)。本物の OPNA とは波形が根本的に異なるため音色は完全一致ではない。
- 回帰 = `tools/rhythm_test.js` 新設 (同梱資産で peak 上昇 + L/R パンを確認、2/0)。pmd_session 3/0・pmd_stereo 2/0
  も不変。**Wasm 再ビルド不要** (リズムロード機構は既存ビルドに在・データを供給しただけ)。**ブラウザ実機確認済
  (2026-06-17、ユーザー「以前と全然違う・リズム系が乗ってとてもいい」)=デプロイ済み (quubee.pages.dev)**。

## [PMD のステレオ/音源ボード調査 + 86+ADPCM 既定化] — 2026-06-17

「ヘッドフォンで聞くと PMD 音楽がモノラルで音数も欠ける気がする。音源ボードが 26K になっていないか」
というユーザー報告を**端から検証**。結論は **2 点**。

### ① パン処理は QuuBee で効いている (バグではない・コア改変なし)
- 当初 PMD 曲を平均測定したら L=R で「モノラル」に見えたが、これは**測定の誤り**。曲全体を平均すると
  center 定位区間に薄まって L≒R になる。**窓ごとに走査**すべきだった。
- KAJA 公式サンプル **uke10.m** は `p1`(右)/`p2`(左) のハードパン命令を持つ (`.M` 内で 0xEC 直後が
  0x01/0x02/0x03)。我々の PMD86.COM + PMP.COM で全曲鳴らし窓ごとに L/R を別測定すると、**パン区間
  (frame 703 付近) で最大 L/R 非対称 19.8%・8% 超が 10 窓**。→ **PMD の 'p' パン命令 → OPNA pan レジスタ
  (0xB4-0xB6/0x1B4-0x1B6) → fmgen の左右別合成 (`Mix6`: L=ibuf[2]+ibuf[3], R=ibuf[1]+ibuf[3]) が
  end-to-end で動作**。
- つまり**東方旧作の .M がモノラル気味なのは、元の楽曲がセンター定位で作られているから**であって
  エミュレーションの欠陥ではない。「26K では」も否定: 既定 `SOUND_SW` は **0x04 = PC-9801-86** (26K ではない)、
  FM6 声部すべて稼働。出力経路がステレオを出せることは pan レジスタ直 poke でも実証済み。
- 恒久回帰 `tools/pmd_stereo_test.js` 新設 (games/pmd48o.lzh→pmd_sam.lzh→uke10.m を自己展開・SKIP 安全・
  全曲スキャンで最大 L/R 非対称 ≥8% を確認)。**測定の教訓**: ステレオ/パンは曲平均でなく窓ごとに見る。

### ② 音源ボードを 86+ADPCM (SOUND_SW=0x14) に既定化 (native + Wasm 再ビルド)
- 既定の素の PC-9801-86 (0x04) は `board86_reset(adpcm=FALSE)` で **OPNA の ADPCM-B サンプルチャンネルが無効**。
  0x14 (`SOUNDID_PC_9801_86_ADPCM`) にすると `adpcm=TRUE` で `OPNA_HAS_ADPCM` が立ち、PMDB2/.PPC 等
  OPNA ADPCM を使うフリーソフトの打楽器・ボイス声部が将来発音できる (能力の上積みのみ)。
- **外部裏取り**: 実機の PC-9801-86 は ADPCM RAM 非搭載で実機では ADPCM 不可 (YM2608 自体は対応)。よって
  0x14 は「RAM 増設済みの非標準 86」を再現する**やや不忠実**な選択だが、最大互換の強化 PC-98 方針 + 多くの
  エミュの既定が ADPCM 入りであることから採用 (ユーザー判断「0x14 のまま有効」)。
- 現コーパスでは **no-op**: 我々のプレイヤーは PMD86+PMP のみ常駐 (PCM ドライバ未ロード)・86 リニア PCM
  (pcm86io) は ADPCM フラグと無関係に常時 bind・東方は FM+SSG+リズムで ADPCM-B 不使用。**回帰ゼロを確認**
  (touhou 4/0・pmd_session 3/0・pmd_test 2/0・pmd_stereo 2/0、東方曲の出力も不変)。

## [hotfix: 自己解凍ゲーム (東方旧作 SFX) の音楽が出ない回帰を根治] — 2026-06-17

PMD 音楽プレイヤー導入のデプロイ後、**`pmd86.com` を同梱する自己解凍ゲーム (東方旧作 gen_ts1/kai_ts1 等)
の音楽が鳴らず op.exe のオープニング演出が崩れる**回帰が判明 (ユーザー報告)。**2 つの別バグ**だった。

### ① 音が出ない真因: `snd86opt |= 0x0C` の全ゲーム無条件適用 (native + Wasm 再ビルド)
- PMD `.M` 単体再生 (我々の PMD86/PMP) 用に **86 ボードを IRQ12 (INT5) に固定**していたが、これを
  `np2kai_create` で**全ゲームにグローバル適用**していた。IRQ12 は FM タイマと PCM/ADPCM が共有する INT 線
  なので、既定の IRQ 分離を前提にする常駐ドライバ (東方の zun.com→pmd86.com 等) と**実時間で競合**し、
  演奏とタイマ駆動のオープニング演出を壊していた。
- **ヘッドレスのステップ実行では再現せず** (既定/IRQ12 とも peak~29000 で発音) ブラウザの実時間でだけ顕在化
  = 自動テストが素通りした理由。**測定の教訓**: 音源 IRQ 競合は実時間依存でステップ実行のヘッドレスでは出ない。
- 修正: グローバル設定を撤去し `np2kai_set_pmd_irq(int on)` を新設。**音楽セッションのブートでだけ IRQ12、
  ゲームは既定**に (`bridge.js` loadLoaderDisk が `suppressBootBeep`=音楽ブースト判定で出し分け、reset 前に設定)。
  beep ミュート (⑥) と同じ条件分岐パターン。`tools/pmd_test.js`/`pmd_session_test.js` は IRQ12 を明示設定。

### ② 表示バグ: フィルタがゲーム同梱 `pmd86.com` を一覧から隠す (JS)
- 音楽セッションで注入する `PMD86.COM`/`PMP.COM` を一覧から隠す `HIDDEN_RUN_NAMES` フィルタが、**ゲームが
  同梱する `pmd86.com` (東方旧作の音源ドライバ) まで巻き込んで非表示**にしていた (/run の実ファイルは消さない
  表示専用バグだが、一覧から作品の中身が欠ける)。→ `hideEngineFiles` で**フィルタを音楽セッション中だけに限定**。

検証: 全回帰 PASS (pmd_session 3/0・pmd_test 2/0・touhou 4/0・batch 19/0・batscript 51/0 等) +
**ブラウザ実機でユーザー確認 (gen_ts1.exe で音楽再生・op.exe 演出正常・`pmd86.com` 表示)**。

## [PMD (.M) ② 同梱配線 + 音楽ポップアップ UI] — 2026-06-16

`.M`(PMD FM 音楽) を「ファイラでタップ→そのまま再生」できるようにした (②)。エンジン部 (鳴らす)は
直前の Path B で完成済み。今回は同梱とプロダクト層 UI で「お手軽」を成立させる。**JS/HTML/asset のみ・
`core/np2kai` も `native/` も loader も不変**。残るはブラウザ実機 T3 確認 (ユーザー)。

### 体験フロー
- ファイラで `.M` をタップ → 下部ビューアに **曲名 / 作曲者 / 作者コメント** + `▶ Play`。
- `▶ Play` → **クリーンな HTML プレイヤー**ポップアップ (ラベル付きで File / Title / Composer / Arranger /
  Comment を表示・空フィールドも枠は残す、`▶ Play`/`⏸ Pause`/`■ Stop`、`playing via KAJA PMD driver (HLE-DOS)` 帰属)。

### ユーザーフィードバック反映 (同日、ブラウザ実機後)
- **一時停止 (`⏸ Pause`) を追加** — `run_frame` ループを `emuFrozen` フラグで凍結する**真の一時停止**
  (エミュレータごと止まり位置を保持・再起動なし)。再開は凍結解除のみ。`bridge.js` の `frame()` に
  `if (emuFrozen) { nextDue = now; return; }` を 1 行、`resetToIdle` で必ず解除。
- **ボタン活殺** — 再生中は `▶ Play` 無効 / 停止中は `■ Stop` 無効 / `⏸ Pause` は再生中のみ有効
  (`musicState` = stopped|playing|paused で駆動)。
- **ポップアップを閉じたら停止** (`×`・Esc・背景クリック → `stopMusic`)。
- **PMD86 の常駐自己診断バナー** (`!警告! プログラムがウイルスに侵されている可能性があります。`= PMD86 が
  常駐部チェックサムで出す既知の良性メッセージ・HLE 環境で必ず出る) が背後に見えて怖い、を **プレイヤー表示中は
  PC-98 画面をほぼ不透明な暗幕で覆う**ことで解消 (`#player-modal` の背景 `.94`)。
- **情報をラベル付きに** (File/Title/Composer/Arranger/Comment、英語ラベル・値は作者表記のまま・空欄も枠を残す)。

### Part 2: 再起動レスの曲差し替え (PMD86 常駐セッション、native 変更 + Wasm 再ビルド)
ユーザー設計「**デフォルト＝PMD86 常駐、ソフト Run でまっさら reset**」を実装。どの書庫の `.M` も
別 DOS セッション (reset) を起こさず次々演奏できる。
- **shell.asm に待機経路 (AX=2) を追加** — フックが「いま実行する曲は無いが待機して再問い合わせ」を返すと、
  `sti` + `hlt` で一拍待ってから再問い合わせる。常駐音源 ISR が IF=1 で刻み続け、JS が次曲を queue したら
  次の問い合わせで EXEC。4Ch 終了しないので PMD86 常駐は維持。**既存の AX=0/1 経路は不変** = 通常ゲーム/.bat に
  影響なし (shell blob 68B、nasm 再生成)。
- **`dos_loader.c` に音楽コマンドキュー** — `qb_dos_stage_music` が PMD86(常駐) + PMP(曲は実行時差し替え) を
  仕込み、`qb_dos_music_play(song)` が次曲を queue。フックは PMD86 消化後、pending があれば PMP の cmdtail
  (シェル内 guest 0x1000+off) を書き換えて EXEC、無ければ AX=2 待機。セッションは `qb_dos_reset_state`
  (Run/新規ドロップの reset) で破棄。**PMD86 のバナーは EXEC 後に `ESC[2J` で消す** (閉じたとき例の警告を見せない)。
- **bridge** (`np2kai_dos_stage_music` / `np2kai_dos_music_play`) + **bridge.js**: `musicSessionUp` で分岐 —
  初回だけセッション起動 (1 回 reset)、以後は `dosMusicPlay` で曲差し替え (reset なし)。Stop/Pause は凍結
  (セッション維持)、Run/ドロップで破棄。
- **検証** `tools/pmd_session_test.js` (新規): 曲 A→曲 B を **reset / loader 再挿入なし**で両方 steady-state
  発音 (peak>4000・rms>500) + セッション非 exit を確認 (3/3 PASS)。回帰: pmd_test 2/0・batch 19/0・
  batscript 51/0・sft/exec_env/xms/find_sjis/sgr/wildcard/zip PASS・touhou_test 4/0。

### Part 2 後の追加フィードバック反映 (同日、JS/HTML のみ・Wasm 不変)
- **① 一時停止/停止で「最後の音が鳴り続ける」を根治** — pull 型音声 (`onaudioprocess`) は凍結中も
  `np2kai_audio_fill` を呼び続け、FM チップの保持音を audio クロックで延々レンダリングしていた。
  **凍結中 (`emuFrozen`) は fill せず無音を出す** (チップ状態は据え置き → 再開で続きから)。
- **② ポップアップの暗幕を全種で統一** — PMD86 バナーは EXEC 後 `ESC[2J` で消える (背後はクリア済みの
  黒画面) ので、音楽プレイヤーの暗幕を不透明 (.94) から他ポップアップ (テキスト/MAG = `#viewer-modal`) と
  同じ薄い暗幕 (.2 + blur) に揃えた。
- **③ ポップアップにタイムスタンプ (Date 行) を追加** — 配布当時の mtime (例 1998-10-26) を表示。歴史を感じる。
- **④ PMD `.M` の埋め込みメタは Title/Composer/Arranger/Comment が全て** (コーパス 45 本確認: PCM/PPZ サンプル名
  スロットは全曲空 = 純 FM/SSG/Rhythm)。既に全て表示済み + ③ の日付で打ち止め。
- **⑤ 演奏経過時間を表示** — 音楽は DAC クロックで実時間再生されるので、壁時計 (`performance.now()`) ベースで
  正確に経過を刻める。`#player-time` に M:SS。**総尺は出さない**: PMD 曲は無限ループで「終わり」が無く、PMD
  ドライバも曲長を公開しない (INT 60H は `GET_SYOUSETU` で現在小節は返すが総尺なし) → 本当の総尺はループ点検出の
  シミュレーションが要り複雑なので見送り (ラジオ式の経過のみ)。
  - **一時停止は値を保持・停止は 0 にリセット** (ユーザー要望)。
  - **初回 boot 中 (常駐/曲ロードで数秒無音) は 0:00 のまま待ち、実際に音が出た瞬間 (`onaudioprocess` で
    maxAbs>1000 を検出) に計時開始点を合わせる** — boot 時間ぶん時刻が先行する問題を解消。曲切り替え時は
    旧曲の音で即座に開始 (boot ≒ 0)。
- **⑥ 音楽セッションのブートは起動音 (ピポ) を消す (native + Wasm 再ビルド)** — ②の「音が出たら計時開始」が
  **PC-98 起動音 (ピポ) に誤反応**していた (起動音より早く時刻が進む)。真因対処として **BEEP だけミュート**:
  pipo は BEEP (スピーカ)、PMD 音楽は FM (OPNA) と**別音源**なので、`beepcfg.vol=0` で pipo だけ消えて曲は無傷
  (`native/bridge.c` `np2kai_set_beep_mute`、退避/復元式)。**音楽セッションのブートでだけミュート、ゲーム起動
  (まっさら環境) は当時どおりピポを鳴らす** (`bridge.js` の `suppressBootBeep` を `loadLoaderDisk` の reset 直後に
  適用、`resetToIdle` で復帰)。B2「完全に消す」を採らない理由 = pipo とゲーム内 BEEP 音 (効果音/BEEP 楽曲) は
  同じデバイスで、常時ミュートすると TWBEEP 等の正規 BEEP まで死ぬため。検証: BEEP ミュート中でも FM 曲は
  steady-state 演奏 (peak 23926=従来同一) + 全回帰 (pmd_session 3/0・pmd_test 2/0・batch 19/0・touhou 4/0)。
- **⑦ 音楽セッションの画面に "HELLO QuuBee" を中央表示 (native + Wasm 再ビルド)** — 音楽再生中もメイン画面に
  HELLO 待機画面と同じ見た目を出す。フックのクリア時に `ESC[2J` + `ESC[13;35H` + `"HELLO QuuBee"` を tty へ
  (boot_hello と同じ row13/col35 中央)。ポップアップを閉じても PMD86 バナーでなく HELLO が見える。検証: 音楽
  セッションの VRAM 0xA07C4 に "HELLO QuuBee" がバイト一致で書かれることを確認。
- **⑧ 下部プレビューは曲タイトルだけに簡素化** (JS のみ) — `.M` タップ時のファイラ下表示から作曲者/コメント/
  「PMD FM 音楽…」を削り、`♪ {タイトル}` のみ。詳細 (File/Date/Title/Composer/Arranger/Comment) は ▶ Play で開く
  ポップアップに集約済みなので重複を排除。

### エンジン同梱と再生経路
- 自前クリーンビルド (KAJA 2019 ソース) の **`PMD86.COM` + `PMP.COM` (計 35KB) を `web/assets/pmd/` に
  コミット同梱**。1997 バイナリ/C60 PMDWin は不使用。`deploy.sh` の `cp -rL web/.` で本番にも自動同梱。
- 初回 `.M` 再生時のみ engine を遅延 fetch (`ensurePmdEngine`) → `/run` へ注入 → 既存の
  `stageAndRunScript` で `PMD86`(常駐)→`PMP <曲>`(演奏) を 1 DOS セッションで実行 (= 実証済み Path B 経路を
  そのまま再利用、新規 DOS 実装ゼロ)。loader の `sti`+`hlt` アイドルで常駐 ISR が刻み続ける。
- engine の 2 本は `scanRun` の `HIDDEN_RUN_NAMES` でフィルタし**一覧に出さない** (ユーザーの .M /
  作品ファイルだけ見せる。ユーザー決定)。

### PMD `.M` memo パーサ (`web/player/pmdmeta.js`、新規)
- PMD は `.M` コンパイル時に曲データ末尾へ作者注釈 (#Title/#Composer/#Arrangement/#Memo) を埋め込む。
  これを取り出して曲名/作曲/コメント表示に使う。
- **形式 (実コーパス 45 本で全数検証)**: ファイル末尾に 2 byte LE の「インデックス表」(`00 00` 終端)。
  各エントリは「直前文字列を終端する NUL/空スロット印 0xFF」を指し、**自己参照的** (`nulAfter(E[i]+1)===E[i+1]`)。
  正準スロット = `[0..2]`予約(PCM/PPZ/PPSファイル名,多く空)・`[3]`曲名・`[4]`作曲・`[5]`編曲・`[6..]`コメント。
- 後方走査が楽曲データの偽ワードを 1 個拾うことがあるため、**(a) 区切りバイト判定 + (b) 自己参照チェーン
  整合トリム**の 2 段で確定 (推測でなく構造で除去)。「最初の非空文字列=曲名」は予約スロットに中身がある
  曲 (Dim. Dream 等) で誤るため不採用 → slot[3] 固定参照。
- 復号は bridge の `decodeSjisText` (NEC 罫線対応) を渡す。ブラウザ/Node 両対応 export。

### 検証
- `tools/pmd_meta_test.js` (新規): 東方旧作 BGM コーパス (`games/touhou/pmd_music/*.lzh`, 45 本) を展開し
  **45/45 で曲名+作曲を抽出** (ZUN 本人のコメントまで復号: 「怪綺談５面の曲。/ いい感じ」等)。不在時 SKIP。
- 回帰ゼロ: pmd_test 2/0 (実証済みエンジン演奏)・touhou_test 4/0・batscript 51/0・batch 19/0・
  find_sjis/zip/sgr PASS。native 無改変なので bio100 triage は不変。

## [PMD (.M) FM 音楽をブラウザで再生 + クリーン素性エンジンを自前ビルド] — 2026-06-16

東方旧作 BGM をはじめ PC-98 同人 FM 音楽の事実上の標準 `.M`(PMD)を、NEC BIOS / MS-DOS 不使用のまま
ブラウザで鳴らせるようにした(Path B = 本物の KAJA PMD ドライバを HLE-DOS で常駐演奏)。**ブラウザ実機確認済み**。

### 鳴らすための修正(自前コードのみ・`core/np2kai` 改変ゼロ)
- **`native/bridge.c`: 86 ボードの割り込みを INT5/IRQ12 に固定**(`snd86opt |= 0x0C`)。PMD は OPNA タイマ
  割り込みでテンポを刻み、その ISR を IRQ12(INT 0x14)のベクタに hook する。NP2kai 既定の IRQ3 のままだと、
  board が上げる IRQ と PMD が待つベクタが食い違い、割り込みが ISR に届かず曲が進まなかった。
- **`tools/dos_loader/shell.asm`: シーケンス完了後を `AH=4Ch` 終了 → `sti` + `hlt` アイドルに**(`native/dos_shell_blob.h` 再生成)。
  実 DOS の COMMAND.COM は常駐後も IF=1 で回るが、4Ch 後の HLE アイドルは IF=0 で常駐演奏ドライバの
  ISR が二度と配送されず「最初の 1 音だけ鳴って無音」になっていた。`sti` アイドルで ISR が刻み続ける。
- 切り分けは計測ビルド(`pic.c` 等に一時 printf)で確定: `pic_irq` が `EI=0` で早期 return = IF=0 が真因。
  当初疑った fmgen の `Intr()` スタブは無関係(タイマ IRQ は fmgen/opngen とも `opntimer.c` 経由)。

### クリーン素性エンジンの自前ビルド(`tools/pmd_build/`)
- 「素の `.M` 単体→即演奏」には PMD ドライバ/プレイヤの内蔵が要る。KAJA(梶原正裕)氏が 2019 に
  「ご自由に使って」と公開したソースから **PMD86.COM + PMP.COM を自前ビルド**(1997 バイナリの改変/商用
  禁止を避け、C60 氏の PMDWin も不使用)。
- `tools/pmd_build/build_pmd.sh`: MASM 互換アセンブラ **UASM を gh tarball から取得し modern gcc-14 向けに
  移植してビルド** → KAJA ソースを gh 取得(生 github.com の git clone はサンドボックス DNS 不可)→
  OPTASM→UASM の機械的補正(制御文字除去・負変位 `-N[reg]`→`[reg-N]`・文字列 equate→`<...>`・
  `loop`→`dec cx/jnz`・include 大小)→ `uasm -bin -Zm`(原典 `ml /Zm` 相当の M510)→ PMP 末尾の BSS トリム。
  **罠: UASM は環境変数 `UASM` を既定オプションに読む(MASM の `ML` と同じ)→ 変数名 `ASM` + `unset UASM` で根治**。
  `README.md` / `CREDITS.md`(KAJA 項)あり。`out/` は `.gitignore`(再生成可)。
- 対象は **PMD `.M`**(東方旧作 BGM 含む大多数)。`.M2`(PPZ8 PCM=要 EMS)/`.M26`(26K/OPN)は別ドライバ要で後回し。
- 回帰: `tools/pmd_test.js`(fmgen/opngen 両方で steady-state 演奏を確認)新設。既存スイート
  (batch_test 19/0・batscript 51/0・touhou 4/4・midi 系・bio100 triage = 描画到達24/動作確認26・CRASH0/EXIT0)回帰ゼロ。
- **残: 同梱配線(ビルドした PMD86/PMP を QuuBee のロード経路へ)+ 音楽ポップアップ UI**(② として後続)。

## [レビュー追従: テストハーネス堅牢化 + UI メッセージ英語化] — 2026-06-15

現行コードのレビューで見つかった小修正をまとめて適用 (プロダクトのロジックは不変・Wasm 再ビルド不要)。

- **lh5_test.js が SJIS 名の参照ファイルでテスト全体を巻き込んで落ちていた**: `lha xq` が展開する
  Shift-JIS 名 (封魔録同梱 readme 等) は不正な UTF-8 なので、Node の `readdirSync` を string モードで
  読むと名前が U+FFFD に潰れ、その壊れた名前では `readFileSync` が ENOENT で停止していた。`readdirSync` を
  `encoding:'buffer'` で生バイト名として読み、終始 latin1 (= 生バイトの 1:1 写像) で扱うことで archive.js の
  `e.name` (MEMFS 規約 = SJIS 生バイトの latin1 写像) と表現を揃え、SJIS 名エントリもバイト一致検証できる
  ように修正 (fs 呼び出しには `Buffer.from(p,'latin1')` を渡し生バイトのまま OS へ届ける)。結果
  575 entries byte-match・fail 0 (huma_ts2.lzh が 13/13 に復活)。
- **MIDI テストの "VERMOUTH" 表記を "TinySoundFont" に修正**: 合成エンジンは 2026-06-14 に
  VERMOUTH(GUS .pat) → TinySoundFont(SF2) へ載せ替え済みだが、`tools/{mpu_midi,midi_serial,midi_fx}_test.js`
  のコメント/ログに旧名が残っていた (表記のみ・実害なし)。
- **Run ボタン周辺のユーザー向けメッセージを英語化**: `web/player/bridge.js` の「取り出せません: …」と
  `web/player/diskimage.js` の対応外/解析失敗/FAT 無し reason を英語へ (UI ラベル/ステータスは英語・散文は
  日本語の i18n 方針に整合)。`tools/diskimage_test.js` の reason アサートも追従。

## [FindFirst の wildcard をフィールド照合に / 8.3 空白パディング open] — 2026-06-15

みゅあっぷ98 (MUAP98) で「サンプル曲を選んで Enter しても開けない」というユーザー報告。filer の動きを
headless で再現 (キー注入 + INT 21h ログ) して 2 つの素直なバグを根治 (JS なし・C のみ・Wasm 再ビルド)。

- **`*.*` が拡張子の無い名前 (ディレクトリ) に一致しなかった**: `dos_wildcard_match` が文字単位の
  素朴な再帰で、`*.*` の `.` が `NORM` の `N` に一致せず → ファイラの `FindFirst("\MUSIC\*.*", attr=0x10)`
  がサブディレクトリ `NORM`/`SPB` を取りこぼし、データ置き場に潜れなかった。実 DOS は名前を `name.ext` の
  フィールドに分けて別々に照合し、`*.*` は ext 空 (= 拡張子なし) にも一致する。**pattern に `.` がある時だけ**
  フィールド分割照合に修正。**`.` の無い pattern は名前全体に従来の char glob を残す** ―― 末尾 `*` は `.` を
  跨いで飲み込む (`FOO*`→`FOO.BAR` 可) が、ワイルドカード無しの `HTJL` は `HTJL.COM` に一致しない
  (実 DOS で pattern `HTJL` は ext=空にだけ一致)。**当初フィールド分割を全 pattern に適用したら GS100
  (gsnake) が壊れた**: gsnake は `FindFirst("HTJL")` で素の名前を探し、無ければ自分で `.COM` を補完して音源
  ドライバ HTJL.COM を EXEC するが、`HTJL`→`HTJL.COM` を誤一致させると別分岐に入り壊れた EXEC パス
  (`A:\HTJL ` 末尾空白) を作って音源が鳴らなくなった (triage で ALIVE→BUSY を検知し `.` 無し pattern を
  従来挙動へ戻して根治)。
- **8.3 の空白パディング名で open できなかった**: プログラムが FindFirst 結果を 11 byte FCB 形式で保持し、
  選択ファイルを `"SSG00   .MUS"` のように 8 字へ空白で詰めて再 open することがある。実 DOS の open は
  この空白を読み飛ばすが、我々は生パスで lookup して不一致。`read_dos_rel` で `0x20` を除去
  (DOS 8.3 名に空白は入らない = 必ず FCB パディング。`0x20` は SJIS リード/トレイル範囲外で DBCS 安全)。
- 検証: MUAP641.zip を headless 実起動 → ファイラが `\MUSIC` → `NORM` サブディレクトリへ潜り `.MUS` を列挙し、
  選択した `SSG00.MUS` を open 成功するのを確認。回帰 = `tools/wildcard_find_test.js` 新設 (合成 COM で
  `*.*` がディレクトリに一致 + `"\SUB\INSIDE  .DAT"` の空白パディング open が通る、両方修正前 FAIL/修正後 PASS)。
  **find_sjis/batch/touhou/exec_env/zip/sft/sgr/batscript 全 PASS・bio100 triage 回帰ゼロ**。

## [起動 .bat の set (環境変数) / cd (カレント移動) 対応] — 2026-06-14

みゅあっぷ98 (MUAP98, Packen Software, 修正BSD フリーソフト) を動かしたところ、ソフト内ファイラが
サブディレクトリ (MUSIC/PLAY/PCM) を見つけられなかった。真因は **起動 .bat の `set` と `cd` を
我々のインタプリタが捨てていたこと**。MUAP.BAT は `cd \iv` の後 `set mus=\MUSIC` 等で環境変数に
データディレクトリの場所を書き、MUAP98 はそれを読んで探す作りだった。これまで `set`/`cd` を使う
ソフトが corpus に無かっただけで、将来の大規模ソフトでは普通に使う想定 (JS + C、Wasm 再ビルド)。

- **`set VAR=VALUE`**: DOS 環境変数として保持し、その後 EXEC される全プログラムに継承させる。実 DOS
  同様に変数名は大文字化 (値はそのまま)、値が空の `set VAR=` は削除、重複名は置換。マスタ env
  (`QB_DOS_ENV_SEG`) を更新するので、既存の `build_child_env` が子へ verbatim コピーして継承が成立。
  env ブロックは 256 byte 固定なので、収まらない set は honest に捨ててログ (嘘成功で env を壊さない)。
  Run ごとに `qb_dos_env_reset` で既定 (COMSPEC/PATH) に戻し、前 Run の set を持ち越さない。
- **`cd PATH` / `chdir PATH`**: 論理カレント `g_cwd` を移動する。`int21_3b_chdir` (AH=3Bh) の解決ロジックを
  `qb_dos_chdir(path)` に切り出して .bat の cd と共用 (`native/dos_int21.c`)。`cd \iv` も `cd\iv` (グルー)・
  `cd..` も拾う。
- **プログラム本体の探索を cd から切り離した**: シェルが EXEC するプログラムのパスを root-absolute
  (先頭 `\`) で渡すよう変更 (`stage_shell_image`)。これで `cd` でカレントが変わってもプログラム本体は
  /run ルート基準で見つかり (entry 名は我々が展開時に確定済)、**cd はプログラム起動後の自身のデータ
  アクセスにだけ効く**。cd の無い従来 .bat は cwd=ルートで結果不変 (回帰なし)。
- **経路**: `batscript.js` が `set`/`cd`/`chdir` を新 kind に分類し `hasEnvOps` を立てる → buildStatements が
  `set`/`cd` 文を生成 → serializeStatements が `S`/`D` 行に直列化 → C 側 `qb_dos_stage_batch` が
  `QB_BATCH_SET`/`QB_BATCH_CD` として取り込み → `qb_dos_batch_next_hook` が EXEC を挟まず逐次消化
  (echo/goto と同じ)。bridge.js は `hasControlFlow || hasEnvOps` で ③ 文インタプリタへ振る。
- **副産物で env ブロックのバッファオーバーフロー (潜在バグ) を根治**: env ブロックは `QB_DOS_ENV_SEG`
  (0xF0) から 15 パラグラフ (240 byte) で、末尾パラグラフ (0xFF = `LOAD_SEG-1`) は `qb_dos_alloc_reset` が
  プログラム本体の MCB に使う。だが `build_env` は `memset(..., 256)` で 256 byte 書いており、16 byte
  はみ出して **program MCB (0xFF0) を破壊**していた。loader-start で 1 回だけ呼ぶ間は MCB を後から
  書くので隠れていたが、**`set` で build_env を再呼びすると、シェルの self-shrink 後に置かれた program
  MCB を壊し → MCB チェーン断裂 → EXEC が「空きブロック無し」(`free_sz=0`) で `-10` → MUAP98/CAL が
  ロードできず即終了**、が「途中で止まる」の真因だった。`build_env` を env ブロックの実サイズ
  (`QB_DOS_ENV_BYTES` = 240) に収めて根治。
- 検証: MUAP641.zip を headless で実起動 → **MUAP98.COM が TSR 常駐・CAL.COM (エディタ) が起動して
  PLAY/IV/PCM のデータディレクトリを env 変数経由で開く** (`/run/PLAY/INIT.O` ほか) のを確認。
- 回帰: `tools/batch_test.js` にサイクル 4 (set+cd) を新設 — `cd \sub` で相対 open が通ること
  (/run/MARK.DAT は無く /run/SUB/MARK.DAT のみ → cd 無しなら失敗で区別)・`set FOO=BAR` がマスタ env に
  入ることを headless 検証。**batch_test 19/19・batscript 51/51・touhou 4/4 (実 GAME.BAT 分岐)・
  exec_env/find_sjis/sft/sgr/zip/xms 全 PASS・bio100 triage 回帰ゼロ** (`\` プレフィックスと env 240 byte 化が
  既存 EXEC/env を壊さない)。

## [ZIP の data descriptor / UTF-8 名対応 (MUAP641.zip が開けない件)] — 2026-06-14

ユーザー報告: `MUAP641.zip` (MUSIC ASSEMBLER for PC-98) が QuuBee サイトで開けない。真因は ZIP の
**data descriptor (General Purpose bit 3)** — Info-ZIP 系ツールが書く形式で、Local File Header の
compSize/origSize が 0 になり真の長さは圧縮データ後ろの descriptor と中央ディレクトリにしか無い。旧
`parseZip` は LFH チェーンだけを辿り bit 3 で `throw` していたため、書庫全体が開けなかった (JS のみ・Wasm 不変)。

- **根治 = 中央ディレクトリ (EOCD → Central Directory) を正典に読む**。CD には常に正しいサイズと位置が
  入るので、data descriptor 付き zip でも各エントリを確定できる。CD が見つからない (ストリーム生成 zip 等)
  ときだけ従来の LFH チェーン走査にフォールバック (`web/player/archive.js`)。実 unzip と同じ「真の長さの
  所在地は中央ディレクトリ」という設計に寄せた。ZIP64 は範囲外で LFH へ落とす。
- **同書庫は一部の日本語名に bit 11 (UTF-8 名フラグ) を立てていた** (半角カナ「ｵﾘｼﾞﾅﾙ」+ 漢字「君ヶ代」)。
  MEMFS の規約は「名前 = 生 SJIS バイトの latin1 写像」なので、UTF-8 名は一度 Unicode に直してから SJIS
  バイト列へ再符号化してネイティブ SJIS 名の zip と同じ表現に揃える。SJIS エンコード表はブラウザ/Node
  共通の `TextDecoder('shift_jis')` を全 SJIS バイト空間に通して逆引き Map を作る (自己完結・追加データ不要・
  CP932 と同写像、`sjisEncoder`)。
- ディレクトリエントリ (名前が `/` で終わる) は skip し、書き出し側が親ディレクトリを作る方針に統一
  (旧 LFH 経路で dir マーカを `FS.writeFile` しようとする地雷も解消)。
- 検証: 実 `MUAP641.zip` = 97 CD エントリ → 88 ファイル全てが CD の原サイズに完全一致で展開、起動 `MUAP.BAT`
  と日本語名 8 件 (表示復元 OK) を確認。回帰 = `tools/zip_test.js` 新設 (合成 zip で CD 経由 / data
  descriptor / bit11 UTF-8→SJIS / dir skip+ネスト / EOCD 無し LFH フォールバックの 5 経路、全 PASS)。
  `games/` は再配布不可でコミットできないため、これらの経路は自己完結の合成 zip で守る。

## [本番デプロイ後のホットフィックス 2 件 (無限DL / リバーブ低域ビビり)] — 2026-06-14

SF2/TSF を本番 (quubee.pages.dev) に出した後、ユーザー実機で見つかった 2 件を修正 (いずれもデプロイ済・確認済)。

- **① SF2 の無限ダウンロード (致命)**: Cloudflare Pages は**存在しないパスにも 200+HTML (SPA フォールバック) を
  返す**ため、分割パートを「`soundfont.sf2.NN` を 404 まで連番取得」していたロジックが終端せず、`.02,.03…` と
  HTML を延々取得し続けた (ユーザー報告: 100MB 超で中断)。`deploy.sh` が分割時に `soundfont.json` マニフェスト
  (パート名一覧) を出力し、`bridge.js` はそれで個数を確定して取得するように変更 (404 非依存)。単一ファイル経路
  (ローカル) は不変、RIFF 検査も維持。
- **② リバーブの低域共鳴 (「ぼわんぼわん/重いビビり」)**: 密度の高い曲 (東方封魔録「She's in a temper」) で
  ビビり。`qbDebug.midifx(0)` で消える=reverb 起因と確定。真因はレベルや高域でなく、**バスをフルレンジで
  リバーブに送り comb が低域でブーミーに溜まり共鳴+飽和**していたこと (ミックスの古典的やらかし)。**根治 =
  リバーブ入力に 1-pole HPF (~400Hz) を入れ低音を comb に入れない** (リバーブ送りの定番 EQ)。低域を断った分
  残響は維持。耳での A/B 調整で収束し、最終ミックス定数 (`native/qb_tsf.c`、全て tunable):
  `QB_OUT_SCALE=8000`(soft-clip KNEE=24576 以下に保つ headroom)・`FX_REV_WET=0.40`・`room=0.70`・
  `damp=0.30`・`FX_REV_HPF=0.05`。
- 教訓: ①「Pages は欠落パスに 200 を返す」前提でフロントの終端判定を組む (404 に頼らない)。②「特定の曲だけ
  低域がビビる MIDI+全体リバーブ」= リバーブ送りに低音が入っている → damping/レベルでなく**入力ハイパス**で断つ。
  回帰: mpu_midi / midi_fx (reverb 存在比、HPF で低域を削る分 閾値 1.25→1.12) / midi_serial 全 PASS。

## [適応オートクロックを既定 OFF に (multiple=20 固定)] — 2026-06-14

SF2 移行でクリアな音色になったことで**音楽のテンポもたつき**が顕在化。`qbDebug.autoclock(0)` で全体が快適・
Ray(FM) もテンポ安定とユーザー確認 → オートクロック ON の実害が判明したため既定 OFF に。

- **真因**: オートクロックは host に余裕があると CPU 倍率を 20→42 に上げる「快適化」だが、倍率↑で run_frame が
  重くなり、音楽再生中(ドライバの timer ISR が活発)に **producer(rAF 駆動の run_frame)/consumer(DAC pull)の
  継ぎ目でオーディオバッファが枯れ**、音楽がもたつく。MIDI 限定でなく FM(Ray) でも出ていた(クリア音色で初めて気づいた)。
- **得 < 害**: 倍率を上げる利得は元々小さい(大半のゲームは HLT 待ちで倍率ほぼ無影響=「静的バンプは低価値」)。
  過去にも倍率↑で問題(vsync ロックの遷移バースト速すぎ→ceil 60→42 に下げた前科)。
- **変更**: `web/player/bridge.js` の `autoClock.enabled` を `true→false`(JS のみ・Wasm 不変)。engine 既定 multiple
  も PCBASEMULTIPLE=20 なので **OFF=起動から 20 固定で安定**(追加初期化不要)。`qbDebug.autoclock(1)` /
  `qbDebug.multiple(N)` は速さが欲しい稀な CPU 律速タイトル用のオプトインに格下げ。
- **multiple=20 の実機換算**: realclock = 2,457,600Hz × 20 ≈ **49MHz**、i486 級コア → **486DX2-50 級**(1993-94 の
  PC-9821 A-mate/X-mate クラス)。autoclock の ceil=42 は ~103MHz 相当のオーバークロックだった。

## [MIDI 合成を TinySoundFont + SF2 に差し替え (VERMOUTH 引退)] — 2026-06-14

MIDI 音色の根本対策。freepats(GUS .pat) は GM 128 中 72 音色しか無く、SC-88 想定曲のパートが欠落していた。
完全フリーかつ高品位な音色は SF2/SFZ 形式で VERMOUTH(GUS)は読めないため、**合成エンジンを VERMOUTH から
TinySoundFont (TSF, MIT, 単一ヘッダ) に差し替え、SF2 (GeneralUser GS) をネイティブ再生**する。ユーザー方針
「VERMOUTH にこだわらず実装が素直になる方へ」に沿った選択。

- **エンジン**: `native/third_party/tsf.h` (TinySoundFont) を導入。`native/qb_tsf.c` が cmmidi.c の呼ぶ
  小さな API (midimod_/midiout_ 群) を TSF 上に再実装 (MIDI バイト→tsf_channel_* / tsf_render_float)。
  NP2kai コアの `sound/vermouth/*.c` はビルドから除外 (`set(VERMOUTH_SOURCES "")`)。cmmidi.c / qb_commng.c /
  qb_vermouth.c の継ぎ目は不変 (型は vermouth.h の薄い公開型を流用)。
- **音色**: GeneralUser GS v2 (GM/GS 互換、再配布可の寛容ライセンス、~32MB)。**全 128 音色 + GS ドラムキット**で
  パート欠落が解消。SF2 はフィルタ/エンベロープ付きで freepats より音質の天井が高い。
- **エフェクト**: GS パート別センドは TSF が内部ミックスのため不可 → **全体リバーブ (Freeverb)** を出力に一律適用
  (qb_tsf.c、`midiout_fx_setenable`/`qbDebug.midifx(0|1)` で on/off)。コーラス/ディレイは一旦非対応。
  ユーザー了承済み (「全体リバーブで可、音質の底上げが効く」)。
- **乖離が減る**: VERMOUTH 用の `04_vermouth_gs_effects.patch` (コア +437 行) を **revert** — NP2kai コア改変は
  01〜03 (bios/calendar/pccore の小修正) のみに戻った。合成エンジン置換は native/ 側 (自前 MIT コード) で完結。
- **アセット**: SF2 はリポジトリ非同梱 (`.gitignore`)、`tools/setup_soundfont.sh` で取得、deploy.sh が dist へ同梱
  (Cloudflare Pages は 1 ファイル 25MiB 上限のため 16MiB 分割し、パート名一覧を `soundfont.json` マニフェストに出力)。
  ブラウザは遅延 on-demand fetch: 単一 SF2 (ローカル) → 無ければマニフェストのパートを連結 (いずれも RIFF 検査つき)。
  **重要: Pages は存在しないパスにも 200+HTML を返すため「404 まで連番取得」は無限ループになる → マニフェストで
  パート数を確定する** (2026-06-14 のホットフィックス。当初の連番 404 終端版は本番で無限 DL になった)。CREDITS に TSF(MIT)/
  GeneralUser GS を明記 (作者注記のサンプル出自留保も正直に記載)。別 SF2 への差し替えはファイル置換だけで可。
- **検証**: 既存 MIDI テストを SF2 経路に移行 (mpu_midi=note 発音・reset 跨ぎ / midi_fx=リバーブ ON が OFF の
  1.39x / midi_serial=RS-MIDI 2 サイクル peak 28524 未クリップ)。touhou FM 4/4・batch/batscript/xms/sgr 回帰ゼロ。
  freepats 専用だった midi_fallback_test は削除 (SF2 完全収録で不要)。**ブラウザ実機確認はユーザー側 (次)**。
- 既知の限界: SC-88 のエフェクト/独自音色と完全一致はしない (近似)。コーラス/ディレイ・パート別リバーブは未対応。

## [MIDI 音色フォールバック — freepats 未収録プログラムを近傍音色で代用] — 2026-06-13

MIDI モードで「音数が少なすぎる・ドラムしか聞こえない」(ユーザー報告、huma_ts2 の "She's in a temper!!"
等) の真因を特定し暫定対処。**リバーブやエフェクトのせいではなく音色データの欠落**だった。

- **真因**: 同梱の freepats (2006 opensrc.org 版) は GM 128 メロディ音色のうち **72 個しか持たない**
  (`web/assets/freepats/Tone_000/` に 72 .pat、cfg の bank0 定義も 72)。未収録の 56 個に**シンセリード
  (81 saw 等)・シンセベース (39)・パッド (89-93)・シンセストリングス/合唱 (50/51/52)・ブラス
  セクション (62/63)** など SC-98 系ゲーム音楽の主役が多数含まれる。VERMOUTH はそれらを指定したパートで
  `ch->inst == NULL` となり `voice_on` が `if (inst==NULL) return;` で**そのパートを丸ごと無音化**していた
  (ドラムは drumset 収録済で鳴るため「ドラムだけ」に聞こえた)。曲データの問題ではなくアレンジの大半が消えていた。
- **暫定対処 (Fix A)**: `progchange` (vermouth/midiout.c) に**近傍プログラム代用**を追加。bank0 にも音色が
  無い場合、番号が最も近い収録済みプログラムで代用する (GM は同系統楽器が番号順に並ぶので最寄り ≒ 同系統。
  例: 未収録 81 saw lead → 収録済 80 square lead)。これで**全パートが鳴る**ようになり「音数不足」を解消。
  本来の音色そのものではない暫定対処で、**本筋は完全な音色セットへの差し替え (Fix B、別途)**。
- **検証**: `tools/midi_fallback_test.js` 新設 — 未収録 prog 81 を progchange→note-on し、近傍代用で発音
  (peak 6228 ≒ 収録済 piano 6117。従来は baseline ~2048 で無音)。回帰ゼロ (mpu_midi・midi_fx 1.33x・
  midi_serial 2 サイクル PASS)。patch 04 に同梱。**ブラウザ実機確認はユーザー側**。

## [GS システムエフェクト (リバーブ / コーラス / ディレイ) を VERMOUTH に実装] — 2026-06-13

MIDI 音源 (VERMOUTH) が元来ドライ合成のみで、SC-88 想定の曲 (東方旧作の MIDI モード等) が無響で
素っ気なかったのを解消。GS の Reverb/Chorus/Delay を実装し「あの残響」を取り戻す (`04_vermouth_gs_effects.patch`)。

- **真因**: VERMOUTH は GS の Reverb/Chorus/Delay SysEx をパースしても `break;` で捨て、ボイスは
  ドライのまま出力バッファへ直接合成していた (センドバスの概念が無い)。CC#91/93 も保存していなかった。
- **実装 (センドバス + エフェクト DSP)**:
  - `_CHANNEL` に reverb/chorus/delay の send レベル、`_MIDIHDL` に `*fx` を追加。
  - `preparepcm` を変更し、各ボイスを per-voice scratch (vtemp) にミックスしてから dry (sampbuf) と
    各センドバスへ「チャンネルのセンド量」で分配する。**12 個の mix 関数は無改造** (dst を差し替えるだけ)。
  - `fx_process` がバスにエフェクトをかけ dry へ wet を加算: **reverb = Freeverb (8 comb + 4 allpass, stereo)**、
    **chorus = 三角 LFO 変調ディレイ** (chorus→reverb 送り対応)、**delay = stereo フィードバックディレイ**。
    内部 float、最終 wet 加算ゲインのみ実測キャリブレーション (FX_REV_CAL=9 で held note +33%)。
  - **tail 維持**: ボイス停止後も ~2.2s はエフェクトを回し続け、残響が切れないようにする (`fx->tail`)。
    完全無音なら従来通り即終了 (idle 時の CPU 浪費なし)。
  - **honor する GS パラメータ**: CC#91 (reverb send)・CC#93 (chorus send) のパート単位、GS SysEx の
    reverb type/level・chorus level・chorus→reverb・delay level、パート別 send (0x19/0x1a/0x1c)。
    GM/GS リセットで reverb send=40 が既定なので、明示指定が無い曲でも自動的に残響が付く。
  - `midiout_fx_setenable()` (VERMOUTH) → `np2kai_debug_midi_fx()` (bridge) → **`qbDebug.midifx(0|1)`** で
    全体 on/off。ドライ⇄ウェットの A/B 用。既定 ON。
- **複数音源の合成**: 既存の加算ミキサ (`streamprepare` がゼロ初期化バッファに各ストリームを加算) に
  そのまま乗る。reverb wet が peak を押し上げるが soft-clip が捌く (RS-MIDI 実測 28514→30141、未クリップ)。
- **検証**: `tools/midi_fx_test.js` 新設 (MPU 経由で note を撃ち、fx ON のサステインが OFF の 1.33 倍 =
  残響が積み上がることを A/B 確認)。回帰ゼロ — mpu_midi (peak 6117→11726)・midi_serial 2 サイクル・
  touhou 4/4・batch 14/0・batscript 51/0・xms・sgr・exec_env 全 PASS。**ブラウザ実機確認はユーザー側**。
- 既知の限界: SC-88 のリバーブは Roland 独自アルゴリズムなので完全一致はしない (残響の質感は近似)。
  reverb type/time の細部・insertion EFX (EFX) は未実装 (この年代の曲はシステムエフェクトが主で実害小)。

## [MPU-PC98 (MPU98II) MIDI を限定有効化 — huma_ts2 (東方封魔録) の MIDI(MPU) モードが鳴る] — 2026-06-13

東方封魔録 体験版 (`huma_ts2.lzh`) で OPTION→MUSIC を **MIDI(MPU)** に切り替えると無音だった問題を根治
(C + JS)。**ブラウザ実機確認済 (2026-06-13、ユーザー)**: 書庫ドロップ→game.bat 起動で freepats ロード→
ゲーム内 OPTION で MUSIC を MIDI(MPU) に切替えると発音。

- **真因 (複合 2 点)**:
  1. **MPU98II ボードが無効のまま**。`huma_ts2` の game.bat は MIDI ドライバ `mmd /D /K /M12` (KAJA の
     MIDI 音楽ドライバ、PMD の MIDI 版相棒) を常駐させ、これが MPU-PC98 (I/O 0xE0D0) を直接叩く
     (説明書: 「MIDI(MPU)…MPU が必要」)。だが現行 MIDI 実装は **RS-MIDI (8251 シリアル) しか繋いでおらず**、
     `np2cfg.mpuenable` は既定 0 のまま。`mpu98ii_bind()` は `mpuenable` が真のときだけ 0xE0D0 を attach
     するので、MMD が起動時に MPU を検出できず (オープンバス → MPU-401 ACK 無し)、MIDI 出力先が無かった。
  2. **レシピが MIDI と判定されず freepats が読まれない**。`batscript.js` の `MIDI_DRIVER_NAMES` が
     `middrv` 系のみで `mmd` を含まず、`usesMidi()` が false → VERMOUTH soundfont が未ロード。
- **修正**:
  - `native/bridge.c` — `np2kai_enable_midi_now()` が VERMOUTH ロード成功時に `mpuenable=1` /
    `mpuopt=0x82` (0xE0D0, INT2 = MPU-PC98 標準) も立てる。次の reset で `pccore_set`→`PCCBUS_MPU98`、
    `mpu98ii_bind` が 0xE0D0 を attach、`mpu98ii_reset`→`commng_create(MPU98II)` が VERMOUTH に結線。
    **enable_midi_now は MIDI レシピ Run 時のみ呼ばれる**ので、MPU の attach は「MIDI を使うセッション
    限定」(非 MIDI ゲームは mpuenable=0 のまま = 0xE0D0 未 attach・従来通り)。
  - `native/qb_commng.c` — MPU98II→VERMOUTH 経路を forever-singleton から **「destroy で release+NULL、
    create で作り直し」**に変更 (RS-MIDI serial と同型)。`pccore_reset` は `sound_reset`→`streamreset` で
    毎リセット登録済みストリームを全消去してから `mpu98ii_reset` を回すので、singleton だと 2 回目以降の
    reset で `sound_streamregist` が走らず MPU ストリームが永久に失われていた (= 旧実装のバグ)。毎リセット
    作り直すことで再登録され reset を跨いで鳴り続ける。`qb_vermouth_ready()` ゲートで freepats 未ロード時は
    idle stream を作らず com_nc に落とす。
  - `web/player/batscript.js` — `mmd` を `MIDI_DRIVER_NAMES` / `DRIVER_NAMES` に追加。
- **複数音源 (FM/BEEP/MIDI) の合成は適切と確認**: `streamprepare` がゼロ初期化バッファへ各ストリーム
  コールバックを **加算** (`vermouth_getpcm` も `+=`) し soft-clip するだけの素直な加算ミキサ。各 cmmidi は
  独立した MIDIHDL を持ち (共有は read-only な楽器バンクのみ)、idle な MPU ストリームは無音を加算する。
  **過去メモの「MPU+serial 二重登録で音量半減」は本実装では再現しない**: `midi_serial_test` (RS-MIDI を
  鳴らしつつ MPU も有効) で peak 28514/28363 と健全 (従来の serial 単独 25277〜27800 と同域)。
- **検証**: `tools/mpu_midi_test.js` 新設 (MPU-401 UART へ note-on を撃つ極小 COM を staging。MIDI OFF=
  baseline 止まり / ON=合成ピーク 6117 / reset 跨ぎでも継続)。回帰ゼロ — midi_serial 2 サイクル PASS、
  touhou_test 4/4 (TH02 huma_ts2 の FM 起動含む)、batch 14/0・batscript 51/0・exec_env・xms・sgr・
  find_sjis・create_sjis 全 PASS。

## [宣言 (About) — 初回訪問時に設計思想を日英で表示] — 2026-06-13

サイトを最初に開いたとき、QuuBee の設計思想宣言文をポップアップ表示する (JS/HTML のみ・Wasm 不変)。
「思想先行 (クリーン+敬意を使い方より先に)」のコンセプト方針 (2026-06-11 ユーザー決定) の実装形。
文面はユーザー執筆 + 推敲の合作で、論旨は ①ミッション一行 (文化継承のブラウザプレイヤー)
②対象/対象外の線引き (設計動機: 開発者自身の手で配布されたソフト。市販ソフトは目的でなく、
ブート機構を意図的に持たない=原理的に動かない) ③著作権クリーンの根拠 (HLE-DOS 再実装・BIOS 模倣・
フリーフォント由来 font.bmp・オープンソースエンジン NP2kai → 「フリーなライセンスに基づくものだけで
構成」) ④自己定義 (「エミュレータではない。文化を継承し、再発見するためのツール」)。

- **文面の設計判断**: 第三者への牽制は書かず「何であるか」の肯定形で線引き (引用されても単体で
  品位が保たれる)。能動ブロックがあるかのような表現を避け「機構を持たない」の設計宣言として正直に。
  ライセンス/フォントの固有名は本文に出さず (NP2kai のみ帰属表示として残す)、末尾にリポジトリ本体
  https://github.com/msonrm/quubee への参照 1 本 (CREDITS/LICENSE はそこから 1 クリック +
  「主張はソースで検証できる」オープンさ自体が説得力)。日英縦併記・各 1 画面以内。
- **実装**: 本文は `index.html` の隠し `<pre id="about-text">` (歓迎文と同じく site copy は HTML 側)。
  表示は既存の別窓ビューアモーダルを流用し、散文用 `#viewer-body.prose` (line-height 1.6・16px、
  実機風行間ゼロは AA/罫線用なので解く) + URL のみ実リンク化 (`target=_blank rel=noopener`)。
  初回判定は `localStorage` (`quubee_about_seen_v1` — 文面大改訂時はキーをバンプして再表示)。
  **既読は「閉じた」時点で記録** — 読まずに離脱した人には次回も出す。Esc/×/外側クリックで
  閉じる既存文法のまま。
- **続報 (同日、ユーザー指摘 3 点)**:
  - ① **宣言の表示を「紙」配色に**: 宣言は当時のテキストではなく現代の散文なので、実機の模倣
    (黒地白文字・行間ゼロ) はせず `#viewer-body.prose` をサイドバーと同じ紙系 (#fffdf6/#33302a) に。
  - ② **About 入口をヘッダ常設ボタン → 歓迎文内のリンクへ**: ファイル未オープン時のマニュアル部分
    (日英それぞれ) に「宣言を読む / Read the declaration」リンクを組み込み。歓迎文の退避/復元を
    textContent → **innerHTML** に変更しリンク要素ごと復元、クリックは textBodyEl への委譲で拾う
    (復元で要素が作り直されるため)。ヘッダの About ボタンは撤去。
  - ③ **リポジトリ上のドキュメント精査** (宣言のリンク先 README が古く誤解を招くため):
    - **README.md 全面書き直し** — 宣言と同じ論旨 (ミッション/できること/意図的にやらないこと/
      しくみ/ライセンス) に再構成。旧記述の害悪ノイズを一掃: 自己起動ソフト経路 (撤去済み機構)、
      Phase 進捗・「公式 3/4」、AudioWorklet/opngen/MIDI 既定 OFF (いずれも現状と不一致)、
      ビルド手順 (開発者向けは CLAUDE.md へ)。
    - **docs/concept.md 更新** — 記録済みのユーザー決定を反映: 呼び方の原則 (エミュレータと
      自称しない・思想先行・宣言)、**.qb 可搬ファイル断念 (2026-06-11) と永続化=ブラウザストレージ
      のみ**をプロダクト層/やらないことに明記、ディスクイメージ節を「機構を持たない」現状に、
      実装状況 (ベース完成 2026-06-12・Cloudflare Pages デプロイ済)、UI デザイン確定 (紙系)、
      適応オートクロック。
    - **docs/structure.md 全面更新** — ツリー現状化 (dos_xms/dos_shell_blob/qb_guestmem、テスト群、
      patch 3 本、docs 3 ファイル)、DOS 節を「2 系統」→ HLE-DOS 単系統に、サウンド節を pull 型/
      fmgen/on-demand MIDI に、ゲームパッド対応を反映、**「games/ の書庫はコミット」という
      ポリシー違反の誤記を訂正** (実態は /games/* 全 gitignore・再配布許可なき書庫は絶対コミット
      しない)、開発フェーズ節を現状の開発状況に置換。
    - **CREDITS.md** — boot.d88 のパスを移動後の `tools/testdata/` に修正 (デプロイ対象外を明記)。
- **続報 2 (同日、ユーザー指摘 2 点・ブラウザ確認待ち)**:
  - ① **View ボタンをファイル名の直後へ** (旧: 名前の左 — 気づきにくい)。名前を読んだ視線の先に
    View が来る配置。`#text-head-name` を `flex: 0 1 auto` (伸びない・長名は省略) にし、Save は
    `margin-left: auto` で右端のまま = View/Save 非隣接の原則は維持。
  - ② **新規ドロップ時の機械リセットを「走っていたときだけ」に** — 旧実装は openDropped→closeBundle が
    毎回 HELLO 再起動していたが、リセットの目的は「前のゲーム/TSR を止める」(2026-06-12) だけで、
    メモリ衛生は毎 Run の reset + pristine loader.d88 + staged 1 ショット消費が保証する。
    `machineAtIdle` フラグ (初期 true / loadLoaderDisk で false / resetToIdle 実行で true) で
    HELLO 待機中の無意味な再起動をスキップ (初回ドロップ・Stop 後・×後の再ドロップが静かに)。
    ゲーム実行中/自然終了後のドロップは従来どおり実リセットで止める。exit 監視の停止は無条件のまま。

/run (MEMFS) のファイルが取り出せず「セーブも Canvas-98 で描いた絵も閉じたら消える」問題に、
個別ファイル単位の出し入れを追加 (JS/HTML のみ・Wasm 不変)。設計判断 = **出入りとも ASCII 8.3 名
限定の対称ルール** (ユーザー決定): /run の名前正準形は SJIS 生バイトだが File.name/download 名は
Unicode で、読み戻しに Unicode→SJIS エンコーダ (ブラウザ非搭載) が要る。変換不要な ASCII 8.3 に
両方向を揃えることで「Save できたものは必ず ＋Add で戻せる」を保証し、一方通行の罠を作らない。

- **Save ボタン** (ビューアヘッダ、View の隣): タップ中 (表示中) ファイルを Blob→`<a download>` で
  ダウンロード。非 8.3/漢字名は無効化 + ツールチップで理由提示 (非表示にせず機能の存在は見せる)。
  対象は表示追従の `viewedEntry` (focusedEntry とは別 — EXE タップでビューアが動かない場合に
  「名前の隣のボタンがそのファイルを保存する」を守る)。.MAG デコード失敗時も生バイト保存可。
  /run ライブ反映は entry を同一性保持で更新するため、実行中にゲームが書いたセーブも最新が落ちる。
- **＋Add の単体ファイル受け入れ**: 既存振り分け (.lzh/.zip/イメージ/.com/.exe) に該当しない
  ファイルは、＋Add 経由 (append) に限り 8.3 検査して /run へ。違反は
  `Not a DOS 8.3 (ASCII) name: … — rename and retry` (ブラウザ DL の ` (1)` 付与で頻発するため
  リネーム誘導)。**新規 Open/ドロップは従来どおり弾く** — 誤ドロップで束を閉じない安全弁。
  ピッカーの accept は ＋Add 時のみ動的に無フィルタ化。同名異 case は既存エントリの表記に揃えて
  上書き (MEMFS は case-sensitive なので素直に書くと 2 ファイルできる)。
- **8.3 判定 `isDos83Name`**: base≤8 + ext≤3 (拡張子なし可)、DOS 有効文字 (英数+`!#$%&'()@^_\`{}~-`)、
  **DOS デバイス名 (CON/PRN/AUX/NUL/CLOCK$/COM1-4/LPT1-3) は拒否** (置けてもゲストの open が
  デバイス I/O に化ける)。机上テスト 20 ケース通過 (スペース/漢字/trailing dot/4字拡張子/デバイス名
  =拒否、`MUSIC_01.MML`/`HELLO!.X~` 等=受理)。
- 用途: セーブの書き出し→後日読み戻し (ブラウザストレージなしの往復永続化)、自作 MML/データの
  持ち込み、グラフィックエディタ作品の回収。「変更分だけ zip 書き出し」(状態のみエクスポート案) は
  将来の段階 2。**ブラウザ実機確認済 (2026-06-12、ユーザー): Canvas-98 で描いた絵を Save →
  一旦終了 → 再起動して ＋Add 読み戻し → 絵が復活** = 往復永続化の本命ループが成立。
- **続報 (同日): ヘッダボタンの空間対応を統一** (ユーザー指摘: Save/View 隣接は誤クリックする +
  「右端 = ファイルの読み書き」の連想) — **左 = 環境の開閉 / 右端 = ファイル入出力** に全ヘッダを
  揃えた。ファイラヘッダ: Open を右→**左端**へ (×書庫名と同じ側 = 環境を開く/閉じる)、＋Add は
  右端のまま。ビューアヘッダ: **View をファイル名の左**へ、**Save は右端** (＋Add と同じ側)。
  HTML 配置換えのみ・JS ロジック不変。
- **続報 2 (同日): View ポップアップのスクロール残留を修正 + ▦ Panel を仕切りの取っ手に置換**
  (どちらもユーザー指摘):
  - ① ポップアップを開くと**前回のスクロール位置のまま**になるバグ — `scrollTop = 0` は実行して
    いたが**モーダルが display:none の間に代入していた**のが真因 (非表示要素への scrollTop 代入は
    no-op + Chrome は再表示時に旧位置を復元)。表示後にリセットする順序へ修正。
  - ② canvas 右上の ▦ Panel オーバーレイ (opacity .35) は「見えるほど邪魔・控えめだと不可視」の
    ジレンマで実質発見不能 → 廃止し、**仕切り中央の取っ手 (エッジタブ)** に置換。クリックで
    **ゲーム画面の最大化⇄復帰** (シアターモード文法、ユーザー発案)。グリフは ▸ (パネルが右へ
    畳まれる方向)/◂ (戻る方向) を CSS `::before` で状態切替。**最大化中も仕切りは右端に細く残り、
    取っ手が両状態で同じ物理位置に居続ける** = 戻すボタンが行方不明にならない。幅調整ドラッグとの
    競合は mousedown の `e.target` ガードで回避、最大化中はドラッグ無効。歓迎文も差し替え。
  - ③ 歓迎文 (起動直後の操作説明) に**英訳を併記** (日本語の下に罫線区切りで追加)。`WELCOME_BODY` は
    起動時の textContent 退避なので JS 変更なしで閉じる/復元にも反映。

## [サイト側コードの棚卸し — 旧ディスクブート機構の撤去 + デッドコード/残骸の掃除] — 2026-06-12

サイト側 (web/) を「もう使わないデッドコード」「商用ソフト起動の窓口になりうる痕跡 (ディスク
イメージブート等)」の 2 観点でレビューし、検出 6 件を全て解消 (JS/sh/docs のみ・Wasm 不変)。
公開 UI からのブート導線が無いこと、diskimage.js が「ブートせず取り出すだけ」であることは確認済み。

- **旧ディスクブート機構 `loadDiskFromBlob` を撤去** (bridge.js): FDD A/B + HDD C/D への任意イメージ
  挿入+リセット (=ブート) のロジック一式と `np2kai_insert_hdd` cwrap・複数スロット管理 (slotPaths) を
  削除。ドライブスロット UI 撤去 (ccce1a5, 2026-06-01) 以来の死に経路で、再配線一発で「ユーザー画像
  ブート」が復活しうる形だった。`loadLoaderDisk` は loader.d88 専用に縮退 — 毎 Run pristine な内容を
  固定パス `/tmp/loader.d88` へ書き直して A: に挿入 (旧: 連番パス+旧イメージ unlink。前 Run の
  ゲスト書き込みを持ち越さない性質は維持)、挿入失敗は throw で Run ハンドラの catch に乗せる。
- **no-op の `driveEls`/`setDriveName` を削除し、エラー表示を復活** (bridge.js): `.drive` 要素は
  ccce1a5 で HTML から全廃済みでセレクタは常に空 = 初期化失敗・ディスク挿入失敗・最後の catch の
  エラーが**画面に一切出ていなかった**。`showFatal()` (Run バーのステータス行 + console.error) に集約。
- **`web/db` symlink + `db/games.json` を削除**: フィンガープリント DB 構想 (concept v3 で廃止) の
  残骸。コード参照ゼロなのに deploy.sh の `cp -rL` で実体化され**公開サイトに乗っていた**。
  batscript.js の言及コメントも書き換え。
- **FreeDOS `boot.d88` を `web/assets/` → `tools/testdata/` へ移動**: フロント未参照のテスト専用素材
  (bench_frame.js の CPU ベンチ題材 + diskimage_test.js の FAT12 再帰コーパス)。deploy.sh の個別除外
  行も不要になり削除。CLAUDE.md の構造図を実態に同期 (loader.d88/testdata 追記)。
- **diskimage.js `DISK_IMAGE_RE` に `fdd` を追加**: UNSUPPORTED_EXT の VFDD 明示メッセージが UI 振り
  分け (isDiskImageName) で堰き止められ到達不能だったのを解消 (nfd/hdb 等と同じ扱いに)。
- **空の `web/ui/` を削除**。
- 検証: `node --check` 3 ファイル / diskimage_test **30/30** / batscript_test **51/51** /
  bench_frame 81.2fps (insert_r=0、新パスで動作) / deploy.sh を一時 dist へ実行し
  **db/・ui/・boot.d88 が公開物から消えたこと**と loader/np2kai_boot/freepats の同梱を確認。

## [ファイラ UI 全面整理 — ヘッダ状態機械・完全リセット・選択 2 軸化・ラベル英語化 (プロダクト層パス第 2 弾)] — 2026-06-12

開発最初期のままだったファイラ UI をユーザーと対話的に再設計 (JS/CSS のみ・Wasm 不変、ブラウザ実機
確認済み)。方針 = 「できるだけシンプルで直感的」:

- **ヘッダを 2 状態の状態機械に (タブ的メタファ)**: 空 = 右に「Open」のみ / ロード済 = 左「× 書庫名」
  (×=この書庫を閉じる・confirm 付き) + 右「＋Add」。ロード中の Open は出さない (ドロップ=常に新規、
  ピッカー派は ×→Open)。書庫名は表示専用・無彩色の題字 (リンク誤認防止)。
- **完全リセットの一本化 `closeBundle()`**: /run+UI クリア + 歓迎文復元 + **機械を HELLO 待機画面へ
  リセット (`resetToIdle()`)**。従来は新規ドロップでもクリアでも**前のゲーム/TSR が左画面で走り続けて
  いた** (ユーザー指摘の「常駐が残る気配」は事実だった) のを根治。**Stop ボタンも機械リセットに**
  (旧: exit 監視停止のみ)。staged image は loader フックが 1 ショット消費済みのため再実行されない。
- **ドロップ = 常に新規** (ユーザー決定)。旧「ロード済みなら黙って追加合成」の隠れ仕様を廃止、重ね
  展開 (HD インストール/パッチ) は ＋Add ボタン経由に一本化。ドロップに confirm は付けない (意図的な
  操作で、毎回ダイアログは「書庫→即プレイ」を削ぐ)。× のみ confirm。
- **一覧の選択状態を 2 軸に分離**: 行背景 = 「いまタップ/表示中」(focusedEntry)、**アイコンの緑チップ
  (Run ボタンと同系色) = 「▶ Run の実行対象」** (selectedEntry)。旧仕様は実行対象だけ背景色で、テキスト
  閲覧時に何も示されず、解決不能 .bat タップ時に何も更新されない混乱があった。
- **アイコン専用カラム + グリフ統一**: 絵文字 (📁🖼) 全廃、本文フォントの幾何学記号に統一 —
  **▶=起動できるもの (EXE/COM/.bat 共通)** / ≡=テキスト / ▨=画像 / ▸=フォルダ。固定幅カラムで行頭の
  ガタつき解消。種別色は行に乗せアイコンと名前が同色に。.bat の太字は撤去 (ウェイト統一)。
- **自動選択を「一意なら選ぶ・曖昧なら選ばない」に統一**: 旧実装は EXE 複数でも先頭を黙って選んでいた。
  単一 .bat > 単一 .exe > (exe ゼロ時) 単一 .com。曖昧時のみ一言誘導 (`Multiple programs — select one…`)。
  実行対象切替時にステータス行をクリア (前対象の exited 等を残さない。誘導文はテキスト閲覧では消えない)。
- **ラベル/ステータスの英語化 (i18n フリー化)**: Open / ＋Add / View / × / ▶ Run / ■ Stop / ▦ Panel、
  `Loading…` `Launching…` `running` `stopped` `exited (code N)` `MIDI: downloading…` 等。説明的散文
  (歓迎文・confirm・ディスクイメージ対応外の理由・ツールチップ) は日本語のまま = i18n の際に一括切替。
- **ビューア細部**: ポップアップの暗幕 66%→20% + 背景 2px ぼかし + 影/枠強化 (埋没解消、黒いゲーム画面
  側は枠線が輪郭を担う)。Run バーは .bat 名のみ + ellipsis で Run/Stop 右端固定。「▷ 起動レシピ」前置
  行は本文と二重情報のため廃止 (batRecipeSummary 削除)。歓迎文上の「readme / テキスト」ラベルは帯ごと
  非表示に (ファイルを開いたら出現)。タイトル/ボタンのフォントを 14px に統一 (補助情報は 12px の階層)。

## [サイドバーを明るい配色に + Run バー簡素化 + テキスト拡張子追加 (プロダクト層パス)] — 2026-06-12

「ベースは完成」(同日のユーザー判断) を受けた最初のプロダクト層パス。concept.md の配色方針
(明るく=アングラのツールでなく文化事業に見える見た目) を UI に反映。JS/CSS のみ・Wasm 不変:

- **サイドバーを「明るい紙」系に反転** (`web/index.html`)。ゲーム画面 (左・黒) はそのままで、
  右パネルを温かみのあるオフホワイト基調に — 左=「当時の画面」/右=「現代の文化事業の窓口」の
  意図的コントラスト。ファイル種別色は意味を保って再調色 (dir=琥珀/EXE=緑/.bat=金茶 太字/
  テキスト=青)、フォントはパネル基本 13→14px・小要素 11/12→12/13px に拡大。インライン readme は
  紙に黒文字、**⛶ 拡大ポップアップは黒地・行間ゼロの実機風のまま** (現代的に読む↔当時の画面で
  読む、の住み分け)。
- **Run バー簡素化**: .bat 選択時に「FINALTY.BAT → FINMAIN.EXE %1...」と解決結果まで表示して
  Run ボタンを右へ押し出していたのを **ファイル名のみ** に (起動内容は .bat 本文がビューアに
  出ている)。Entry 名は ellipsis 省略で **Run/Stop は右端固定**。
- **ビューアの「▷ 起動レシピ」前置行を削除**: 本文 (`finmain %1 %2...` がそのまま読める) と
  二重情報のため。`batRecipeSummary` 関数ごと削除、`openText` の annotation 引数も撤去。
- **テキスト拡張子に man/hed/his を追加**: corpus 棚卸しで実在確認 (.man=マニュアル×4、
  .hed=BBS/Vector 配布のヘッダ紹介文 — **huma_ts2.hed は ZUN 本人の東方封魔録 登録票**、
  .his=更新履歴×2)。周辺文化の再体験 (差別化軸) の対象拡大。
- 回帰: batscript_test 51/51 (.bat 解釈は無変更)・bridge.js 構文 OK。ブラウザ実機確認済 (ユーザー)。

## [EXEC 子の SFT stale エントリに実ファイル全長を記録 (コードレビュー追補)] — 2026-06-12

セルフレビューで発見した整合性修正。`read_child_image` 化 (2026-06-11) の副作用で、EXEC された
**付加データ連結 EXE** の合成 SFT stale エントリのファイルサイズが「実ファイル全長」でなく
「ロードイメージサイズ」になっていた (例: finmain.exe なら 628KB でなく約 138KB)。実 DOS の
stale エントリは実サイズを持ち、PMD86 型の install-check (`SFT の +0x11 から自イメージ末尾の
シグネチャを照合`) が使う値なので、嘘の値より正直な実値 (honest-failure 原則)。

- **修正**: `read_child_image` に実ファイル全長の出力引数 (`fs_stat`) を追加し、
  `qb_dos_exec_load(…, file_bytes, …)` 経由で `qb_dos_sft_note_load` へ引き回す
  (`native/dos_int21.c` / `dos_loader.{c,h}`)。overlay (AL=03) は SFT を書かないので NULL。
- **実害は現状ゼロ**だった: 実際に SFT 自己照合する PMD86 は COM (全量読み = 元から正確) で、
  「EXE かつ付加データ持ちで SFT 自己照合」する corpus タイトルは無し。将来への正直化。
- **回帰**: batch_test に**サイクル 3b 新設** — 付加データ EXE (BIGRET.EXE 307,237B、ロード
  イメージ 37B) を唯一の EXEC にしたミニランで、SFT entry0 の FCB 名と +0x11 サイズが
  「実ファイル全長」になることを直接検証。**14/14 PASS** (旧コードなら 37 で FAIL する判別力)。
  batscript 51/51・touhou 4/4・sft/sgr/exec_env/xms/find_sjis/create_sjis PASS・
  bio100 triage ベースライン一致。
- **ブラウザ実機確認済 (2026-06-12、ユーザー)**: FINALTY (FINAL100.LZH ドロップ → finalty.bat) が
  修正後ビルドで動作、**音源 3 種 (FM=middrv -T3 / BEEP=finaltyb.bat / RS-MIDI=finaltyr.bat) とも発音**。
  ユーザー判断: 「フリーソフトのゲームの実行環境としては、ベースは完成として良いかも」。

## [拡大ビューア: VZ 流 %X タグリンク + 実機風タイポグラフィ] — 2026-06-12

readme ビューアの `⛶ 拡大` ポップアップ限定の QoL 2 点 (JS のみ・Wasm 不変、サイドバー側は不変):

- **%X タグをクリックでジャンプ**: 当時の readme は VZ Editor の HELP キー (カーソル下の単語で検索
  ジャンプ) を前提に、目次と本文見出しの両方へ `%A`〜`%O` 等のタグを置く手作りハイパーリンク慣習が
  あった (CANV2C30 canvas.doc が典型)。これをマウスに翻訳: ポップアップ内の同タグ 2 回以上出現する
  `%X` をリンク化し、クリックで「次の同タグ出現位置」へ巡回ジャンプ (VZ の検索と同じ意味論で
  目次→本文→目次と回れる)+着地点をフラッシュ。単発タグはリンク化しない (`100%`・.bat の `%1` 単発の
  誤爆防止)。実 corpus 検証 = canvas.doc 18 種リンク化 / life.doc・finalty.txt 誤爆ゼロ。
- **実機風タイポグラフィ**: line-height 1.4→**1.0** (PC-98 25 行モードは行間ゼロ = 罫線・アスキー
  アートが縦に繋がる)、font-size 14→18px (読みやすさ。80 桁 ≒ 720px が 900px 箱に収まる)。

## [EXEC の付加データ EXE 対応 + 合成 ROM の NEC 実機判定文字列 + COMSPEC — FINALTY/life100/Canvas-98 を根治] — 2026-06-11

ユーザー報告 3 件をそれぞれ別の真因として根治。3 つとも .bat インタプリタ自体は無実だった
(FINALTY/life100 の症状は .bat 経由でのみ出るが、原因は EXEC と BIOS ROM)。

**① FINALTY (Super Depth 2): デモから Space でタイトルに行かずロゴに戻る**
- **真因**: finalty.bat の `finmain %1..%5` が **EXEC の「ファイル全長 256KB 上限」で正直失敗**していた
  (シェルは EXEC 失敗でも次コマンドへ → finend → goto LOOP → findemo = ロゴ、が「ロゴに戻る」の正体)。
  finmain.exe は **628KB 中ロードイメージ 138KB** — PC-98 ソフトに多い「EXE 末尾に演出データを連結し、
  自分のファイルを開いて後読みする」慣用で、ファイル全長でバッファ上限判定するのは過剰制限だった。
- **修正**: `read_child_image` (`native/dos_int21.c`) — 実 DOS のローダ同様 **MZ ヘッダ記載のロード
  イメージ (header+body) + reloc 表だけを読む**。EXEC (AH=4Bh AL=00) と overlay (AL=03) の両方に適用。
  非 MZ (COM) は従来どおり (64KB 超は exec_load の検証が弾く)。
- なお finalty.bat の `IF ERRORLEVEL == 1 GOTO END` (`=` を区切り扱いする実 DOS 仕様の変種構文) は
  既存パーサが最初から対応していた。
- 回帰 = `tools/batch_test.js` にサイクル 3 新設 (合成 MZ 37B イメージ + 300KB 付加データ EXE の EXEC +
  `IF ERRORLEVEL == N` の遅延評価)。**12/12 PASS**。

**② life100 (ライフゲーム): exe 直起動は動くが x.bat 経由だと停止**
- **真因**: x.bat は `life -egc life.ref` を起動するが、life.exe (Turbo-C) 内蔵 BGI ドライバの機種判定が
  **E800:0000-0FFF を "NEC N-88" でスキャンする NEC 実機チェック** (Epson チェックの変種) を行い、我々の
  合成 ROM (`nosyscode`) にこの文字列が無く「NEC 機にあらず」→ EGC グレード判定に進めず grNotDetected(-2)
  で exit 255。直起動が動いたのは引数無し = 既定ドライバ (PC98.BGI) がこの判定を踏まないため。
  切り分け = `-egc` は直ステージでも同様に失敗 (= .bat 無実)、GRCG/EGC 機能プローブ・VRAM ページ独立性
  プローブ・BIOS ワークエリア (0:054C bit2=16色 / 0:054D bit6=EGC) は全て元から正常だった。
- **修正**: 実機 N88-BASIC ROM 同様、合成 ROM の E800:0DD8 (`neccheck` 著作権文字列、既存) の直前
  **0xE8DC0 に "NEC N-88BASIC(86)" を配置** (`core/np2kai/bios/bios.c`、patch 01 再生成。EPSON モデル時は
  従来どおり置かない・setbiosseed より前なのでチェックサム整合)。`-egc` が直ステージ・x.bat 経由とも起動。
  NEC 実機判定を行うソフト全般に効く。

**③ Canvas-98 (CANV2C30、bio100% 恋塚氏のグラフィックエディタ): 「環境変数COMSPECが設定されていません」**
- **真因**: 我々の env に COMSPEC が無い。Canvas-98 は外部プログラム起動の起点として COMSPEC を起動時に
  存在チェックし、無いと exit 5 で起動拒否する (canvas.doc 記載のエラー 5)。
- **修正**: `build_env` (`native/dos_loader.c`) の env を `COMSPEC=A:\COMMAND.COM` + `PATH=A:\` の 2 変数に
  (子 env へは変数部コピーで自動伝播)。**実ファイル A:\COMMAND.COM は置かない** — シェルアウトは EXEC が
  file not found を正直に返す (docs/dos_hle_gaps.md §3 に差異を明記)。**タイトルダイアログ
  (Canvas-98 1992/12/30 ©恋塚 [確認]) 表示まで headless 確認**。マウス操作なのでプレイ確認はブラウザで。

回帰: batch 12/12・batscript 51/51・touhou 4/4・exec_env/xms/find_sjis/create_sjis/sft/sgr/lzh_l1ext 全 PASS・
bio100 triage ベースライン一致。

## [東方旧作 4 作の恒久回帰テスト tools/touhou_test.js 新設 + 調査スクリプト退避] — 2026-06-11

**動機**: 東方マイルストーン (4 作ブラウザ動作) の headless 検証が `/tmp` の使い捨てスクリプト 17 本に
散在し未コミットだった (Crostini の /tmp は揮発)。看板成果の回帰ガードが消失リスクを抱えていた。

**`tools/touhou_test.js`** (新設・コミット): 4 作の e2e をブラウザ Run と同一経路で一括検証。
- TH02 封魔録 (通常 LZH): `archive.js parseLzh` (自前デコーダ) で展開 → /run へ latin1 (=SJIS 生バイト
  正準形) 配置 → 実 GAME.BAT を errorlevel 分岐インタプリタ (`buildStatements`→`stage_batch`) で起動
- TH03 夢時空 / TH04 幻想郷 / TH05 怪綺談 (自己展開 EXE): SFX をゲスト内実行で自己展開 (Y/Enter 散発注入)
  → **生成ファイル名の SJIS 正準形を検証** (U+FFFD/非 latin1 を FAIL) → GAME.BAT を同経路で起動
- 判定 = 描画到達 (色数≥8) かつ非終了。**初回 4/4 PASS** (TH02 colors=17 / TH03 16 / TH04 13 / TH05 16、
  SFX 抽出 ~830 フレーム・各 ~33 秒)。corpus 不在は SKIP (bio100_triage と同じ local-only 流儀)。
- 守っている根治の束: AH=63h DBCS / EXEC FCB parse / SJIS 名 open・find 正準形 / AH=4Bh AL=03 overlay /
  .bat errorlevel インタプリタ / DOS CON 0:0712h / 合成 SFT (各 CHANGELOG 2026-06-09〜11)

**調査スクリプト退避**: /tmp の一回性プローブ 17 本 (0:0712h 画面端ゴミ調査 10 本・SFT ハングデバッグ・
e2e 原型・PNG ダンプ等) + games/touhou 直下の 5 本を **`games/touhou/debug/` に集約** (README 付き、
git 外・ローカル保全)。恒久回帰は tools/touhou_test.js に一本化。

## [合成 SFT 実装 — TH03 夢時空の GAME.BAT ハング (pmd86 install-check) を根治] — 2026-06-11

**症状**: TH03 夢時空 (`yume_ts2.exe`) を SFX 展開 → GAME.BAT 起動すると、errorlevel 分岐で選ばれる
:ong4 枝の `pmd86.com /M8 /V0 /E2 /K` が `zun -4 -z` (2281 para) 常駐後に**無限ループで止まる**
(前セッションからの TH03 ブラウザ T3 ブロッカー)。

**真因 (zun は無実、我々の AH=52h の嘘構造体)**: pmd86 の install-check を実走レジスタ+逆アセンブルで
解明 — `AH=52h` (List of Lists) → **`les bx,[es:bx+4]` で first SFT ポインタを終端チェックなしで
follow** し (offset==FFFF の終端判定は 2 ブロック目以降のみ。RBIL 慣例どおりの実装)、各 SFT ブロックの
エントリ (DOS 5 形式: 0x3B 刻み・FCB 名 +0x20) から**自分の名前 "PMD86   COM" を探す**。我々は
LoL[+4] を `FFFF:FFFF`「無し」マーカにしていたため、FFFF セグメント先の**ゴミ count/next を辿る無限
走査**になっていた (ES=0xE60B 等、ROM 領域を彷徨うのを実測)。zun -4 -z の有無で挙動が変わったのは
ゴミの中身が変わるだけ (TH02 で「動いていた」のは偶然)。**チェーン先頭に「無し」は表現不能** —
[[feedback_hle_honest_failure]] の新例 (終端マーカの形をした嘘)。
さらに pmd86 は名前発見後、**エントリ +0x11 のファイルサイズから自イメージ末尾 16B のシグネチャ
"M.Kajihara(KAJA)" を照合**する (PMD86.COM = 0x706F バイト、末尾 16B がまさにこの文字列と実測一致)。

**修正** (`native/dos_loader.c` `qb_dos_sft_note_load` + `dos_loader.h` `QB_SFT_SEG=0x00B0` +
`dos_int21.c` int21_52):
- **正規終端された合成 SFT ブロック** (ヘッダ 6B: next=FFFF:FFFF / count=8、エントリ 8 × 0x3B) を
  linear 0xB00 (LoL/DBCS scratch の上・env の下の未使用域) に常設し、LoL[+4] がこれを指す。
- エントリには実 DOS 同様「**直近 EXEC/ロードしたファイルの stale エントリ**」(close 済 ref=0 だが
  名前・実ファイルサイズが残る — 実 DOS が EXEC の open→close 後に残すもの) を 1 本書く。
  loader-start (最上位 image、`g_stage.file_bytes` 新設) と AH=4Bh EXEC (子) で更新。FCB 名整形は
  DBCS-aware (SJIS トレイル 0x5C を '\' と誤認しない・ペアを大文字化しない)。
- pmd86 は自分の stale エントリを発見 → サイズ照合一致 → **実 DOS と同じ「正規インストール」経路で
  TSR 常駐成功** (keep=1884 para を実測)。

**検証**: TH03 通し (`games/touhou/th03_game_test.js`、ローカル) が **FAIL (colors=2 で永久ハング) →
PASS (16 色描画到達・生存)**。トレースで `zun -2`/`zun -4 -z`/`pmd86`/`zun -3` 全 TSR 常駐 → op.exe
到達を確認。回帰テスト新設 = **`tools/sft_test.js`** (nasm 合成 COM が pmd86 と同型の SFT 走査 →
終端・自己発見・サイズ一致を検証。旧実装ではハング=タイムアウト FAIL で判別力あり)。

**ブラウザ実機 T3 確認済 (2026-06-11、ユーザー)** — TH03 夢時空が書庫ドロップ→展開→GAME.BAT→Run で
プレイ可能。これにより **現在オフィシャルで入手可能な東方旧作体験版 4 作 (TH02 封魔録 / TH03 夢時空 /
TH04 幻想郷 / TH05 怪綺談) が全てブラウザで動作** (ユーザー確認)。「公式配布書庫そのまま・MS-DOS /
NEC BIOS 不使用」での達成 = QuuBee のコンセプト (著作権クリーン × お手軽) の代表的実証。
回帰ゼロ: batch 8/8・batscript 51/51・xms/exec_env/find_sjis/create_sjis/sgr PASS・TH02 通し PASS・
Ray 罫線/SGR 無傷 (PNG 目視)・bio100 triage ベースライン一致 (ALIVE20/RENDER4/BOOT4/WAIT2/EXIT0/
CRASH0/BUSY1、BUSY=DYNAMO16 は 0712h 修正時に容認済みの「むしろ改善」)。
あわせて `docs/dos_hle_gaps.md` 更新 (SFT の差異: open/create は SFT エントリを作らない) +
「セル単位 dirty-flag (`tramupdate[]`)」への用語修正 (本ファイル過去エントリ・CLAUDE.md・TODO.md・
コードコメント。2026-06-11 の機構確認で「行単位・詳細不明」が正確化された)。

## [SGR (ESC[...m) 実装 + ESC[>5 をカーソル制御に忠実化 — DOS コンソール出力の色を再現] — 2026-06-11

**動機**: corpus 走査 (全書庫のバイナリから ESC シーケンスを抽出) で、SGR が 30+ 本・`ESC[>5h/l` が
40+ 本で使われていると判明。SGR 無視 = DOS 経由のテキストが全部白 + **`ESC[7m` (反転) の「不透明セル」
が透明のまま** (黒被覆と同族の問題)。旧 `>5` の「テキスト面表示 ON/OFF」解釈は、ほぼ全ソフトが終了時に
送る `>5l` (カーソル復元) でテキスト面を消す地雷だった。

**実装** (`native/dos_int21.c`、NEC CON のセマンティクスは DOSBox-X dev_con.h の PC-98 実装と突合):
- **SGR**: tty に現在属性 `g_tty_attr` を導入し全 vram_put が書く。NEC CON は**毎シーケンス先頭で属性
  リセット (絶対指定方式)**。30-37=文字色 (ANSI RGB 順 → PC-98 GRB ビットへ写像)、**40-47=色+反転**
  (PC-98 に背景色は無い)、**17-23=NEC 別系色コード** (corpus の謎だった `ESC[21m` = 黄)、2=bit4、
  4=下線、5=点滅、7=反転、8/16=シークレット。空 param ("5;46;" の末尾) は 0=リセット (ANSI/DOSBox-X
  準拠 — Ray IV の曲タイトルが実際にこの形を送り、結果は白 = 従来の見た目が正)。
- **`ESC[>5h/l` = カーソル非表示/表示** (master.lib TEXT_CURSOR_HIDE/SHOW) に忠実化。DOS カーソルは
  描画していないので no-op。
- **0:071Dh (CON 現在属性) を維持** (0x711/0x712 に続く 3 バイト目のワークエリア)。
- 消去系 (ESC[2J/K、スクロール) は現在属性で埋める (CON 同等)。ESC c/ESC * は属性も既定へ戻す。

**検証**: 新設 `tools/sgr_test.js` (合成 COM が SGR 9 種を出力 → 属性プレーン直接検証 + `>5l` 後も
テキスト面が無傷なこと + CON ワークエリア 3 バイト)。回帰 = batch 8/8・batscript 51/51・xms/exec_env/
find_sjis/create_sjis PASS・bio100 triage 同等・TH02 黒被覆無傷。**Ray IV の作者名「紫水 ともゆき」が
データ通りマゼンタ表示になる** (ESC[35m) 等、色再現が corpus 全域に効く。

**ついでの調査 (INT 実需サーベイ)**: corpus 全実行ファイルの INT xx を集計。未対応で実需があったのは
**INT DCh CL=0x10 (ファンクションキー文字列の設定/取得) の 18 本のみ**で、fkey 行を描画しない我々の
設計では no-op で実害なし (0x711 で「非表示」を正直に報告済み)。INT 33h (マウス API) の実需ゼロ、
INT 60h/F2h 等は音源ドライバ TSR が自前で立てるベクタで対応不要。master.lib 主要モジュールの残ギャップは
①ジョイスティック (joymng 0xff 固定、案 B で対応可) ②BEEP 音楽 (bgm_* oneshot) ③`ESC[nL/nM` 行挿入/
削除 (蟹味噌 kani.exe が保持、未発火) の 3 点に絞られた。**うち ② BEEP 音楽は実測で既に動作と判明**:
TW212 の BEEP 版 (TWBEEP.BAT = twins2 単体、音源 TSR なし) を headless で流し `np2kai_audio_fill` から
PCM をキャプチャ → 約 17 秒の連続楽曲 (周波数変調矩形波 + 高速交互切替の多声テクニック) を波形で確認。
NP2kai のイベントベース BEEP モデル (sysport 0x37 → beep_oneventset、256 イベント/クロックタイムスタンプ)
が pull 型音声経路でそのまま機能している。残ギャップは実質ジョイスティック (案 B) のみ。


## [DOS CON ワークエリア (0:0712h) 初期化 — 東方の画面端ゴミ & Dynamo のテキスト残留を根治] — 2026-06-11

**症状 (ユーザー報告)**: TH02 封魔録・TH05 怪綺談のブラウザ実機プレイで、画面右端 (64px 幅・全高) に
ステージタイルのゴミ列、プレイフィールド左右にスプライト断片が常時表示される。実機動画 (YouTube) では
同領域は完全な黒 → バグと断定。

**切り分け (仮説の棄却、計測ベース)**:
- 「VRAM (グラフィック面) の裏表を区別していない」仮説 → **否定**。表示ページ (A4h→`gdcs.disp`→scrndraw の
  `np2_vram[0/1]` 選択) も描画ページ (A6h→`vramop` 再マップ) も正常。両ページの直接ダンプ (mem[] の HEAP 上
  ベースを IVT 256 バイトのシグネチャ探索で特定し HEAPU8 直読み = 再ビルド不要の調査手法) で、ゴミは
  **ゲーム自身が両ページに書いた静的データ**と判明 (書き込み途中フレームで両ページのバイト数が不一致 =
  バンキングは正しく分離)。GDC パーティション (SAD/LEN スクロール) も makegrph が正しく追従。
- GDC クロック 2.5/5MHz (エミュ界の定番設定) 仮説 → **否定**。NP2kai では dipsw は BIOS フラグ mem[0x54D]
  にしか影響せず、ポークしても変化なし。

**真因** (ReC98 = 東方旧作の完全逆コンパイルが正典):
- 東方は EGC blit 用の**タイルキャッシュを VRAM 右端 64×400px・両ページに常駐**させ
  (th02/main/tile/tile.hpp に明記)、**テキスト面の黒反転セル (attr 0x05 = TX_BLACK|TX_REVERSE) で全画面を
  覆って隠す** (`text_wipe()` = text_clear + `text_fillca(' ', 0x05)`。プレイフィールドだけ透明セルで穴開け)。
- master.lib `text_fillca` は塗る行数を **DOS CON ワークエリア `0000:0712h` (テキスト行数−1) から直読み**する
  (text_fillca.asm / txesc.asm `TEXT_HEIGHT`)。我々の HLE はこれを**未初期化 (=0)** → 塗りが `(0+1)×80 = 80
  セル = row 0` で切れて rows 1-24 の被覆が不在 → タイルキャッシュ/スプライト余白が露出。実測でも
  「f=716 に row 0 の 80 セルだけ attr 0x05 になる」現象と完全一致。

**修正** (`native/dos_int21.c` のみ):
- `qb_dos_tty_reset` で 0x711 (fkey 行表示状態)=0 / **0x712=24 (25 行)** に初期化。我々の tty はファンクション
  キー行を描画しないので「非表示・25 行」が正直な状態。
- ESC パーサに DOS CON 私用シーケンス **`ESC[>1h/l` (fkey 行 非表示/表示)・`ESC[>3h/l` (20/25 行)** を実装し、
  `tty_sync_conarea()` で 0x711/0x712 を追従更新 (master.lib `text_systemline_hide()` 等は INT 29h で
  これを送るだけ)。

**検証**:
- TH02 フルフロー (game.bat→op.exe) headless: text_wipe の被覆 80 → **2000 セル全面** (診断ハーネスで実測)。
- TH02 ゲームプレイ PNG: 右端ゴミ・HUD 左の縞・左端余白が全て黒に。HUD/プレイフィールド/GAMEOVER 無傷。
- **ブラウザ実機確認済 (2026-06-11、ユーザー)**: TH02・TH05 とも画面端が実機同様の黒に。**巻き添え救済 =
  Bio 100% Dynamo の起動時にしつこく残留していた上部テキスト (ドライバ常駐時の DOS 出力) も消滅** —
  dd_opn の text_wipe が全面で効くようになったため。master.lib 系全般に効く systemic 修正。
- 回帰: batch 8/8・batscript 51/51・xms/exec_env/find_sjis/create_sjis PASS・Ray 罫線無傷・bio100 triage 同等。
  DYNAMO16 が triage 上 BOOT→BUSY 化したのは「黒被覆が効いて初期化中の画面が正しく黒くなった」副作用で、
  ヘッドレス PNG で STAGE 1-1 プレイ到達 (2人分割画面+HUD) を確認 = むしろ改善。

**残課題 (別件)**: 我々の ESC パーサは `>5h/l` を「テキスト面表示 ON/OFF」と解釈しているが、master.lib では
**`>5h`=カーソル非表示 / `>5l`=表示** (TEXT_CURSOR_HIDE/SHOW)。`text_cursor_show()` を呼ぶゲームでテキスト面が
消える地雷の可能性 (TH02 は hide のみで無害)。要再調査。

## [ゲームパッド対応 — Gamepad API → キー変換 (JS のみ・Wasm 不変)] — 2026-06-10

**動機**: 東方旧作が動くようになったのでパッドで遊びたい (ユーザー要望)。

**事前調査 (方式選定)**:
- PC-98 の標準パッドは FM 音源ボード経由 (OPN レジスタ 0x0E)。NP2kai 内の経路は
  `board86.c opna_i18a` → `fmboard_getjoy()` → `joymng_getstat()` と現状でも全部つながっており、
  我々のビルドは SUPPORT_JOYSTICK 未定義のため `joymng_getstat()` がマクロで常に 0xff
  (無入力) を返しているだけ = **ネイティブ対応 (案 B) は qb_joymng.c に状態 1 バイト +
  bridge export を足すだけで可能** (将来課題として温存)。
- corpus 実測: **bio 100% は 21/36 書庫がパッド対応を明記** (「FM音源ボードのジョイスティックにも
  対応」) = 案 B の価値は実在。一方 **東方旧作 (TH02) はキーボード専用** (doc にパッド言及ゼロ、
  カーソル/テンキー + Z/X + ESC) → 東方に効くのはパッド→キー変換 (案 A) のみ。
- 採用 = **案 A 先行** (全ゲームに効く・JS のみ・デプロイだけで済む)。

**実装** (`web/player/bridge.js` のみ):
- `pollGamepads()` を rAF ループ先頭 (エミュレータ step 実行前) で毎フレーム呼ぶ
  (Gamepad API はイベントでなくポーリング型)。エッジ検出して既存 `np2kai_key_down/up` に
  NKEY を注入。複数パッドは OR 合成。パッド由来の押下はキーボードと独立の Set で管理。
- 割当 (standard mapping 前提): 十字キー (buttons 12-15) / 左スティック (axes 0,1、デッドゾーン
  0.5) → カーソル、ボタン 0→Z / 1→X / 2→Space / 3→Enter / 9(Start)→ESC。
- ビューア (モーダル) 表示中はキーボード同様ゲームへ送らない (全キー解放扱い)。
- 接続時にコンソールへ `[QuuBee] gamepad connected` ログ (Chrome はボタンを一度押すまで
  パッドを列挙しない仕様のため、無反応切り分け用)。

**検証**: ブラウザ実機で **TH02 (封魔録) と Super Depth が完璧に動作** (ユーザー確認 2026-06-10)。
headless 経路 (tools/*) は bridge.js を使わないため回帰対象外、構文チェックのみ。

**将来 (案 B、未着手)**: ネイティブ PC-98 パッド = SUPPORT_JOYSTICK 定義 + `qb_joymng.c` に
`joymng_getstat()` 実装 + `np2kai_joy_set(uint8)` export (アクティブ low: 上下左右/連射1/2/
ボタン1/2、連射合成や BTN_MODE 入替は `fmboard_getjoy` が処理済)。パッド・キーボード両対応
ゲームでの二重入力を避けるため、導入時は「既定 = B、A はトグル」構成にする。

## [ファイル名の正準形を確立 — ゲスト生成 SJIS 名の化け/衝突を根治 (fs_path_utf8 シム)] — 2026-06-10

**症状 (ユーザー報告)**: 東方旧作の自己展開書庫 (TH03-05、SFX .exe) を実行すると生成ファイルの日本語名が
文字化けし、game.bat が途中で止まる。

**真因**: ゲストが INT 21h (AH=3Ch create 等) で渡す生 SJIS パスを **C の fopen にそのまま渡していた**ため、
Emscripten がパスを UTF-8 として復号し不正バイトを壊していた。パス >16B では TextDecoder (非 fatal) が
不正バイトを **U+FFFD に潰す = 不可逆**で、「東」(93 60) と「残」(8E 60) が**同名 "�`" に衝突** —
w+b の create が別ファイルを切り詰め上書きし得る。≤16B では Emscripten の手書きデコーダが後続バイトを
巻き込んで別形に破壊。さらに U+FFFD 化した名前は FindFirst の fold (生 SJIS 比較) と永遠に不一致。
JS 展開経路 (archive.js = latin1 で書く) は最初から正しく、**未設計だったのは「C 側がファイルを作る」境界**。

**不変条件を明文化して統一**: MEMFS ノード名 = 「SJIS 生バイトを 1 文字 1 バイトで U+0000-00FF に写した
JS 文字列 (latin1)」。C 内部のパス表現は生 SJIS に統一し、変換は 2 箇所だけ:
- 読み (d_name→内部): 既存の `utf8_next_lowbyte`/`ci_equal_fsname`/`fold_fsname_to_sjis` (逆向きは実装済だった)
- 書き (内部→libc): **新設 `fs_path_utf8`** (0x80-FF → C2/C3 xx、`utf8_next_lowbyte` の逆写像で全バイト可逆) +
  **`fs_fopen/fs_opendir/fs_stat/fs_unlink/fs_mkdir/fs_rmdir` ラッパ群** (`native/dos_int21.c`)。
  open/create/DUP 再 open/delete/attr/EXEC/overlay/mkdir/rmdir/chdir/find の全 libc 呼び出しを置換。
- あわせて `ci_lookup` の found を生 SJIS に畳み (host パスを純粋 SJIS に)、`read_dos_rel`/CHDIR のパースを
  **DBCS-aware** に (トレイル 0x5C =「表」等を `\` 区切りと誤解しない、実 DOS 同等)。

**検証**:
- 新設 `tools/create_sjis_test.js`: ゲストが「東.DAT」「残.DAT」を AH=3Ch で作成 → 正準 latin1 名で別々に
  保存・内容無破壊・再 open round-trip。修正前は衝突/U+FFFD で FAIL する判別力あり。
- **TH03 (夢時空) SFX が headless で完走**: [Y/N] プロンプト応答 → 17 ファイル抽出、SJIS 名 5 本
  (お試し版.TXT/夢の人々.TXT/夢時空.TXT/夢時空1.DAT/夢時空2.DAT) すべて正準形・衝突なし。
- **TH03 GAME.BAT が分岐インタプリタで自動起動し、op.exe が SJIS 名データ「夢時空1.DAT」を open 成功・
  描画到達 (16色)** (pmd 枝の線形化で確認。TH02 GAME.BAT 通しも現ビルドで PASS = 回帰なし)。
- 回帰: find_sjis/batch 8/8/batscript 51/exec_env/xms/diskimage 30/lzh_l1ext 全 PASS、bio100 triage
  ベースライン完全一致 (ALIVE20/RENDER4/BOOT5/WAIT2/EXIT0/CRASH0)。

**残課題 (別系統)**: TH03 の自動選択枝 :ong4 の **pmd86.com が `zun -4 -z` 常駐と組むと install-check の
メモリ走査ループでハング** (同一バイナリ・同引数が TH02 では成功 = 名前と無関係の音源ドライバ相互作用)。
TH02 は影響なし。要別調査。JS 側 `dosPathToSlash` の 0x5C トレイル非対応も保留 (docs/dos_hle_gaps.md 参照)。

## [コードレビュー修正 5 件 — .bat パーサの正直化 + find の '?' 大小不一致] — 2026-06-10

直近の分岐インタプリタ + SJIS find 対称化のセルフレビュー (7 finder + 検証) で確定した 8 件のうち 5 件を修正:
1. **`%VAR%` 入り if 比較を null に** (`batscript.js parseIf`) — `set` 未対応のまま literal 比較で静的畳み込みすると
   無言の誤分岐 (実証: 両枝逐次実行) になっていた → substArg 後に `%` が残れば null = ① へ honest fallback。
2. **クォート無し空白入り比較の trim** (同) — `if %1 == FM goto fm` の正規表現キャプチャが `"%1 "` (末尾空白) になり
   条件が常偽 → trim して評価。
3. **stage_batch 失敗時の ① フォールバック** (`bridge.js`) — C 側上限 (96文/48cmd/echo 2KB/errorlevel≤255) 超過で
   throw して Run が完全失敗していた → false 返却で既存 ① 単一起動へフォールスルー (変更前の挙動を回復)。
4. **`dos_wildcard_match` の `?` が大文字に絶対マッチしない** (`dos_int21.c`、既存バグ) — `?` 分岐が生バイト vs
   小文字化バイトを比較していた ('A'≠'a' で false)。`SAVE?.DAT`/`????????.???` 型 FindFirst が全滅する状態だった
   (既存タイトルは `*`/完全名のみ使用のため未顕在)。比較スキップに修正。
5. **goto の語境界** (`batscript.js` 2 箇所) — `gotoxy 0 0` のような goto* 名コマンドが goto 文に誤分類されていた →
   `/^goto(\s|$)/`。
テスト: `batscript_test.js` に 6 ケース追加 (51/51)。報告のみ (未修正・低優先): 重複ラベル last-wins、
find 返却名の 8.3 超過切り詰め (ステージング時 8.3 正規化が本筋)、diskimage readChain の実読了長 subarray。

## [起動 .bat の errorlevel 分岐インタプリタ — Step 2-6 完了: 封魔録 GAME.BAT がそのまま自動起動 (headless)] — 2026-06-10

Step 1 (JS 文モデル) に続き残り全段を実装・配線し、**if errorlevel/goto 入り .bat の実インタプリタが全経路で動作**。
**実 TH02 封魔録 `game.bat` を一切手を入れずに parse→buildStatements→stage_batch で流すと、`zun ongchk` の返した
errorlevel 3 をラダー (`if errorlevel 5/4/3...`) が実行時評価して実枝 :ong4 を選び、`pmd86` 常駐 → `zun zunsoft.com` →
`op.exe` 起動・描画到達 (colors=17)** — 静的素通りでは原理的に不可能だった「検出結果で 6 分岐から 1 枝を選ぶ」が
correct by construction で成立。残るはブラウザ実機 T3 確認のみ。

**アーキテクチャ (設計どおり + 統合を 1 歩進めた)**:
- **Step 2 (C インタプリタ、`native/dos_loader.c`)**: ホスト側に文テーブル `g_batch_stmts` (cmd/echo/goto/iferr、
  最大 96 文・48 cmd) と PC を持ち、`qb_dos_batch_next_hook()` が解釈。`iferr` は **`(g_last_exit_code >= n) XOR neg`
  の遅延評価** (= 実 DOS の errorlevel 意味論、全終了経路で既設のためコスト 0)。`qb_dos_stage_batch()` が JS の直列化
  文列 (`C\tPATH\tARGS` / `E\tTEXT` / `G\tTARGET` / `I\tN\tNEG\tTARGET`、SJIS は生バイトで \t\n と衝突しない) をパース。
  ゲスト (シェル image) に置くのは**パス ASCIZ + cmdtail の文字列プールだけ**で、文テーブル・echo テキストはホスト側。
- **Step 3 (シェル改、`tools/dos_loader/shell.asm` + 新トランポリン 0xFEE90)**: 静的コマンド表ループを撤去し、
  「**far CALL F000:EE90 (QB_TRAMP_BATCH_NEXT、NOP+RETF = XMS entry と同パターン) で C へ『次コマンド?』を問い合わせ →
  AX=1 なら DX=path/CX=cmdtail で AH=4Bh EXEC → 繰り返し、AX=0 で 4Ch**」に。レジスタは毎周取り直すので EXEC 子の
  挙動に依存しない。blob 62 byte。`bios/bios.c` に case 0xFEE90 追加 (patch 01 再生成、reverse-check で冪等確認済)。
- **線形 ② 経路も同シェルに統合**: `qb_dos_stage_script` は内部で「cmd 文だけの文プログラム」に落ちる
  (`stage_shell_image` 共用)。外部契約・ログは不変で、ゲスト内の旧 count+offset 表が消えた分むしろ単純化。
- **Step 4 (配線)**: `np2kai_dos_stage_batch` export (bridge.c/CMakeLists)、`batscript.js serializeStatements`、
  bridge.js Run フローで **hasControlFlow → buildStatements → stageAndRunBatch** (null は従来どおり ① へ honest
  fallback / 制御フロー無しは従来 resolveSequence 経路のまま = 択一)。`batRecipeSummary` も分岐レシピは
  「if/goto 分岐 — errorlevel を実行時評価」+関与コマンド一覧表示に。
- **Step 5 (echo)**: インタプリタが echo 文で `qb_dos_tty_write` (新設、既存 `tty_putc` = ANSI/ESC/SJIS 対応) +CRLF。
  作者メッセージ (封魔録の「GAME [ﾘﾀｰﾝ] で、…」等) がセッションの流れの中で表示される。
- **設計に 1 点補強**: cmd を含まない文だけの循環 (`:A`→`goto A`) はフック内で無限ループ = **Wasm 凍結**になるため、
  問い合わせ 1 回あたりのステップ上限 (4×文数+16) を入れ、超過は正直にログ+セッション終了。**EXEC を挟むループ
  (FINALTY のデモループ等) は呼び出しごとに上限リセット = 制限なし**のまま (脱出は Stop)。
- セッション開始時の errorlevel を明示 0 化 (`qb_dos_reset_state`/loader-start で `g_last_exit_code` リセット。
  従来は前セッションの値が残り得た)。reset 再起動 (同 stage 再走) でも文 PC を先頭へ。

**検証**: 新設 `tools/batch_test.js` (**8/8 PASS**、loader 実ブートの end-to-end 2 サイクル) — ①逆順ラダー:
RET3.COM (exit 3) を `if errorlevel 4 / if not errorlevel 2` で判定し正解枝 WIN.COM のみ実行・誤答枝 LOSE.COM
不実行・echo が text VRAM に表示、②後方 goto ループ (FINALTY 型): 自ファイルの flag byte を書き換えて 1 回目
exit 0 / 2 回目 exit 1 を返す FLIP.COM (open/seek/write/close も踏む) で `:loop` が 2 周して脱出・WIN 到達。
回帰: batscript_test **45/45** (serializeStatements ケース追加)、exec_env_test (線形 ② が新シェル経由で PASS)、
xms_test、find_sjis_test、**bio100 triage ベースライン完全一致 (ALIVE20/RENDER4/BOOT5/WAIT2/EXIT0/CRASH0、
描画到達 24・動作確認 26/31)**。TH02 e2e は `/tmp/th02_bat_e2e.js` (未コミット)。

## [起動 .bat の errorlevel 分岐インタプリタ — Step 1: JS 文モデル `buildStatements` (基盤・未配線)] — 2026-06-10

封魔録など制御フロー入り .bat を**ドロップ→Run で自動起動**できるようにする作業の着手 (設計確定 + JS 側基盤)。
背景: 封魔録の `game.bat` は `if errorlevel N goto ongM` の**音源ボード判別ラダー**を持ち、現 `resolveSequence` は
制御フロー入りを丸ごと諦めて単発起動にフォールバックする → ドライバ TSR が常駐せず脱線する (headless 成功は
`/tmp/th02_smoke.js` で手動線形化したもので、ブラウザの自動経路では再現しない)。

**方針 (設計確定)**: static な「errorlevel 分岐は素通り」ヒューリスティックは**ラダーの並び順に依存して当たる運頼み**
なので採らず、**実インタプリタ**(返り値を読んで分岐評価し goto = correct by construction、多段/ループ分岐も成立)を作る。
所在は**C 側必須** (errorlevel は DOS セッション実行中にしか存在せず JS は列を投げたら最後まで戻らない)。
シェル(asm)は EXEC 発行役のまま残し、各コマンド後に **C へ「次は?」と問い合わせる**形。**`g_last_exit_code` は全終了
経路 (4Ch/INT20h/31h) で既にセット済み・AH=4Dh も実装済み**なので errorlevel 捕捉は追加コストゼロ。ループ上限は
**入れない** (脱出は Stop/リロード)。echo も同梱 (作者メッセージを既存 `tty_putc` に流すだけ、SJIS 対応済み)。
コンベンショナルメモリ圧迫なし (シェル常駐 8KB は既存コストで、実 DOS の COMMAND.COM+カーネルより軽い)。

**Step 1 (本コミット、`web/player/batscript.js`、純 JS・テスト済・未配線でアプリ挙動不変)**: `buildStatements()` を実装 —
レシピを `cmd/echo/goto/iferr` の**文ステートメント列**へ解決 (ラベルは「直後の文 index」に解決、`if "%N"==` はユーザ
引数で静的畳み込み、`iferr` は実行時評価用に n/neg/target を保持)。未対応 (`if errorlevel N <command>`・`if exist`・
`for`/`call`・未知ラベル goto・本体なし) は **null で ① 単一起動へ honest fallback**。共有パーサ `parseLine` の小バグ
(`echo.`/`echo` 単体が echo と認識されずコマンド落ち) も修正。`tools/batscript_test.js` に 5 ケース追加 (**44/44 PASS**):
降順ラダーの label→index 解決が**並び順非依存**・後方 goto ループ・文字列分岐の静的畳み込み・echo 保持・null フォールバック。

**残 (Step 2-6、詳細は [TODO.md] / [[project_bat_launcher_corpus]])**: ②C インタプリタ+ステージ拡張 ③asm シェル改+
新トランポリン+bios.c パッチ+blob 再生成 ④bridge.js 配線 ⑤echo 出力 (tty_putc) ⑥逆順ラダー含む end-to-end
headless テスト → その後ブラウザ実機 T3 確認。見積もり ~2 日 (errorlevel 捕捉が既存のため軽い)。


## [コードレビュー追随: SJIS 名 find 経路を open 経路と対称化 + diskimage サイズ無検証アロケーション堅牢化 + stale コメント修正] — 2026-06-10

ここまでのコードのレビューで見つかった 3 件を修正。回帰ゼロ (core 回帰 find_sjis/diskimage 30-0/exec_env/
batscript 33-0/xms/xms_clients/midi_serial PASS、bio100 triage 影響なし)。

**① SJIS ファイル名の find (AH=4Eh/4Fh) 経路を open 経路と対称化 (`native/dos_int21.c`)** — 2026-06-09 の
SJIS 名 open 修正 (`ci_lookup`/`ci_equal_fsname` が MEMFS の `d_name` (UTF-8) を生 SJIS バイトに畳んで比較) は
**open 経路だけ**で、**FindFirst/FindNext 経路が同じ修正を受けていなかった**。`dta_write_find` は `de->d_name`
(UTF-8) をそのまま DTA の 13 byte (8.3+NUL) 枠へ書いていたため、SJIS 名は (a) C2/C3 膨張で UTF-8 のまま入り、
(b) 8.3 枠でマルチバイト境界の途中で切れる。結果、ゲームが **FindFirst で得た名前を再 open すると open 側は生
SJIS を期待して不一致** (4 漢字名 = SJIS 12 byte ぴったりの名前は UTF-8 で 20 byte に膨れ、12 byte で切れて
**再 open が実際に失敗**)。`dos_wildcard_match` も非対称だった。**修正 = `fold_fsname_to_sjis` (既存
`utf8_next_lowbyte` 流用) で d_name を生 SJIS に畳んでから wildcard 照合・DTA 書き込みを行う** (`find_scan`)。
あわせて `dta_write_find` を **DBCS 対応** に (SJIS リードバイトの次 trail は 0x40-0x7E に `a-z` を含むので
大文字化しない / 12 byte 境界で 2 バイト文字を割らない)。host の `stat` だけは実ノード名 (UTF-8 d_name) で行う。
ASCII 名は恒等で従来と等価 (回帰なし)。**列挙→再 open する SJIS 名タイトル全般に効く** (現動作タイトルは固定
SJIS 名直 open のため未踏だった潜在バグ)。回帰防止に **`tools/find_sjis_test.js` を新設** — SJIS 名
`漢字漢字.DAT` を FindFirst→返却名で再 open する round-trip を検証 (修正前: result=0x01・DTA 名 UTF-8 切断で
FAIL / 修正後: result=0xAA・DTA 名 生 SJIS 無切断で PASS = 判別力実証)。これは [docs/dos_hle_gaps.md] の
「SJIS 名 open 修正」の find 版。

**② diskimage の readChain サイズ無検証アロケーション堅牢化 (`web/player/diskimage.js`)** — `readChain` が
ディレクトリエントリの**生 32bit サイズ**で `new Uint8Array(size)` を確保していた。ユーザがドロップした壊れた/
細工された画像だと巨大値 (最大 4GiB) で `RangeError` (汎用エラー化) か、確保可能だが巨大な値で MEMFS が膨張する。
**修正 = 確保前に `size` をデータ領域の物理上限 `clusters*spc*bps` (BPB 検証済で `vol.length` 以下) でクランプ**。
正規ファイルはデータ領域を超えないので truncation は起きない。信頼できない入力を直接食う層の防御。

**③ stale コメント修正 (`bios.c` = patch 01)** — INT 2Fh フックのコメント「XMS/EMS 需要プローブ (検出ログのみ、
応答は未実装=無しを維持)」は XMS Tier1 実装後 (2026-06-05) は実態とズレ (INT 2Fh AX=4300/4310 は有効時に
応答する)。XMS=Tier1 実装 (有効時は応答) / EMS=需要プローブのみ (不在を返す)、と正確に。submodule の live と
patch (`tools/np2kai_patches/01_dos_loader_hooks.patch` を live diff から再生成) を同期。動作不変・文言のみ。

## [東方封魔録(TH02)がステージ1プレイ描画まで到達 — SJIS 名 open の UTF-8↔latin1 不整合を根治 + AH=4Bh AL=03(Load Overlay)実装] — 2026-06-09

同日先行の「op.exe 脱線根治」の先で、**実オープニング描画と本編 main.exe の起動**を阻んでいた本質バグ 2 件を根治。
**東方封魔録が headless でステージ1フィールド (石畳+霊夢自機+HUD「霊撃○○○/残機/霊力/NORMAL」)・スコア 0→1580
加算・敵スプライト/弾幕/アイテム (P/S/B) 落下まで実走**することを PNG 目視で確認 (`animated=true`, exited=0)。
回帰ゼロ (コア回帰 exec_env/xms/batscript 33-0/diskimage 30-0 PASS、bio100 triage 完全同一
ALIVE20/RENDER4/BOOT5/WAIT2/EXIT0/CRASH0・描画到達 24/動作確認 26/31)。

**① SJIS ファイル名が永遠に open できなかった真因を根治 (`native/dos_int21.c ci_lookup`)** — Emscripten の
パス層と生 SJIS バイトの不整合が真因。MEMFS のノード名は frontend (`archive.js decodeName`) が **latin1 文字列**
(各 SJIS バイト→コードポイント) で書くが、C 側 `readdir` の `d_name` はそれを **UTF-8 エンコード**したもので、
0x80-0xFF のバイトは 2 バイト (C2/C3 xx) に膨らむ (例: "東方封魔.録" 先頭 0x93 → C2 93)。一方 DOS 側 (op.exe) が
INT 21h に渡すパスは生 SJIS バイト列なので、`ci_equal` の素朴 byte 比較が不一致 → op.exe がデータアーカイブ
「東方封魔.録」(457KB) を **19 回開けず画像ゼロ=色 6 止まり** (オープニング黒画面の真因)。
**修正 = 比較時に d_name (UTF-8) を 1 コードポイントずつデコードし下位 8bit (= 元の SJIS バイト) に畳んでから
DOS 名と突き合わせる** (`ci_equal_fsname` / `utf8_next_lowbyte`)。一致時に `found` へ書く実在名は d_name (UTF-8) の
ままなので、後段の fopen は Emscripten の `UTF8ToString` で元ノード名に戻り正しく開ける (round-trip)。**結果: 色 6→17、
INT 21h AH=3F read 26→311、オープニング 16 色描画。** SJIS 名データを直 open する PC-98 ソフト全般に効く汎用修正。
ASCII 名は従来の素朴比較と等価 (回帰なし、bio100 全 ASCII corpus が同一)。残: CREATE での新規 SJIS 名はまだ lossy
round-trip (読み経路=本ブロッカーは解決)、`read_dos_rel` の '\'→'/' は SJIS ダメ文字を誤分割し得る (latent、現 corpus 不該当)。

**② AH=4Bh AL=03 (Load Overlay) を実装 (`native/dos_loader.c qb_dos_overlay_load` + `dos_int21.c int21_4b_overlay`)** —
op.exe はオープニング後 **main.exe を overlay 読み込み**して本編へ遷移する (game.bat は `op` だけ呼び、op→main は
op.exe 内の AH=4Bh AL=03 で繋ぐ。従来 UNIMPL で AL=03 を弾いていたため op.exe が exit code 2 で諦めていた)。
AL=00 (EXEC) と違い PSP も MCB も作らず CPU も切り替えない: パラメータブロック ES:BX の +0=load_seg / +2=reloc_factor
を読み、子イメージを load_seg:0000 へロード、EXE の各 relocation セグメントに reloc_factor を加算、CF=0 で呼び出し元へ
戻る (呼び出し元が overlay 入口へ自分で far call)。境界・reloc 検証は exec_load と同流儀。**結果: main.exe (101KB,
reloc 920) が 095B:0000 にロードされ本編稼働 (exited=0, animated=true)。** overlay は汎用 DOS 機能で他ゲームにも効く。

**③ コードレビュー追随: `int21_3f_read` のコメント修正** — 「mem は 1MB 連続」→「2MB 連続」(`QB_GUEST_MEM_MASK`=
0x1FFFFF)。動作は `qb_mem_write` が正しくマスクするため不変、文言のみ。

**東方の現状: 封魔録 (TH02) は headless でステージ1プレイ描画まで到達。** 残: ブラウザ実機での T3 確認、
TH03/04/05 (自己展開 EXE) の SFX 取り込み (埋め込み LZH 展開)。

## [東方旧作(封魔録)の op.exe 脱線を根治 — EXEC で FCB1/FCB2 を構築 + INT 21h AH=63h(DBCS) 実装。あわせて DUP2 正直化・GS100 偽陰性解消] — 2026-06-09

コードレビュー由来の小修正 2 件 + 東方旧作を射程に入れる HLE 拡張 2 件。回帰ゼロ
(exec_env/batscript 33-0/xms PASS、bio100 triage 完全同一 ALIVE20/RENDER4/BOOT5/WAIT2/EXIT0/CRASH0)。

**① AH=46h DUP2 の標準ハンドル redirect を正直な失敗へ (`native/dos_int21.c`)** — dst が標準ハンドル
(0..4) への redirect 時、開いた FILE を捨てて成功 (CF=0) を偽装していた。我々は stdout/stderr=tty・
stdin=キーボード直結でハンドル番号による入出力先差し替え層が無いため、成功偽装するとゲストは「handle 1 を
ファイルへ向けた」と信じて書くが実際は tty へ流れ、狙ったファイルは空のまま → 遠隔破壊。CF=1/AX=6 (DUP2 の
文書化済エラー) で正直に失敗するよう修正。

**② GS100 (GINGER SNAKE) の triage 偽陰性を解消 (`tools/bio100_triage.js`)** — 残 EXIT 1 本の GS100 は
非互換でなく **triage が裸起動 (空 cmdline) していた偽陰性**だった。gsnake は `gsnake <1P> <2P> <wait>`
(gsnake.doc) の引数が必須で、無いと usage 表示して即終了する。`.bat` レシピ解決と同じ「作者文書化の起動方法で
起動する」原則で、GAMES エントリにオプションの第3要素 (必須 cmdline) を追加し単一 exe ステージで配線。
GS100=`'0 0 0'` で **EXIT→ALIVE (色13 anim)**。**新ベースライン EXIT=0・CRASH=0 (早期終了も BIOS 暴走も皆無)、
描画到達 24・動作確認 26/31、stretch 目標 20 ALIVE 到達**。

**③ 東方旧作(封魔録 体験版2)を射程に — op.exe の初期化脱線を根治。** ユーザーが games/touhou に東方旧作 4 作
(TH02 封魔録=通常 LZH、TH03/04/05=自己展開 EXE) を追加。headless smoke (game.bat の ong1 経路を忠実に線形化)
で調査した結果、2 つの壁を順に突破:
- **壁1: INT 21h AH=63h (DBCS リードバイトテーブル) が UNIMPL** で op.exe が「日本語環境でない」と判断し
  code=1 終了 → **実装** (`native/dos_int21.c int21_63_dbcs`)。PC-98=Shift-JIS 固定なので SJIS リードバイト
  範囲表 (0x81-0x9F, 0xE0-0xFC, 00 00 終端) を低位スクラッチに構築し AL=00 で DS:SI へ返す (RBIL の DS:SI 規約。
  op.exe の逆アセンブルで規約一致を確認)。日本語 DOS ソフト全般に効く汎用追加。
- **壁2 (真因): 起動ドライバ `zun.com` が常駐に失敗していた。** zun はサブコマンド名 (zuninit/zun_res/ongchk)
  を**コマンドテイルでなく FCB1 のファイル名フィールド (PSP:5D)** から読み内部表と CMPSB 比較するが、我々の
  ミニ COMMAND.COM 経由 EXEC は **FCB1/FCB2 を組んでいなかった** (PSP:5D が空) → zun が「未知コマンド」と判断し
  "No COM-Soft !!!" を出して終了 → op.exe が前提とする ZUN 常駐環境が立たず脱線 (CALL FAR で BIOS 領域へ)。
  **修正 (実機 COMMAND.COM faithful):** EXEC が caller 未指定時にコマンドテイルの第1/第2トークンを FCB1/FCB2 へ
  parse して子 PSP:5C/6C に置く (`native/dos_loader.c build_one_fcb`)。**結果: zun zuninit→TSR 常駐・zun_res→
  code=0・op.exe が脱線せず正常終了 (pc=0xfee30)。** FCB1 から引数を読む PC-98 ツール全般に効く汎用修正。
  ユーザーの「常駐ドライバがメモリ上にあることが前提条件では?」という読みが正鵠だった。

**東方の現状: 「reachable」から「op.exe が脱線せず走る」へ前進。** ただし headless では描画 6 色止まり (表示
タイミング/キー入力を伴わないため) で、**実際のオープニング描画・本編 (GAME) は次セッションの課題** (ブラウザ
実機での目視 + 残る壁の調査)。3 つの自己展開 EXE は SFX 取り込み (埋め込み LZH の展開) が別途必要。

## [MCB チェーンを実 DOS 同様に env→プログラム本体→空きの単一鎖へ — env ブロックを実 MCB 化、嘘の成功を排除] — 2026-06-09

「嘘の成功」の棚卸し (ユーザー指摘) で見つかった残存を、実 DOS に忠実な方向で根治。

**真因 (同セッションの GGL2 修正と同クラス):** `qb_dos_alloc_resize` は管理外ブロック (env ブロック等、
我々が MCB を持たない領域) のリサイズに `return 0` で**嘘の成功**を返していた (`AH=49h` free も同様に常に成功)。
env ブロックは PSP[0x2C] が指す実体で、TSR や通常プログラムが `AH=49h` で解放することが多い。嘘の成功は
ゲストに「解放/拡大できた」と誤認させる。

**修正 (実 DOS 忠実化):** これまで env・プログラム本体はチェーン外 (アリーナ起点より下) だったのを、
**実 DOS と同じく env ブロック (MCB@ENV_SEG-1) → プログラム本体ブロック (MCB@LOAD_SEG-1) → 空きアリーナ
の単一連続チェーン**に統合した (`native/dos_loader.c`)。
- `qb_dos_alloc_reset` が 3 ブロック (env owner=PSP / program owner=PSP / 空き Z) を構築し、チェーン先頭
  `g_first_mcb` = env の MCB (ENV_SEG-1) に。全 walk (coalesce / 確保 / free-owner / largest-free) と
  `AH=52h` 先頭 MCB をここ起点に。
- **GGL2 用に入れた PSP 拡大特例と `g_arena_base` を撤去** — プログラム本体が実 MCB になったので、self-shrink/
  grow は通常の MCB resize 経路 (末尾分割・隣接空き吸収) で実 DOS 同様に動く (last-fit で空けた直上を grow が
  吸収 = GGL2 が通る理屈は不変)。コードはむしろ簡潔化 (net 行数減)。
- **無効ブロックの resize/free は嘘の成功でなく `AX=9` (invalid memory block address) / CF=1 で正直に失敗**
  (`int21_4a_resize` は resize の戻り -2 を AX=9 に、`int21_49_free` は free 失敗を AX=9 に伝播)。

**結果:** 実行時の MCB チェーンが `0xEF(env,M,owner=PSP) → 0xFF(program,M,owner=PSP) → 0x1100(free,Z)` と
0xEF..0xA000 を連続被覆する faithful な形に (chain walk で確認)。env の解放/リサイズが正しく動き、先頭 MCB も
実 DOS 同等。**回帰ゼロ** — bio100 triage は **ALIVE19/RENDER4/BOOT5/WAIT2/EXIT1/CRASH0、描画到達 23・動作
確認 25/31 で前項と完全同一**、GGL2 タイトル到達・OZ/CZ 救済も維持、`AH=52h` を辿る SSP/SEENA2 も ALIVE 維持。
unit (exec_env/batscript 33-0/xms/xms_clients) PASS。ユーザーが想定した一時的な完動減は発生せず (忠実化が
純粋に上位互換だった)。教訓は [[feedback_hle_honest_failure]] に集約。

## [DOS メモリ確保ストラテジ (last-fit) を実装し GOGGLE-II を救済 + readme の SJIS 復号バグ修正] — 2026-06-09

bio 100% の残 EXIT のうち **GGL2 (GOGGLE-II)** を根治。あわせて 2026-06-08 の readme ビューアに入った
SJIS 復号の退行を修正。

**① GOGGLE-II が「.bg0〜9 を生成して exit code 3」だった真因 = DOS のメモリ確保ストラテジ (AH=58h) を無視していたこと。**
- 切り分け (headless INT 21h トレース + MCB チェーン walk、足場は `tools/` の使い捨て harness):
  - `.bg0〜9` (回転キャラ事前計算キャッシュ、計 570KB) の生成・読み戻しは健全。落ちるのは最後の `AH=48h` 確保 →
    例外ベクタ設定 → `AH=4Ch AL=3` の error-abort。
  - `AH=48h` の確保成功は **46 件で計 44KB しかないのに次の確保が `largest=0`** で失敗。exit 時に MCB チェーン
    先頭 (arena_base=0x1B33) を walk すると **sig=0x16 で破断** = チェーンが破壊されていた。
  - 真因: GOGGLE は各 `AH=48h` の前に **`AH=58h AL=01 BX=0002` (last-fit)** を設定し、確保をメモリ**上端**から
    取らせて本体直上 (0x1B33) を空けたまま **PSP ブロックを `AH=4Ah` でそこへ拡大**する慣用を使う。ところが我々の
    アロケータは **strategy を無視して常に first-fit (下端) 確保**するため、本体直上を埋めてしまい:
    - PSP ブロックの拡大要求 (本来 DOS なら隣が確保済みで失敗) に旧コードが**嘘の「成功」を返す** →
      プログラムが重なり領域へ書き込み **MCB ヘッダを破壊** → `largest=0` → exit 3。
- 修正 (`native/dos_loader.c` / `dos_int21.c` / `dos_loader.h`):
  - **`AH=58h` を実際に効かせる**: strategy を `g_alloc_strategy` に保持し (`qb_dos_set/get_alloc_strategy`、Run 毎に
    first-fit へリセット)、`qb_dos_alloc_request` が 0=first / 1=best / 2=last-fit を honor。**last-fit はブロック
    上端を確保し下側を空きに残す** (低位メモリを空けておく実 DOS 同等挙動)。
  - **PSP ブロック (seg 0x100) の 2 回目以降の `AH=4Ah` を正直化**: 直上のアリーナ先頭ブロックが空きで足りる時だけ
    吸収して拡大成功、確保済みなら実 DOS 同様に失敗 (AX=8/CF=1) を返す。嘘の成功で MCB を壊さない。
- 結果: **GOGGLE-II がタイトル画面 (「GOGGLE-Ⅱ / THE PTOLEMAIC GAME / PUSH TRIGGER TO START」) まで到達**
  (exit 3 クラッシュ → プレイ可能)。**副次効果で同じ last-fit を使う OZ100 (EXIT→ALIVE)・CZ102 (EXIT→RENDER)
  も救済** = systemic な修正。bio100 triage は **ALIVE19/RENDER4/BOOT5/WAIT2/EXIT1/CRASH0、描画到達 23・
  動作確認 25/31** (前回 ALIVE18/EXIT4・到達21/確認23 から EXIT 4→1)。回帰ゼロ (exec_env / batscript 33-0 /
  xms / xms_clients PASS、CRASH=0 で従来 ALIVE 群不変)。残 EXIT は GS100 の 1 本のみ。

**② readme/テキストビューア `decodeSjisText` (`web/player/bridge.js`) の SJIS リード/トレイル状態消失を修正。**
- 2026-06-08 の NEC 罫線→Unicode 変換でバイト単位走査に書き換えた際、`0x86` を常に「罫線リードバイト」と決め打って
  いた。だが `0x86` は SJIS の**トレイルバイト**にもなり得る (トレイル範囲 0x40-0x7E / 0x80-0xFC) ため、トレイルが
  `0x86` で終わる漢字の直後に罫線トレイル集合 (`a2 a3 a4 a5` = 半角カナ `｢｣､･` 等、readme 頻出) が来ると、前の漢字の
  リードが孤立して化け、誤った罫線を出していた。
- 修正: 通常の SJIS 2 バイト文字 (リード 0x81-0x9F / 0xE0-0xFC) はトレイルごと一緒に消費し、トレイル `0x86` を
  リードとして再走査させない。Node で衝突ケース (`82 86 a2` = "ｆ｢") が素の WHATWG デコードと一致することを確認。

## [Ray IV オープニング (RAY_IV.RAY) の黒画面を根治 — DOS read→VRAM 直ロードを正規 CPU 書き込みに] — 2026-06-08

**Ray を単体起動 (`RAY` / `RAY RAY_IV.RAY`) すると「音は鳴るが画面が真っ黒」**だった症状を根治。従来 CLAUDE.md/
CHANGELOG は「データ未指定が原因」としていたが、これは**誤り**で本質バグだった (ユーザー指摘)。

**切り分け (headless A/B、`tools/ray_png.js` / 調査用 `qb_ray_ab.js`):**
- **曲データ** (`SILK_FLD.RAY` 3KB) → Ray ロゴ・ピアノ鍵盤の展開グラフィック込みで**フル表示** (非ゼロ 234k/256k・9色)。
- **オープニング** (`RAY_IV.RAY` 49KB) → **完全な黒** (非ゼロ 0)。データを明示指定しても黒なので「引数忘れ」ではない。
- bare `RAY` は `RAY_IV.RAY` を自動ロードして同じ展開スピンループ (`0x110:0xb0xx`、2026-06-01 に局所化した箇所) で固着。

**INT 21h トレースで真因確定:** Ray のオープニングは画像ファイルを **INT 21h AH=3Fh read で PC-98 グラフィック VRAM
プレーンへ直接ロード**する (青 0xA8000 / 緑 0xB8000 / 輝度 0xE0000、トレースで dst=0xAF3B1/0xBEDCD/0xE79BA を確認)。
曲データは通常メモリ (seg 0x2B75〜) へ読んで CPU で描くため健全だった。**我々の read は VRAM 宛でも生 `poke8`
(`mem[]` 直書き) を使い、NP2kai の VRAM アクセス関数テーブル (`memvga0_wr8` / PEGC `vacc->wr8`、`address>>15` で
ディスパッチ) をバイパス**していた。結果:
- **(a) 表示 dirty が立たず**グラフィック面が再描画されない (テキスト面 dirty 問題のグラフィック版)。
- **(b) GRCG read 経路と不整合** — Ray 自前の「VRAM 上で展開」ルーチンが CPU read で**ゼロを読み無限スピン**
  (2026-06-01 の「展開ソース全ゼロ」の正体)。

**修正 (`native/dos_int21.c`):** バルク転送用ヘルパー `mem_put8` を追加し、**VRAM 窓 (テキスト/属性/CG 窓 0xA0000-
0xA7FFF・グラフィック 0xA8000-0xBFFFF・輝度 0xE0000-0xE7FFF) 宛だけ `memp_write8` (正規 CPU 書き込み) 経由**に、
それ以外は従来どおり高速な生 `poke8`。`int21_3f_read` をこのヘルパー経由に変更。実 DOS では VRAM バッファへの read は
VRAM ハードウェア (GRCG 等) を通るので、これが faithful な挙動 (生 mem[] 直書きが近道で壊れていた)。VRAM へ画像を
直 read してそこで展開する**全タイトルに効く汎用修正**。

**結果:** `RAY_IV.RAY` が**オープニング画像 (女性+「Ray」ロゴ+夕景の東京タワー) を 16 色で表示**、最終 PC が展開スピン
(`0xb0xx`) → 通常待ちループ (`0x8a76`、曲データと同領域) へ移行 (= 展開が完走)。**曲データは回帰ゼロ** (`SILK_FLD`
234k/9色で不変)。headless 回帰 = xms PASS / batscript 33-0 / diskimage 30-0。スクショ突合 `tools/ray_png.js`。

**副次効果 — bio 100% triage が改善 (回帰ゼロ・昇格のみ):** 同じ VRAM 直ロードを使う他タイトルにも効き、
`tools/bio100_triage.js` が **ALIVE 16→18・描画到達 20→21・動作確認 22→23** (CRASH 0 維持・降格ゼロ)。具体的には
**SEENA2** が RENDER(57色)→**ALIVE(232色)**、**POLA100** が BOOT(4色)→**ALIVE(9色)** に昇格。汎用修正の裏付け。

**共有ヘルパー化 + XMS Move への横展開 + 読み側対称化 (同日):** 同クラスの兄弟バグ (生 mem[] 直アクセスが
VRAM 経路をバイパス) を構造的に防ぐため、ゲストメモリアクセスを**共有ヘッダ `native/qb_guestmem.h`** に集約:
- **(A) 生アクセス `poke8/poke16/poke32/peek8/peek16` を一本化** — `dos_int21.c` と `dos_loader.c` が**各自に同一
  定義を持っていた重複を解消** (両 .c から削除しヘッダ参照に。PSP/IVT/env 等の構造化書き込み用、VRAM は通らない前提)。
- **(B) VRAM 窓判定** `qb_addr_is_vram` / `qb_range_hits_vram`。
- **(C) VRAM 対応バルク転送** — 書き `qb_mem_put8`/`qb_mem_write` (VRAM 宛は `memp_write8`)、**読み `qb_mem_get8`/
  `qb_mem_read` (VRAM 元は `memp_read8` で GRCG read モードを反映)**。
- 適用: `int21_3f_read` (DOS read) → `qb_mem_write`、**`int21_40_write` (DOS write、画面を file 保存する系) →
  `qb_mem_read`**、**XMS Move (`dos_xms.c` AH=0Bh) → src/dst のどちらが conventional VRAM でも正しく**
  (VRAM 非関与は高速 memmove のまま、掛かる時だけバイト単位で正規経路)。conventional 宛を生 memmove で書いていた
  XMS Move の潜在バグ (XMS に画像を貯めて VRAM へ block-copy する型) を予防。
- 回帰: Ray 220k/16色で不変・xms_test PASS・exec_env_test PASS (`dos_loader.c` の poke8 共有後も loader/EXEC 健全)・
  batscript 33-0。XMS↔VRAM 経路は corpus に実例が無く、Ray と同一 helper の再利用で by-construction 検証。

## [QoL — CTRL キー修正 + readme ビューア (NEC罫線→Unicode) + .MAG 画像ビューア] — 2026-06-08

互換性の長尾 (bio 100%) とは別軸の「快適に使う」フロント強化。**すべて JS/HTML のみ・Wasm 不変**、ブラウザ実機で確認済。

**① CTRL キーがゲームに届かない死にコードを修正 (`web/player/bridge.js`)**
keydown ハンドラ冒頭の `if (e.ctrlKey || e.metaKey || e.altKey) return;` が **CTRL 単体押下**でも発火し (押した瞬間
`e.ctrlKey=true`)、`PC98_KEYMAP` の `ControlLeft/Right → 0x74` に到達できず CTRL が永久に無効だった。**押下キー自身が
Control のときだけ素通し**させて 0x74 を送る分岐に変更 (`Ctrl+R` 等のブラウザショートカットは従来どおりブラウザへ委譲)。
keyup 側は元から修飾ガード無しなので対称に解放・スタックキー無し。

**② readme/テキストビューアの罫線崩れを根治 + 別窓ポップアップ**
- **真因 = 2バイト NEC 罫線 (SJIS 0x86xx = JIS 区9-12 の PC-98 固有 gaiji) を `TextDecoder('shift_jis')` も
  Microsoft CP932 も知らず U+FFFD に潰すこと** (両者 node/iconv で実測)。同形状が JIS83 罫線 (区8) にあり、区8 は WHATWG が
  U+2500 ブロックに正しく復号できる → **NEC 0x86xx → 同形の Unicode 罫線 (U+2500–U+254B) へ写像**する `decodeSjisText` を
  追加し `openText` に結線 (0x86xx だけ表で差し替え、それ以外は標準デコーダに委譲)。**写像表 (罫線ちょうど 32 字)** は
  NEC罫線→JIS83 変換ツール `trkei98.exe` の変換 LUT を正典に抽出 (オフセット 0x2c64↔trail 0xa2、A系=太線/B系=細線)、
  同梱サンプル `test98` の箱の幾何で全数検証 (細線/太線/混在分岐 ┯┠┝ まで一致)。1バイト罫線は SJIS 衝突で対象外。
- **別窓ビューア**: ファイル名行 (`#text-head`) 右端に `⛶ 拡大` ボタン → 大きめモーダル (`Esc`/外側クリック/✕ で閉じ、
  表示中はゲーム入力を抑止)。content-agnostic に作り画像も相乗りさせる設計。

**③ PC-98 標準画像 .MAG (MAKI02) ビューア (`web/player/magimage.js` 新規)**
自前デコーダ `QBMag.decode`。Magd v1.25 のソース (`magd25s.lzh`) を**仕様リファレンスに参照 (逐語移植せず・フォーマット
事実のみ。DOSBox-X 参照と同方針)**。アルゴリズム = コピー表 `pixeloffset[16]` (0=リテラル / 上位ニブル→左 word・下位→右 word、
コピー元 = 現在位置 − (dy·byteWidth + dx·2))、Flag A=MSB 先頭の連続ビット列、Flag B=列ごと行跨ぎ XOR 累積、
`units=(x1>>shift)−(x0>>shift)+1` (shift: 16色=3 / 256色=2)、パレット G,R,B 順 (R=p1,G=p0,B=p2)。16/256 色対応・堅牢化
(範囲外読みは 0 / 寸法上限 2048 / デコード失敗はテキストへフォールバック)。**`.MKI` は別系統デコードで未対応**。
- **検証**: 実サンプル `savefont.mag` (272×8、pixel 消費 230 がヘッダ値と一致) + `gbox.mag` (640×400・16色の実写
  「ESEQUISSE」) をクリーンに展開し、ブラウザ実機でも罫線・画像とも正常表示を確認。
- **UI**: `.mag` を `🖼` 表示、クリックで `#text-image` canvas にプレビュー (テキスト面と排他)、`⛶ 拡大` で同モーダルに
  大きく (アスペクト保持 `object-fit:contain`・ピクセル等倍・200 ラインは縦 2 倍)。副産物の独立 MAG デコーダは画面出力
  ground-truth テストにも転用可。

## [テキスト面の連続根治 — Ray IV の罫線 2倍幅 (PC-98 半角グラフィック 区9-11) + tty の TAB 未処理 + AH=58h] — 2026-06-07

**Ray IV** はデータファイル指定 (例 `RAY SILK_FLD.RAY`) でオープニングが表示されると判明 (従来 CLAUDE.md の
「画面黒のまま」はデータ未指定が原因だった)。その表示で**「Silk Field」のタイトル枠 (罫線) が横2倍幅に崩れて
折り返す**バグを根治した。

**真因 = PC-98 半角グラフィック (JIS 区9-11) を全角扱いしていた。** Ray は枠を NEC の半角罫線文字
(JIS X 0208 の空き領域 区9-11 / SJIS 0x86xx: `8652`=┌ `8644`=─ `8656`=┐ `8646`=│ `865a`=└ `865e`=┘) で描く。
これらは PC-98 では**半角=1セル幅** (全角の区8罫線とは別物) で、NP2kai `maketext.c` もテキスト VRAM セルの
低位 (=ku) ∈{9,10,11} を半角描画する。ところが我々の tty `tty_kanji_putc` は SJIS を一律 `vram_put_kanji`
(**2セル書き+カーソル2進め**) で処理していたため、半角罫線が「1文字=半角グリフ2個」に化けて横2倍になっていた。

- **修正①:** `sjis_to_jis` 後に **ku∈{9,10,11} なら `vram_put_kanji_half` で1セルだけ書きカーソルを1進める**分岐を追加。
  全角漢字(ku≥16)/半角ANK/区8全角罫線は不変。区9-11 を使う半角罫線ソフト一般に効く systemic な修正。
- **切り分け:** 崩れたセルが `vram_put_kanji` 出力形 (低位=ku, 高位=JIS2|0x80) の**同一隣接ペア** → 我々が2セル
  書いた証拠。tty バイトを一時 hex ログして Ray の生バイト (`86 44`…) を確定。framebuffer を PNG 化 (新ツール
  `tools/ray_png.js`) し実機スクショと突合。

**ついでに GBOX.COM (画面ユーティリティ) で同種のテキスト面 gap を2件発見・修正:**
- **修正②: tty が TAB (0x09) を未処理でグリフ化していた。** GBOX のヘルプ (`/?`) は各行頭に 0x09(HT) を置くが、
  我々の `tty_normal_putc` は CR/LF/BS しか処理せず TAB を文字として描いていた (行頭に謎グリフ+インデント無し)。
  実機 PC-98 の CON 準拠で **0x09→次の8桁タブストップへ前進** (文字は書かない) を追加。`0x07`(BEL) もグリフ化抑止。
  → GBOX ヘルプの行頭乱れが消え左カラムが正しくインデント。
- **修正③: INT 21h AH=58h (メモリ確保ストラテジ / UMB リンク) が UNIMPL だった。** GBOX の United モード (`/U`) が
  AX=5803h (set UMB link state) を呼ぶ。我々は UMB 無し・first-fit 固定なので、get には良性既定値・set は no-op 成功を返す
  ハンドラを追加 (invalid function を返すとプログラムが誤判定しうるため)。

**別件のコードレビュー修正も同梱:**
- `dos_xms.c`: `cmem16`/`cmem32` の上位バイト read を `& QB_GUEST_MEM_MASK` で囲い境界での1バイト配列外 read を封じる。
  `xms_free_query` にプール無効ガードを追加 (uint32 アンダーフロー誤報防止)。
- コメント整理: `bridge.c` の古い vol_master=65 記述を削除、トランポリン番地説明 (0xFEE50/60/70/80) を追記。

**検証:** Ray 枠が単線の正しい矩形に / GBOX ヘルプ整列 / 全角漢字 (紫水・ともゆき) 正常 / うさちゃん列車の
全角タイトル正常 / bio100 triage 完全同一 (ALIVE16/RENDER4/BOOT5/WAIT2/EXIT4/**CRASH0**、回帰ゼロ)。

## [INT 29h (DOS 高速文字出力) を実装 — master.lib の text_clear() を根治しテキスト残留を解消] — 2026-06-07

**Super Spartan (SSP101) 等で「ゲーム画面にタイトル文字が重なって残り続ける」症状を根治した。**
真因 = **`INT 29h` 未実装**。SSP のメニュー/ハイスコア画面の左上に「Super Spartan version 1.0 / Copyright(C)1995 …」
がゴーストする現象を headless で追い込んだ。

**追跡 (まず徹底的に切り分け):** ① テキスト消去/非表示の全経路 (INT 18h AH=0Dh / GDC `OUT 0x62,0x0C` STOP /
直書き `rep stosw` / ESC・CSI) が**正しく動作**することを単独テストで実証 (ユーザー提供の **GBOX.COM `/TF` で
画面が完全に消える**のが決め手)。② にもかかわらず SSP は banner を書いた後、char/属性/GDC SAD/textdisp ENABLE/
INT 18h/GDC コマンドの**どれにもテキスト消去の痕跡がゼロ**。③ ユーザー提供の **master.lib (mtlib22j) を逆アセンブル**
して核心判明 — **`text_clear()` (TXCLEAR.ASM) の実体は `INT 29h` で "ESC[2J" を 4 バイト送るだけ** (`mov al,1Bh/5Bh/32h/4Ah; int 29h ×4`)。
我々のローダは INT 20h/21h/2Fh/67h しかフックせず、**INT 29h は未使用ベクタ → IRET スタブ (no-op)** に落ちていたため、
master.lib の `text_clear()` が**完全に無効化**され、書いた文字が永久に残っていた。master.lib 製ゲーム全般に効く systemic バグ。

**修正:** INT 29h を「AL の 1 文字を CON (= 我々のテキスト VRAM tty) へ流す」フックとして実装。トランポリン
`QB_TRAMP_INT29 = 0xFEE80` (NOP+IRET) を追加 (`dos_loader.{c,h}`)、IVT[0x29] をそこへ向け、`bios.c:biosfunc` に
`case 0xFEE80 → qb_dos_int29_hook()` (`dos_int21.c`、`tty_putc(AL)`) を結線。"ESC[2J" は既存の CSI J (p=2) →
`vram_clear_all` 経路に乗る。INT 29h は DOS 標準の高速文字出力なので、これを使う他プログラムの画面出力一般にも効く。

**検証:** SSP のメニュー/ハイスコアの banner ゴーストが**完全消滅** (headless で row0/row1 が空白化、PNG 目視でも
クリーン)。回帰 = `exec_env`/`batscript 33-0`/`xms` PASS、bio100 triage は ALIVE16/RENDER4/…/CRASH0 で**従来同一**。
patch 01 (`01_dos_loader_hooks.patch`) を INT 29h ケース込みで再生成 (冪等チェック OK)。

**注 (KANI123):** 蟹味噌のハイスコア画面左上「KANI.SCR を作成」は別系統で、**KANI は INT 29h を一切使わない** (直書き)。
これは KANI.SCR が無い**初回起動限定**の作成メッセージ (本来の残留=セーブ拒否は 2026-06-06 の RTC Y2K 修正で解決済)。

## [INT 21h AH=52h (Get List of Lists) で master.lib 系を救済 + bio 100% triage 精緻化] — 2026-06-07

**Super Spartan (SSP101) が起動するようになった。** ブラウザで「banner 表示後にゲーム開始前で終了」する
症状を headless で追い込み、**真因 = `INT 21h AH=52h (Get List of Lists / SysVars)` 未実装**と特定した。

**追跡:** sspartan.exe (master.lib 製ランチャ) は banner を出し、グラフィック `sspartan.g00-.g19` を自己展開
(ファイル I/O は正常動作) した後、**ゲーム本体 `a:\sspartan.d98` (拡張子を偽装した EXE) を AH=4Bh EXEC** する。
その子が初期化中に **AH=52h を呼び、未実装 (`default`→CF=1) のため有効ポインタを得られず exit code 1** で諦め、
親もそれを見て終了していた。MIDI 無し直起動でも同一挙動 = MIDI とは無関係と確認。AH=52h は master.lib 系が
DOS 内部 (先頭 MCB を辿って利用可能メモリ算定) を覗くのに使う関数で、**実装すれば他の master.lib タイトルにも効く。**

**修正:** `dos_int21.c` に `int21_52_list_of_lists` を追加 (dispatch に `case 0x52`)。最小の合成 List of Lists を
低位 RAM (segment `0x00A0` = env `0x00F0` / PSP `0x0100` の手前の未使用域) に構築して ES:BX で返す。`[BX-2]` =
先頭 MCB は新アクセサ `dos_loader.c:qb_dos_first_mcb_seg()` (= `g_arena_base`)、DPB/デバイス系は `0xFFFF`「無し」、
NUL デバイスヘッダ・LASTDRIVE=5・max 512B/block を充填。負オフセット域確保のため BX=0x26。**一発で通り、SSP は
EXIT→ALIVE (headless で colors=16・anim・走行継続) に。回帰ゼロ。** dos_hle_gaps.md の実装済み AH に 52 を追記。

**bio 100% triage を精緻化** (`tools/bio100_triage.js`):
- **① .bat 入口解決:** ランチャ型 (音源ドライバ TSR + 本体) は従来「主 exe を裸ステージ」でドライバ未常駐の
  早期終了 → 偽 DEAD だった。`.bat` があれば `batscript.js` でレシピを解釈し、ブラウザと同じ `stage_script`
  経路 (ミニ COMMAND.COM が 1 セッション内で順次 EXEC) でステージ。→ MKD106(Markadia) DEAD→ALIVE、
  TWINS110 DEAD→RENDER、DYNAMO16(Dynamo 代表作) DEAD→稼働。
- **② PC 状態 3 分類:** 従来 `pc∈[0xE8000,0xFFFFF]` を一律「BIOS クラッシュ」扱いしていたが、この範囲は
  dos_loader.h のトランポリンを含み別状態が混在 (GBOX.COM スモークで判明) → **EXIT (0xFEE30=HALT_LOOP 正常終了)
  / WAIT (0xFEE10=INT21 内ブロック=入力待ち生存) / BIOS (neccheck 暴走)** に分離。DADA/YY は WAIT (生存) と確定。
- **新ベースライン: 描画到達 (ALIVE+RENDER) = 20/31、動作確認 (+WAIT) = 22/31、真の BIOS クラッシュ = 0。**
  → 31 本に本物のクラッシュは皆無 = HLE/BIOS は健全。`node tools/bio100_triage.js [filter]` で絞り込み可。

**`emscripten/build.sh` を堅牢化:** NP2kai パッチ適用が当たらない場合に WARN で続行していた (= 修正を欠いた
バイナリが黙って生成される) のを **hard fail (`exit 1`) に変更**。正典の再現経路として安全側に倒した。

**代表作の進捗:** NyaHaX'93 (NX93) をブラウザ実プレイで T3 確認 (`nx93.exe` 単体・改修ゼロ)。Bio_100% 代表作
4 本 (SuperDepth/Dynamo/NyaHaX'93/TURB) のうち SuperDepth + NyaHaX'93 が T3 確定。

## [蟹味噌テキスト残留を根治 — 真因は PC-98 RTC の Y2K バグ + 汎用 Y2K シム] — 2026-06-06

**蟹味噌 (KANI123) の「KANI.SCRを作成します / 形式が違います」テキスト残留を完全に根治した。**
同日の前エントリ「我々のバグではない・Phase 4 保留」は **誤りだったと判明し撤回** — 真因は我々が現在年
2026 を渡すことで踏ませる **PC-98 RTC の Y2K バグ**で、修正可能だった。

**追跡の決め手 = 外部リファレンスで循環論法を断った:** 描画/属性/色/モード/ST ビット/dirty-flag/SAD 幾何/
LZEXE を全否定し (色は 'A' を実描画して bit0=表示・bits5-7=GRB と実測。**拡張アトリビュートモードは grep で
存在せず・色デコードは無条件 8 色**)、行き詰まった所で **ユーザーが YouTube の実機プレイ映像を確認 →「左上に
最初から最後まで一切文字が出ない」**。これで「実機では出ない＝我々のバグ」と確定し、描画系の循環疑いが消えた。

**真因 (確定):** ゲームは日付を **DOS の INT 21h AH=2Ah でなく PC-98 ハードウェア RTC (μPD4990A →
`calendar.c`) から読む**。我々の RTC は host 時刻 (2026) で種付けされ、`date2bcd` が `year%100`、ゲームの
世紀判定が「BCD 下 2 桁 < 80 → 2000 年代」と解釈 → `2026-1900 = 126` の **3 桁年**。蟹味噌の KANI.SCR は
固定幅レコード ("YY/MM/DD") なので 3 桁年がフィールドを溢れさせ区切りを食い潰す → **再読込でゲームが自分の
出力を「形式が違います」と弾く → そのメッセージがテキスト面に残留**。(`162/07/13` の暴走は `cal_vofs` 仮想
カレンダオフセットの汚染由来。)

**修正 (汎用 Y2K シム):** RTC を読む唯一の出口 `calendar.c:date2bcd` で **年 >= 2000 → 1999 にクランプ**
(`tools/np2kai_patches/03_rtc_y2k_clamp.patch`)。BCD 下 2 桁が 99 ⇒ ゲームの世紀判定が必ず 19xx 側になり
2 桁を保証 (種/ドリフト/cal_vofs 汚染に関わらず常に効く)。種 `native/qb_timemng.c` と DOS `AH=2Ah` も同じ
1999 クランプ (月日・時刻は host のまま)。結果 KANI.SCR は `99/06/06 09:24:57` と正しい固定幅になり受理 →
**残留消滅・ブラウザ実機で確認済**。検証=`np2kai_debug_rtc_bcd` で RTC 年 BCD=0x99 を headless 確認。
**90 年代ゲームの日付依存セーブ全般に効く汎用対策** (年だけ 90 年代に固定される妥協はゲーム側の Y2K 制約)。

**ビルド系:** `emscripten/build.sh` のパッチ適用を **per-patch 冪等** に改善 (reverse-check で適用済み判定)。
パッチが 3 本に増え、bios.c マーカー 1 つで一括判定していた旧ガードでは新パッチが fresh build で漏れるため。

**デバッグ補助 (恒久):** `np2kai_debug_poke8` (peek8 の対) / `np2kai_debug_rtc_bcd` (RTC 日付 BCD 読取) /
`np2kai_debug_get_gdc_para` (GDC 表示幾何) / `qbDebug.watchTextRow` (row 内容変化の時系列記録)。本件の
属性・幾何・日付調査で実装し、今後の HLE/描画デバッグに有用。

## [蟹味噌テキスト残留の根因解明 (= 我々のバグではない) + HLE 副産物 (AH=29h / EXEC FCB→PSP) + LZEXE 動作確認] — 2026-06-06

**蟹味噌 (KANI123) の「KANI.SCRを作成します」テキスト残留を徹底調査し、原因を完全に切り分けた。**
結論: **QuuBee 側 (描画/HLE/ローダ) のバグではなく、kani.exe が HUD 描画前にテキスト面を再クリアしない
ゲーム固有の挙動**。ユーザー当初の「基本的なことができていない証拠」仮説は今回は外れ — エンジン・ローダ・
HLE・描画・LZEXE すべて正しく動作している。

**消去法で否定した容疑 (全てハードデータ + framebuffer 画像で確認):**
- **描画 ↔ NP2kai 食い違い**: 合成は 100% NP2kai `scrndraw`。`qb_scrnmng.c` は単なるサーフェス buffer。
- **dirty-flag / さめがめ型の明示クリア未通知**: 蟹味噌は HLE tty を一切通らず (AH=09h 皆無)、ゲームが
  text VRAM へ直接 CPU 書込。起動時の直接書込クリア (frame 242 で boot テキスト→空白) は機能している。
- **テキスト面 OFF 無視**: `np2kai_debug_get_textdisp` で全期間 `0x8a` (GDCSCRN_ENABLE=1)。ゲームは
  GDC STOP も INT 18h AH=0Dh も発行しない。NP2kai は両者を正しく honor する (gdc.c:308 / bios18)。
- **secret(非表示)属性**: row0 の attr=0xE1 (通常可視)。
- **SAD/表示幾何**: `np2kai_debug_get_gdc_para` で master GDC partition (gdc.m.para[12..19]) を観測 → 全期間
  SAD=0。ゲームはテキストをスクロール/ずらしていない。表示 row0 = VRAM offset 0。
- **first-run 限定 / KANI.SCR 作成失敗**: AH=3Ch で正常に生成 (429B、保存して再投入も検証)。有効 SCR を
  置いてもメッセージは残る。
- **kanipic.exe (タイトル表示) の不全 / LZEXE**: **kanipic.exe は LZEXE v0.91 圧縮 EXE** (`LZ91` @0x1C、
  reloc 0、e_minalloc 0x16b5)。framebuffer 画像でタイトル ("KANIMISO Ver1.23" + 球 + HIT ANY KEY) が
  **完璧に描画** = 我々のローダは **LZEXE 自己展開 EXE を正しく実行できている** (bio100 目標に追い風)。

**真の仕組み (確定):** ゲームは起動時にテキスト面を一度クリア → row0 に "KANI.SCR…" 直接書込 → 以降
二度とクリアせず、本編では HUD (`SCORE / <<KANIMISO>> / LEFT`) を**位置指定でフィールドだけ重ね書き**
(隙間は空白前提)。隙間に起動メッセージの漢字が残り、本編 HUD の score に被って化ける (画像で確認)。
PC-98 はテキスト面を常にグラフィック面の上に合成 (グラフィック優先命令は無い) ため可視化される。
残る不確実性 = 実機では「タイトル→本編」遷移でクリアが入るか初回限定で実機も被るか。断定には kani.exe の
逆アセンブルかブラウザでの遷移時 `qbDebug.textVram()` 観測が必要 (headless は本ゲームの入力が不安定で遷移を
踏めず)。**Phase 4 の既知美観課題として保留。**

**HLE 副産物 (調査の過程で実装、最初の仮説は外したが実 DOS 忠実化として独立に有用・回帰なし):**
- **INT 21h AH=29h (Parse Filename) 実装** (`native/dos_int21.c`): DS:SI の文字列を drive/8.3 に解析して
  ES:DI の FCB へ (AL フラグ準拠、`*`→`?` 展開、ワイルドカード有無で AL、SI 前進)。従来 UNIMPL の純加算。
- **EXEC が param block の FCB1/FCB2 を子 PSP(0x5C/0x6C) へ複写** (`dos_loader.c`): 親が AH=29h で組んだ
  FCB を子へ渡す実 DOS 経路。null ポインタの caller (.bat shell 等) は従来どおり複写せず (`if(fcb_lin)` ガード)。
- 回帰: `tools/exec_env_test.js` PASS / `tools/batscript_test.js` 33/0。

**デバッグ補助 (恒久):**
- `np2kai_dos_set_int21_trace(on)` (bridge.c): INT 21h 全コールトレース on/off (既定 OFF)。今後の HLE 調査用。
- `np2kai_debug_get_gdc_para(which,index)` (bridge.c): GDC para バイト読取 (which=0:master/1:slave)。
  テキスト/グラフィック表示幾何 (SAD/partition/pitch) のデバッグ用。

## [bio 100% 互換性目標を設定 + XMS 実クライアント検証 + EMS 据え置き判断] — 2026-06-05

**新目標「bio 100% 純ゲーム 31 本中 20 本を T3(プレイ可能)」を設定** (詳細・スコアボードは TODO.md)。
bio 100% は単一同人サークルのフリーソフト集 = ミッション中核。音源ドライバ・起動規約・エンジンを共有する
ため高レバレッジ。36 書庫を doc 精読で仕分け → 純ゲーム 31 (非ゲーム 4: コースエディタ/ランキングツール/
にゃん文字/WIP、重複 1: FINAT=FINAL=Super Depth 2)。

**ベースライン計測 `tools/bio100_triage.js`:** 全 31 本を headless でブートし framebuffer の色数+フレーム間
差分で到達 Tier を自動推定。**描画到達 (RENDER+ALIVE) = 20/31、アニメ動作中 15。** 既知動作の DEPTH/KANI/TW212
が全て ALIVE = 判定信頼。DEAD 8 本の大半は harness 都合 (音源ドライバ未常駐の早期終了 5 本 + テキストゲーム
DADA/YY の色メトリクス盲点) で真の非互換ではない → 真の射程 24〜28、20 は余裕。

**XMS の実クライアント検証 `tools/xms_clients_test.js`:** 実 DOS エディタ (AMEL/JED/5ds/MM46) を headless で
ステージして XMS とのやり取りを観測。**AMEL `/X` が Tier1 XMS 経由で 338KB を実確保・未実装 fn ゼロ・EMS 落下
ゼロ**を確認 (他 3 本は条件付き XMS で headless では初期化前に終了/待機)。

**EMS 据え置きを確定:** 全 54 書庫 (bio_100 + mem_test + 単発) を静的スキャン → **EMS-only (EMMXXXX0 あり・
XMS プローブ無し) はゼロ**。EMS を叩く 25 本は例外なく XMS も叩く = 我々の XMS にフォールバックして EMS 無しで
動く公算。EMS HLE (ページフレーム copy で重い) は現 corpus への効果が薄いため**据え置き**、需要プローブを
常設のまま様子見 (再評価トリガ = 実プレイ中の `memprobe.ems>0` or XMS 非対応の EMS 専用タイトル発見)。
根拠を `docs/dos_hle_gaps.md` に記録。

**XMS Move のハードニング (`native/dos_xms.c`):** `xms_resolve()` の conventional (handle=0) 経路に `start+len`
の境界チェックを追加。実 mem[] (2MB) 配列外への memmove (病的 length) を offset-invalid で弾き、Wasm 配列外
トラップ (エミュ即死) を防ぐ。EMB 側と対称化。回帰 = xms_test の conv↔EMB Move 往復で確認。

## [XMS (HIMEM 相当) Tier 1 HLE — 640KB の壁の外へ] — 2026-06-05

「実 DOS で HIMEM.SYS がロードされている」状態を素直に再現する XMS ドライバを HLE で実装。
**ブラウザ実機で AMEL `/X` が 338KB の拡張メモリを確保**することをユーザー確認済 (「オーバーレイにプロテクト
メモリを使用します」表示 + `qbDebug.xms()`)。`native/dos_xms.{c,h}`、既定 ON。

**動機 (需要サーベイ):** `games/mem_test` の 14 本を doc/binary スキャン → 拡張メモリ需要は実在 (XMS=VZ Editor/AMEL、
EMS=JED/mm46/5ds/FD)。多くは optional だが、AMEL `/X` は XMS が無いと `amel_NN.dat` オーバーレイをディスクから
何度も読み直す (XMS で消えるアクセス)。

**設計 (faithful HIMEM):**
- 経路 = ゲームが `INT 2Fh AX=4300h` で検出 (→`AL=80h`) → `AX=4310h` で driver entry 取得 (→`ES:BX=F000:EE70`)
  → その far アドレスを CALL FAR して `AH`=関数番号で各機能。entry は `dos_loader.c` のトランポリン (NOP+RETF,
  `QB_TRAMP_XMS_ENTRY`)。`biosfunc()` に case 0xFEE70 追加 (patch01 再生成)。
- **EMB は実拡張メモリ `CPU_EXTMEM`(32MB、`extbase = ext - 0x100000`) のサブ領域に first-fit 確保** (先頭 64KB は
  HMA 用に予約)。Move (AH=0Bh) は物理 memmove (handle=0 は conventional の seg:off)、Lock (AH=0Ch) は実 linear
  `0x100000+offset` を返す (ゲストが A20 を上げて memp_* でアクセスすれば同じバイトに届く)。
- 実装関数: `00`Version / `08`Query free / `09`Alloc / `0A`Free / `0B`**Move** / `0C`/`0D`Lock/Unlock / `0E`Info /
  `0F`Realloc / `03`-`07`A20。戻り値は XMS 3.0 契約 (成功 AX=1 / 失敗 AX=0+BL=err)。HMA (`01/02`)・UMB (`10/11`)・
  32-bit版 (`88/89`) は**素直に「無い」と応答** (BL=0x90/0xB1/0x80)。
- 既定 ON (= HIMEM 常駐想定)。`qbDebug.xms(0|1)` で A/B 切替 → `{enabled, handles, usedKB, freeKB}`。
  bridge `np2kai_xms_enable / np2kai_xms_stat`。

**検証:** `tools/xms_test.js` (nasm 合成 COM で 検出→entry→alloc→conv↔EMB の Move 往復のバイト一致を自己検証、
結果 0xAA@DS:0080) PASS。実証 = AMEL `/X` が実機で 338KB EMB を確保。回帰 = exec_env / batscript / lh5 / lzh /
diskimage / memprobe 全 PASS、ザルバール等も無傷。VZ は起動時クラッシュだが XMS 無関係の既存課題 (未 HLE の DOS 機能)。

## [XMS/EMS 需要プローブ — 拡張メモリ要求を可視化] — 2026-06-05

XMS/EMS が未実装の段階で「ターゲット群が実際に要求してくるか」を測るため、検出だけの計測器を常設。
INT 2Fh `AX=43xx` (XMS インストールチェック) / INT 67h (EMS) / `EMMXXXX0` デバイス open (EMS の MS 標準検出口) を
「無言の IRET スタブ」から「検出ログ + 件数カウント」に格上げ。**応答は従来同様「無し」(レジスタ不変) なので互換性は
不変・回帰ゼロ**。集計は `qbDebug.memprobe()` → `{xms, ems, emmOpen}` (Run 毎リセット)。実装 = `dos_loader.c`
(trampoline 0xFEE50/0xFEE60 + 専用フック) + `dos_int21.c` (AH=3Dh で `EMMXXXX0` 検出)。検証 = `tools/memprobe_test.js`
(合成 COM で 3 経路すべて {1,1,1} + 正常終了)。

**発見:** エディタ系 (JED/mm46/VZ 等) の EMS 検出は IVT[0x67] のドライバヘッダ署名をメモリ読みで memcmp する
パッシブ方式で、INT 67h も open も通らず能動カウント不可 (盲点)。バイナリ内 `EMMXXXX0` の有無がより確実な EMS 需要
シグナル。一方 XMS 検出 (INT 2Fh AX=4300) は能動的なので確実に捕捉。

## [コードレビュー追随 — MIDI コメント陳腐化 + freepats res.ok] — 2026-06-05

- **陳腐化コメント修正:** `qb_vermouth.c` / `bridge.c` の「MIDI は OFF / FM 加算でビリビリ歪みのため呼ばれていない」
  という記述が、MIDI on-demand 実装後の現状と矛盾していたのを修正。create 時 MPU 経路は削除せず「将来の `-X0`
  MPU 直叩き用の足場」と明示 (TODO/CHANGELOG に `-X0` 候補が残るため)。
- **freepats 取得の堅牢化:** `ensureMidiLoaded` の index.json / cfg / 各 .pat fetch に `res.ok` 検査を追加。
  fetch は 404 で reject しないため、未配備/欠損を見逃すと HTML を `.pat` として書き込んでしまう (VERMOUTH は
  欠損 .pat を黙って飛ばす = `inst_bankloadex` が SUCCESS のまま) のを未然に防ぐ。

## [MIDI が鳴る — RS-MIDI を VERMOUTH に結線 (遅延 on-demand + reset 跨ぎ修正)] — 2026-06-05

TW212 (bio_100%) の TWMIDI.BAT で、FM とは別の **MIDI 音色がブラウザ実機で鳴る**ようになった。

**真因の特定 (MIDDRV.DOC 精読 + コード突き合わせ):**
- `MIDDRV.EXE` は常駐型 **標準 MIDI ファイル (SMF Format 0) 演奏ドライバ**。game (`twins2`) は INT 47h で
  「曲 N を鳴らせ」と依頼し、MIDDRV が同梱 .mid をシーケンス→デバイスへ送出する。`-X1` = **RS-MIDI**
  (シリアル MIDI)、`-t3` = マウスタイマでシーケンス。
- NP2kai `io/serial.c` は 8251 を完全エミュし、データ書き込みを `cm_rs232c->write()` まで運んでいた。
  ところが **`native/qb_commng.c` が `COMCREATE_SERIAL` を `com_nc` (no-connect) に落とし全バイト破棄**
  していた = 無音の真因。本物の MIDDRV が本物の .mid を正しくワイヤまで出していたのに受け手が未接続だった。

**実装 (A) — `qb_commng.c` で RS-MIDI を VERMOUTH に結線 (cmmidi.c は無改造):**
- `device==COMCREATE_SERIAL && qb_vermouth_ready()` の時、内側 cmmidi (VERMOUTH シンク) を作り薄いラッパ
  `com_serial` を返す。設計の肝 = 「送信が成立する `com_nc` の挙動 (getstat/lastwritesuccess/msg) を流用し、
  `write` だけカウント+VERMOUTH へ転送」。8251 の TxRDY/FIFO drain が不変・`msg` が no-op なので MIDIRESET も無害。
- cmmidi.c が無改造で済む確認: Emscripten では OS MIDI デバイス open ブロックが `#if !defined(EMSCRIPTEN)` で
  除外され常に -1 → device 非依存で `midiout=="VERMOUTH"` 分岐に入る。`midiwrite` は running-status 対応の
  完全な MIDI バイトパーサで realtime (0xFE 等) も吸収して `midiout_vermouth` へ流す。

**ブラウザ遅延 on-demand — `enable_midi` は create 前必須 / ゲーム選択は起動後、を「reset で繋ぎ直す」で解決:**
- `pccore_reset → iocore_reset → rs232c_reset` が毎リセットで `commng_create(SERIAL)` を呼ぶので、VERMOUTH を
  後から読んでから reset すれば `com_nc → com_serial` に昇格する (コア再生成 不要)。
- `bridge.c:np2kai_enable_midi_now()` (create 後に VERMOUTH 構築、mpuenable は触らない) +
  `batscript.js:usesMidi()` (MIDI ドライバ検出) + `bridge.js:ensureMidiLoaded()` (MIDI レシピ Run 時のみ
  freepats を `index.json` から fetch → `/tmp` 配置 → `enable_midi_now` → runStaged の reset で結線)。
  **非 MIDI ゲームは freepats を一切 DL しない = 即プレイ維持**。診断 `qbDebug.midi()` → `{active, bytes}`。

**reset 跨ぎの無音バグ修正 (実機で発覚):** 1 回目は鳴るが別 .bat を挟んで再起動すると無音 (active=true・
bytes 増えるのに音だけ出ない)。真因 = `sound_reset` の `streamreset` が `sound_streamregist` 登録を全消去
するのに cmmidi を singleton 保持していたため初回しか登録されなかった。`commng_destroy(com_serial)` で inner を
release+NULL 化し、毎リセット作り直す = 毎回再登録 (stock MPU98II の「reset で NULL→遅延再生成」と同型。
`rs232c_open` は `cm_rs232c==NULL` ガード付きなので生成はサイクル毎 1 回 = 重複/dangling 無し)。

**思わぬ収穫 (音量):** 旧 create 前 `enable_midi(1)` は `mpuenable=1` で MPU 経路も VERMOUTH stream を二重登録し、
同一 `vermouth_module` を 2 つの getpcm が食い合って音量激減していた。`enable_midi_now` は serial 単独 stream
なので **peak ~27800/32767 (=77%) と健全**。MPU を触らない判断が音量面でも正解だった。

**deploy:** freepats (33MB) を本番 (Cloudflare Pages) に同梱する方針に変更 (`tools/deploy.sh` の除外解除)。
遅延 on-demand なので MIDI ゲーム起動時のみ初回 DL される。

- **`native/qb_commng.c`** (+結線/再登録)、**`native/qb_vermouth.c`** (`qb_vermouth_ready()`)、
  **`native/bridge.c` + `CMakeLists.txt`** (`np2kai_enable_midi_now` + 診断 export)、
  **`web/player/batscript.js`** (`usesMidi`)、**`web/player/bridge.js`** (`ensureMidiLoaded` + Run フック + `qbDebug.midi`)。
- **`tools/midi_serial_test.js`** 新設: TW212 を lha 展開→freepats を MEMFS→TWMIDI.BAT を実 Run 経路で
  **2 サイクル**起動し、active / MIDI byte 増分 / audio peak を検証 (reset 跨ぎ回帰ガード)。

検証: ビルド clean、2 サイクルとも active=true・bytes+2058・peak~27800、回帰なし (exec_env PASS / batscript 33-0 /
JS 構文 OK、MIDI OFF 既定は `com_nc` で従来不変)。残: `-X0` MPU 直叩き経路 / MIDI+FM 同時の音量バランス。

**本番デプロイ + 進捗表示の追記:** freepats(33MB) 同梱で Cloudflare Pages にデプロイし、**本番で MIDI 発音を
ユーザー確認済**。初回 freepats DL (128 ファイル) が固定文字「取得中…」で進捗不明だった不満を受け、
`ensureMidiLoaded` の DL ループで完了件数+累積バイトを数え `MIDI 音色データ取得中… 47/128 (37%, 12.3MB)` と
runStatusEl をライブ更新するようにした (JS のみ・wasm 不変)。今後の候補: DL 済 freepats を IndexedDB/Cache
Storage に保存して再訪時もスキップ / プログレスバー化。

## [快適化: async 自動クロック — 達成フレーム時間から CPU 倍率を逆算 (既定 ON)] — 2026-06-04

CPU クロック倍率 (`np2cfg.multiple`) の「快適化」を計測で詰めた結果**当初前提が反転**し、最終的に
**自作の適応コントローラ (async 自動クロック)** を実装した。実機ブラウザで「おおむね快適・音切れ無し」を
ユーザー確認済み。

**計測で判明したこと (CPU 飽和の自作 busy-loop 自己起動ディスクで headless 計測):**
- run_frame コストは `fps(M) ≈ 3300 / M` (反比例)。real-time 目標 = PC-98 vsync 56.4Hz に対し
  **multiple=42 は headless 78.6fps で楽に超える** (余裕 1.4×)。TODO の「42 で音声 underrun 再発」懸念は
  非代表的な FreeDOS ベンチからの誤外挿だった。
- **大半のゲームは vsync 待ちで HLT する → HLT fast-forward (`hltflag=pccore.multiple`) で倍率が
  ほぼ無料**。倍率コストが効くのは「毎フレーム CPU 飽和する稀なゲーム」だけ。
  → **静的な multiple バンプは低価値** (共通ケース=HLT に無益・稀な CPU 飽和に危険) という結論。

**multiple を live 変更する罠:** `gdc.dispclock ∝ pccore.multiple` (gdc.c) がフレームあたり CPU 予算を
決めるため、`pccore.multiple` だけ書いても `gdc_updateclock()` を呼ばないと**倍率変更が一切効かない**
(実測で確認)。正しい live 反映は pccore.c の async-CPU クロック変更と同一カスケード
(`pcm86/nevent/sound/beep/mpu98ii/keyboard/mouseif_changeclock` + `gdc_updateclock`) が必須。

**engine の `SUPPORT_ASYNC_CPU` は使えない:** 実時間フィードバック `lastTimingValue` が初期化以外
どこにも代入されず**未結線** → 有効化しても throttle-down せず maxmultiple へ上げ続けるだけ。なので
フラグ有効化ではなく、engine の調整カスケードだけ借りて**フィードバックは我々の実時間信号で駆動**する。

- **`native/bridge.{c,h}` + `CMakeLists.txt`**: `np2kai_set_clock_multiple()` を追加 (reset 不要の
  live カスケード。np2cfg.multiple も書くので次 Run でも保持)。
- **`web/player/bridge.js`**: 適応コントローラ `autoClock` を run loop に実装。run_frame の wall-time を
  EMA で測り、1 step 予算 (1000/56ms) に対する負荷比で multiple を **[floor=20, ceil=42]** で 1 段ずつ
  増減 (hi=0.70/lo=0.40 ヒステリシス、評価 30rAF 毎)。host が速ければ自動で上げ (HLT-idle ゲームは
  ceil 張り付き)、遅ければ下げて pull 音声の枯渇を未然に防ぐ。**既定 ON** (重い host では floor=20 まで
  絞れるので最悪でも現挙動と同等)。`qbDebug.autoclock(0|1[,ceil])` / `qbDebug.multiple(n)` 手動固定を公開。
- **ceil=42 の根拠**: 60 だと vsync ロックゲームの CPU-bound バースト (ステージ遷移等) が速すぎになる
  (Nyahax で確認)。HLT 中の高倍率はプレイに無益で遷移だけ速くなる純粋な downside のため、速度上限を
  仕様の x42 快適化目標に固定。
- **`tools/bench_cpu/`**: CPU 飽和ベンチ資産を新設 (`boot_busy.asm` + `busy.d88` + `build.sh` +
  倍率 sweep `bench_multiple.js` + コントローラ収束テスト `test_autoclock.js`)。収束テスト合格:
  busy→24 安定 / HLT-idle→42 安定、発振なし。

検証: ビルド clean、headless bench (default path) 退行なし、exec_env_test PASS、JS スイート4本 pass、
収束テスト PASS、ブラウザ実機でユーザー確認済 (快適・音切れ無し)。

## [音声を pull 型に再設計 — ドリフト由来のプチ/途切れを根絶 (劇的音質向上)] — 2026-06-04

FM 音声が比較対象 **irori/np2-wasm** より明確に劣る (数秒ごとの「プチッ」「一瞬の途切れ」) 問題を、
**音声デリバリのアーキテクチャを pull 型に戻して**根治。実機 A/B で「AM ラジオと CD くらい違う」レベルの
劇的改善・途切れ皆無をユーザー確認済み。

**真因 = クロックのマスターが2つでドリフト**: 旧実装はプッシュ型だった — `np2kai_run_frame` を rAF
(`performance.now` の 56Hz catch-up) で回して生成 PCM を C リング→postMessage→AudioWorklet リング(~680ms)
に push し、Worklet が再生。生成レートは system 時計、消費レートは audio DAC の水晶発振器で、**別クロックが
必ずドリフト**し、リングが周期的に溢れ (古サンプル破棄=プチ) / 枯れ (無音=途切れ) ていた。`-O0` 時代に
メインスレッドジャンクから再生を守るため Worklet を足したが、**生成をメインスレッドに残したまま**だったため
ドリフトを再混入していた (調査で `sound.c` が CPU 駆動で呼ぶ `soundmng_sync` を乗っ取って push していたのが
スモーキングガン)。NP2kai の `sound.c` (`sound_pcmlock`/`pcmunlock`) は本来**オーディオコールバックから
引かれる pull 型前提**の設計で、irori はそれを SDL でそのまま使うから綺麗だった。

- **`native/qb_soundmng.c`**: 自前リング + `qb_audio_drain` を撤去。`qb_audio_fill(dst,frames)` を公開し、
  `sound_pcmlock`→soft-clip→`sound_pcmunlock` を引く**唯一の consumer** に。`soundmng_sync` は **no-op 化**
  (二重消費回避)。`streamprepare` は `remain` 上限管理で、consumer が fill だけでも sndstream は溢れない。
  バッファ長 = `soundmng_create` が `rate*ms/2000` を 2 の冪へ丸めた値 (= ScriptProcessorNode バッファ長)。
- **`web/player/bridge.js`**: AudioWorklet + メインスレッド pump + postMessage を撤去し、
  **`ScriptProcessorNode.onaudioprocess` (audio DAC クロックで発火) が毎回 `np2kai_audio_fill` を直接 pull**
  する形に。これでマスタークロックが audio DAC ただ 1 つ = **ドリフト原理的に消滅**。`audio-worklet.js` 削除。
- **`native/bridge.c/.h`・`CMakeLists.txt`**: `np2kai_audio_drain` → `np2kai_audio_fill` +
  `np2kai_audio_get_bufsize` に置換。`np2cfg.delayms=100` を明示 (ini 既定 0 だと最小バッファで underrun)。
- **SDL を使わなかった理由**: irori と同じ `SDL_OpenAudio` 経路 (`-sUSE_SDL=2`) も検討したが、SDL2 ポートの
  ネットワーク取得 + 書き込み可能 emscripten cache (`/usr/share/emscripten/cache` は root 所有で不可) を要求し
  環境と不適合。**SDL 依存を捨て、ScriptProcessorNode で同型 pull を自前 glue で実装** (我々の独自プラットフォーム
  層方針とも一致・SAB 不要なのでデプロイに COOP/COEP も不要)。音色は変えず (soft-clip 据え置き)、変えたのは
  デリバリ方式だけ。CPU 負荷は不変 (FM 合成量は同じ・むしろ postMessage コピー撤去で微減)。
- **別スレッド化 (AudioWorklet + SharedArrayBuffer でオーディオスレッド生成 = C2)** は将来課題。SPN は非推奨
  API だが全ブラウザで動作し、Emscripten SDL2 の非 worklet 音声も内部でこれを使う。

検証: ビルド clean、headless bench **77.6fps** (CPU 退行なし)、exec_env_test PASS (DOS ローダ/EXEC 回帰なし)、
**ブラウザ実機でユーザーが劇的音質向上・途切れ皆無を確認**。

## [HLE-DOS: EXEC 子の env を per-child 化し argv[0] を子パスに正規化 (C1)] — 2026-06-04

AH=4Bh EXEC の継承 (env_seg=0) で、子の PSP[0x2C] が最上位プログラムの env を共有し argv[0] が
親パス (例 A:\RAY.EXE) になっていた不具合を解消。実 DOS は子の env をコピーして子自身のフルパスを
argv[0] に置くので、自実行パスからデータ dir を切り出す子が将来動くようにした。

- `native/dos_loader.c`: **`build_child_env`** を新設。コピー元 env の変数部を二重NULまで境界付きで
  複製し `WORD=1` + `A:\<NAME>` (大文字) を追記してアリーナから確保。`qb_dos_exec_load` は継承時に
  env を**子本体より先に**確保 (子は最大空きブロックを丸取りするため) → child_psp 確定後に所有権を
  子へ付け替え (子終了で free-on-terminate、TSR では resize 任せで残留)。確保失敗時は親 env にフォールバック。
- `native/dos_loader.h` / `native/dos_int21.c`: `qb_dos_exec_load` に `child_name` 引数を追加し、
  EXEC ハンドラが子 basename を渡す。
- スコープ: **`env_seg!=0` (明示 env) は現行維持** (corpus に該当タイトル無し)。`build_child_env` は
  供給源セグを引数に取るので、完全 faithful 化は呼び出し1行の拡張で済む構造。
- `tools/exec_env_test.js` (新規・恒久): loader.d88 を実ブートしミニ COMMAND.COM に HELLO.COM を
  EXEC させ、(1) 継承 (env=0000) (2) 親 PSP 復帰 (EXEC 機構の回帰なし) (3) 子 env に A:\HELLO.COM
  (C1 解消) を assert する headless 回帰テスト。

検証: ビルド clean、headless bench 78.8fps (回帰なし)、JS スイート4本 pass、exec_env_test PASS、
ブラウザ実機で ザルバール (siz EXEC 往復) / Ray (RIN.COM 常駐+FM) / .bat 起動が従来どおり動作
(Ray 黒画面は無関係の既知課題)。

## [音響クリーンアップ: vol_master が fmgen に無影響と判明 → 65→100 中立化] — 2026-06-03

opngen 時代の名残の調査。**`np2cfg.vol_master` は既定の fmgen に一切届かない**ことが判明:
fmgen の音量は `opna_reset` が `vol_fm` で直接設定し、vol_master を畳む経路
(`fmboard_updatevolume`→`opna_fmgen_setallvolume*_linear`) は **opnalist が一度も populate されず &
fmboard_updatevolume が通常フローで未呼び出し**のため完全な no-op (grep で確認)。vol_master が効くのは
opngen/beep/psg(opngen)/cs4231 等の整数合成経路だけ。

- `native/bridge.c`: `np2cfg.vol_master` を **65→100 に中立化**。65 は opngen+ハードクリップ時代に
  「低音のビリビリ」回避で絞った値だが、(1) 真因はクリップ段で今は soft-clip が捌く、(2) そもそも
  fmgen には無影響、の二点から不要。コメントを実態に訂正。fmgen の音は変化なし (= 無影響の裏付け)。
- 補足: 前エントリで「soft-clip + vol_master=65 + -O3 で fmgen 高音質」と書いたが、vol_master=65 は
  fmgen の音質には寄与していなかった (効いていたのは soft-clip と -O3 の CPU 余裕)。
- fmgen の音量を変えたい場合の本物のレバーは `vol_fm` (opna_reset 経由)。今回はノブ化せず据え置き。

## [エンジン性能・音質: 実質 -O0 → -O2/-O3 で 2x 高速化 + FM を fmgen 既定化] — 2026-06-03

エンジンそのものの質を底上げ。2 つの独立した大きな改善。

- **ビルド最適化 (実質 -O0 → compile -O2 / link -O3)**: `CMAKE_BUILD_TYPE` 空・`target_*_options` に
  `-O` 指定無しで、IA-32 インタプリタ (毎フレームの支配項) が `-O0` 相当のまま動いていた。上流
  `sdl/Makefile21.em` と同じ「compile -O2 / link -O3」を `native/CMakeLists.txt` に self-contained 追加
  (build.sh 引数に非依存)。strict-aliasing は上流 libretro が `-fstrict-aliasing` で通すため無効化不要。
  - 計測 (`tools/bench_frame.js`、FreeDOS boot.d88 を headless 600 フレーム): **26.1→12.9 ms/frame =
    38.3→77.4 fps (2.02x)**、wasm **2.73→0.86MB (3.2x 縮小)**。`-O0` は実機 56fps 未達だったのが超えに転じ、
    multiple 引き上げ (快適化) と重い FM エンジンを払う余地が生まれた。
  - 回帰: JS スイート全 pass、boot 720 フレーム完走、実機でさめがめ/ザルバール/うさちゃん列車 動作・体感軽量化。
- **FM 音源を fmgen 既定化** (`native/bridge.c` `usefmgen=1`): 以前は「低音のビリビリ」で opngen を選んで
  いたが、真因は **soft-clip 導入前のハードクリップ**だった。soft-clip + `vol_master=65` + `-O2/-O3` 後の
  実機 A/B で fmgen が明確に高音質と確認 (ユーザー評「opngen では埋もれて聞こえなかったパートが表に出る」)。
  CPU は重いが `-O3` の余裕で吸収 (処理落ちなし)。
- **FM エンジンの実行時 A/B トグル**: `np2kai_set_fmgen(0|1)` (`bridge.c/h` + CMake export) / `qbDebug.fmgen(0|1)`。
  `np2cfg.usefmgen` を書くだけで `pccore_reset` が再読込し `opna_bind` が再ディスパッチ → 次の Run で反映。
  音質チューニング/回帰確認で再利用する道具。`tools/bench_frame.js` も headless A/B ベンチとして恒久追加。

## [② ミニ COMMAND.COM — 起動 .bat を 1 DOS セッション内で逐次 EXEC (音源ドライバ TSR 常駐)] — 2026-06-03

①(.bat レシピ解釈) の積み残し **②** を実装。Run 毎に `pccore_reset` で別 DOS セッションになる構造では
ドライバを常駐させても本体に効かない。そこで **最上位プログラムとして小さなシェル (ミニ COMMAND.COM) を
起動し、.bat のコマンドを順に `AH=4Bh EXEC` する**ことで、`mdrv98`(TSR 常駐) → game → `mdrv98 -r` を
**1 セッション内**で実行する (= 実 DOS の `COMMAND.COM /C batch` 相当)。EXEC / TSR(31h) / MCB /
free-on-terminate は既存機構をそのまま再利用 — **追加は「親シェル」だけ**で、既存の単一起動・EXEC 経路
(さめがめ〜うさちゃん列車・zar・Ray) には一切手を入れていない (回帰リスク隔離)。

- **新規 `tools/dos_loader/shell.asm`** (nasm → `shell.bin` → `native/dos_shell_blob.h`、`bin2h.py` 生成):
  COM。起動時にスタックを KEEP 領域 (0x200 para=8KB) 内へ退避 → `AH=4Ah` self-shrink (子に ≈632KB を渡す)
  → コマンド表を順に `DS:DX=パス / ES:BX=パラメータブロック / AX=4B00 / INT 21h` → 全完了で `AX=4C00`。
  表 (count + path_off/tail_off ペア + ASCIZ パス/DOS cmdtail) は C が blob 末尾 (`table:` ラベル) に append。
- **`native/dos_loader.c/h` `qb_dos_stage_script()`**: shell blob + コマンド表を COM image に組んで stage。
  子イメージのバイトは渡さない (展開済 `/run` から `AH=4Bh` が case-insensitive 解決して読む)。
- **`native/bridge.c/h` `np2kai_dos_stage_script(script,len,name)`** (CMake export 追加): script は
  `"PATH\tARGS\n…"` の**生バイト** (SJIS パス名を壊さないよう NUL 終端でなく len 指定)。
- **`web/player/batscript.js` `resolveSequence()`**: .bat を**元の順序**でコマンド列に解決 (ドライバ常駐込み)。
  制御フロー (goto/if) 入りや本体不在は `null` → ①(単一起動) にフォールバック。束に無いコマンドは skip。
- **`web/player/bridge.js`**: Run 時に複数コマンド (本体+ドライバ・制御フロー無し) なら `stageAndRunScript`
  でシェル起動、それ以外は従来の単一起動。staging 後の共通処理を `runStaged()` に集約。
- **起動 .bat の中身が読める** (③敬意): .bat を選ぶとテキスト面に**生の .bat 内容**を表示し、先頭に
  **解釈した起動順** (`▷ 起動順 (1 セッション逐次 EXEC): MDRV98.COM → … → MDRV98.COM -r`) を注記。
  起動不能な .bat も中身は読ませる。`openText(ent, annotation)` 拡張 + `batRecipeSummary()` (純 JS)。

検証: `tools/batscript_test.js` **33/0** (resolveSequence の順序保持/制御フロー null/単一=1要素/skip を追加)。
回帰: `diskimage_test` 30/0・`lzh_l1ext_test` PASS・`lh5_test` 420/0、emscripten ビルド (bridge/dos_int21/
dos_loader) クリーン、export 確認済。**ブラウザ実機で FM 音源が鳴ることをユーザー確認 (2026-06-03)** ―― 
音源ドライバが 1 セッション内で常駐し本体に効く ② の核心が成立。

**既知の割り切り / 次の課題**: ① 子は `env_seg=0` 継承で起動するので **argv[0] は最上位 (シェル) のパス**に
なる (C1)。mdrv98 等は argv[0] を読まないので未影響だが、argv[0] からデータ dir を得る本体が .bat 経由だと
破綻する → `qb_dos_exec_load` の **per-child env** で正す (共有 EXEC 経路を触るので独立ステップ)。
② TSR が旧式 `INT 27h` を使う場合は現状 IRET スタブ止まり (`AH=31h` のみ対応)。③ `-r` 常駐解除は
best-effort。④ 制御フロー .bat の線形化は未対応。

## [起動 .bat を「作者の起動レシピ」として解釈 — エントリ自動検出に統合] — 2026-06-03

PC-98 フリーソフトの約 1/3 (調査: `games/` 40 書庫中 14 本) は起動 .bat を同梱し、主プログラム名・
引数 (`%1..%9`)・音源ドライバの常駐手順を書いている。この .bat を「作者が書いた機械可読の起動レシピ」
として解釈し、「実際に走らせる主プログラム + cmdline」を導出してフロントのエントリ自動検出に橋渡しした。
**純 JS・Wasm 不変。**`db/games.json` への手書き (entry/cmdline) が実質不要になる。

- **新規 `web/player/batscript.js`** (`qbBatScript`): .bat バイト列 → 起動レシピ。`^Z`(0x1A) 切り・
  CRLF 分割・`rem`/`echo`/`@`/`:label`/`goto`/`if` 除去 → コマンド行を `{program,args}` に。音源ドライバ /
  セットアップ常駐 (mdrv98/middrv/middrv98/middrvpc/opndrv/ssgdrv/tkydrv/cats/calib/mfree 等) を分類して
  主プログラムを特定。`resolveMain` (ドライブ `X:`・パス剥がし → DOS の `.COM`>`.EXE` 解決・大小無視) と
  `buildCmdline` (`%1..%9` をユーザー入力で置換、リテラルフラグ `-B1` 等は保持、`%0`/未入力 `%N` は除去)。
- **`web/player/bridge.js`**: エントリ検出を .bat 対応に。**起動 .bat があれば最優先で自動選択** (作者の
  意図したレシピ)、複数 .bat (起動方法/音源モードの選択肢) は一覧から選ばせる、Run 時にレシピ引数へ
  cmdline 欄の `%N` を差し込んで主プログラムを起動。.bat 行は金色太字 (▷) で強調しランク上位に。
- **`web/index.html`**: batscript.js 読込 + `.frow.bat` CSS。
- **`db/games.json` は元々 Run 経路から未参照** (dev fixture)。.bat 化でフリーソフト一般に対し手書き辞書なしで
  entry/引数が決まる。.bat を持たない裸タイトル用の薄いフォールバックとしてのみ残す。

検証: `tools/batscript_test.js` 新規 **26/0** (合成 fixture。games/ は再配布不可でコミットしないので調査パターンを
再現)。実書庫の全 .bat 26 個をローカル横断 → すべて妥当な主プログラムに解決 (zar.bat→zar.exe、
tw0.bat→twopn "1 0 0 0"、finaltyb→findemo "-B0"、ドライバ全除外)。回帰: `diskimage_test` 30/0・
`lzh_l1ext_test` PASS・`lh5_test` 420/0、JS 構文クリーン。

**既知の MVP 制約 (= 次の課題 ②)**: 制御フロー付き .bat (コーパス唯一の finalty 系) は demo 止まり。
音源ドライバ TSR の実常駐 (mdrv98 → game → mdrv98 -r を 1 セッションで保つ) は、Run 毎に `pccore_reset` で
別セッションになる都合上 JS だけでは無理 → C 側に AH=4Bh EXEC ベースの COMMAND.COM もどきが要る
(別セッションで実装予定。Ray IV の rin.com 常駐経路を再利用)。

## [ディスクイメージ取り出しの実機目視確認 + SJIS 名テストの恒久化] — 2026-06-03

ディスクイメージ「ブートせず中身取り出し」(2026-06-02 実装) の **ブラウザ実機目視を消化**。
コード変更は無く、未テストだった経路を 1 つ自動テストに固定した (docs/test のみ)。

- **実機目視 OK**: ①`boot.d88` (FreeDOS=FAT12) の取り出し + サブディレクトリ再帰 + パンくずでのフォルダ
  往復 / ②自己起動・非FAT (`np2kai_boot.d88` 等) を赤線で弾く / ③恒久対応外 (`.nfd`/`.hdb`/`.fdd` =
  NFD/BKDSK/VFDD) の形式別メッセージ / ④漢字ファイル名が化けず SJIS 表示。
- **④ の盲点と対策**: `games/` の全書庫・全ディスクイメージは**ファイル名が ASCII 8.3 のみ**で、
  表示側 `sjisName()` の SJIS 復号分岐を踏むデータが corpus に存在しない (= これまで実質未検証)。
  日本語 8.3 名 (`漢字.TXT` = 生 SJIS `8a bf 8e 9a`) を 1 本持つ**合成 FAT12 `.hdm`** を作って実機確認。
- **`tools/diskimage_test.js` に SJIS セクション追加**: 同じ合成イメージを in-memory で組み、抽出した
  名前が①生 SJIS バイトを保持し②`漢字.TXT` に復号されることを assert。`lzh_l1ext_test.js` と同じ
  「corpus で覆えない経路は合成データで守る」方針。回帰 = **pass 30/0** (旧 27 + SJIS 3)。

## [コードレビュー: LZH Level1 拡張ヘッダのバグ修正 + 防御的ハードニング] — 2026-06-03

並列コードレビュー (native/web 各層) での棚卸し。**実害バグ 1 件 + すぐ入る堅牢化**。
JS フロントが中心 (Wasm は loader の 1 箇所のみ)。

- **【バグ修正】LZH Level1 の拡張ヘッダ長を compSize から減算** (`web/player/archive.js`):
  LHA Level1 の compSize (skip size) は「圧縮データ長 **+ 全 ext header 長**」の合算値
  (lha 本家 `get_header_level1` が `packed_size -= extend_size` する仕様)。従来コードは ext 長を
  引かず、data 終端と次エントリ位置 `next` がともに ext 長ぶん行き過ぎ → **ext header を持つ
  Level1 書庫で 2 件目以降を取りこぼす / lh0 データ末尾にゴミ**。`compBytes = compSize - (ext 長)`
  を導入して修正。
  - **影響範囲**: games/ の全書庫 (Level1=359 エントリ) は ext header チェーンが空のため**実害ゼロ**
    (だから lh5_test.js がバグありでも 420/420 通っていた)。ext header 付き Level1 を踏んだ時だけ顕在化。
  - **検証**: Lhasa を独立オラクルに、CRC/checksum まで正しい Level1+dir-ext 実書庫を合成 →
    Lhasa が 59B 抽出 / 修正版 parser が byte 一致を確認。回帰テスト `tools/lzh_l1ext_test.js` を新設
    (games/ では覆えない経路を合成データで守る。lha は展開専用で Level1+ext を作れないため外部依存なし)。
  - ※ 旧メモリ `feedback-lzh-level1-header` の「packed=データのみ」は ext 無し fixture からの誤った
    一般化だった (本コミットで訂正)。Level1 の dir ext header → パス接頭辞の反映は別途未対応 (実害なし)。
- **【堅牢化】ZIP: 未対応 1 エントリで書庫全体を巻き添えにしない** (`web/player/archive.js`):
  暗号化 / 未対応 method / inflate サイズ不一致は `throw` で中断していたのを、LFH の compSize が有効な
  限り **該当エントリだけ skip** に変更 (LZH 側と同方針)。`inflateRaw` に展開後サイズ検証を追加。
  data descriptor (bit3) は next 位置を復元できないため従来どおり中断。
- **【堅牢化】FAT12/16: bad-cluster マーカ終端化 + クラスタ番号上限チェック** (`web/player/diskimage.js`):
  `eofMin` を 0xFF8/0xFFF8 → 0xFF7/0xFFF7 にして bad-cluster (0xFF7/0xFFF7) もチェーン終端扱い。
  チェーン追跡ループに `cl <= clusters+1` を追加し、壊れた FAT で範囲外/ゴミ追跡を防止。
- **【堅牢化】DOS ローダ: EXEC 子の reloc 書き込みを境界マスク** (`native/dos_loader.c`):
  子 EXE のリロケーション適用が `mem[]` を無マスク直書きしていた。`QB_GUEST_MEM_MASK` + `poke16`
  経由にして、壊れた/巨大な子 EXE で配列外を踏み Wasm トラップする経路を封じた。
- **【堅牢化】pollDosExit の再入耐性 + resumeAudio リスナ掃除** (`web/player/bridge.js`):
  poll を `{tick, codePtr}` 管理にし、再入時に前の poll を確実に停止 (タイマ/ヒープリーク防止)。
  AudioContext の resume リスナは resume 成功後に自身を外す (ページ寿命中ずっと残らない)。

検証: `lh5_test.js` 420/420・`diskimage_test.js` 27/27 回帰なし、`lzh_l1ext_test.js` 新規 PASS、
JS 3 ファイル `node --check` パス、Wasm 再ビルド (exit 0)。

## [HLE-DOS にディレクトリ操作 + 空き容量 + EXEC ハンドル掃除 / ファイラ表示の SJIS 化・MEMFS リーク修正] — 2026-06-02

コードレビューでの棚卸しに基づく修正群。**前半は JS フロント (Wasm 不変)、後半は DOS(INT 21h) 層**。

- **ファイラのファイル名表示を SJIS デコード** (`web/player/bridge.js`): 一覧/見出し/パンくず/Run 行は
  従来 latin1 バイト列を生表示していて漢字名が化けていた。`sjisName()` を追加し**表示文字列だけ**復号
  (FS キー/フォルダ移動用の原バイト名は保持)。`file.name` (ブラウザ由来=Unicode) は通さない。
- **MEMFS リーク修正** (`web/player/bridge.js`): `loadDiskFromBlob` が Run 連打のたびに `/tmp/disk_N_*` を
  量産していた (loader.d88 ~1.2MB/回)。slot 単位で旧イメージを `unlink`、挿入失敗分も即掃除。
- **`docs/dos_hle_gaps.md` 新規**: HLE-DOS の実 DOS との差異・未対応を体系化 (INT 21h 未実装 fn / 実装済み
  だが挙動差 / INT 21h の外)。当たりやすさ順の優先度付き。
- **INT 21h にディレクトリ/ディスク系を追加** (`native/dos_int21.c`):
  - **39h MKDIR / 3Ah RMDIR / 3Bh CHDIR** — host の mkdir/rmdir。CHDIR は**論理カレント `g_cwd` を持ち、
    相対パス解決 (`read_dos_rel`) に前置**して実際に効くようにした (`.`/`..` 解決込み)。47h GetCurDir も連動。
    `g_cwd==""` (CHDIR 未使用=既存ゲーム) では従来と同一経路 → **回帰なし**。
  - **36h Get Disk Free Space** — 実ディスクが無いので合成ジオメトリで「常に潤沢 (64MB 空き)」を返し、
    セーブ前の空き容量チェックを通す。
- **EXEC 子のファイルハンドル掃除** (`native/dos_int21.c` + `dos_loader.c`): 実 DOS の free-on-terminate
  相当。EXEC 時点の open 中ハンドルを bitmask で記録 (`qb_dos_fh_snapshot`)、子終了で**それ以降に開いた分
  だけ**閉じる (`qb_dos_fh_close_since`)。ランチャ往復型 (zar 等) でのハンドル枯渇を防ぐ。TSR(31h) は常駐
  させるので閉じない。
- **ファイラに /run ライブ反映** (`web/player/bridge.js`): 実行中のゲームが作った/書き換えた/消したファイルを
  一覧へ自動反映。正本 `loadedEntries` は維持しつつ、**実行中だけ** `/run` を ~1s ポーリングして「開始時から
  変化した分」だけ差分マージ (書庫由来の原 mtime は保持)。署名比較で**変化時のみ再描画** (チラつき無し)、
  スキャンは MEMFS=メモリ上なので軽量。CHDIR/MKDIR で作ったフォルダやセーブが UI で見えるようになった。
  ※ MEMFS は再読込で消えるので「保存の永続化」(IndexedDB 本棚) は別タスク。
- **`tools/dos_loader/dostest.com.py` 新規**: 39h/3Ah/3Bh/36h + CHDIR 前置を叩いて PASS/FAIL を画面表示する
  検証用 COM 生成スクリプト (ラベル/フィックスアップ機構の hand-assemble、逆アセンブルで命令列検証済み)。

検証: dostest.com で MKDIR/CHDIR/GETCWD/WRITE/RMDIR/36h 全 PASS + `/run/SAVE/TEST.DAT`="QuuBee" を確認、
ライブ反映でフォルダ即出現。ザルバール (EXEC ランチャ) でセーブの即反映も確認。

## [ディスクイメージの中身取り出し (FAT12/16・ブートせず) + ファイラに現代的フォルダ移動] — 2026-06-02

書庫 (.lzh/.zip) と同じ `/run/` 経路に、**ディスクイメージを「ブートせず・中のファイルだけ取り出す」**経路を追加。
concept の赤線 (持ち込みイメージから *ブート* させない＝商用丸ごと経路を公開 UI に置かない) を維持したまま、
Vector 等で `.d88`/`.fdi`/`.hdm` 配布されたフリーソフトを射程に入れる。**実装は JS のみ・Wasm 不変。**

- **新規 `web/player/diskimage.js`** (`qbDiskImage`): de-container → imageToVolumes (継ぎ目) → FAT リーダ。
  - **de-container** (形式別に生セクタ列=flat LBA 順へ): **D88/D77/D98** (`.d88/.d77/.d98/.88d/.98d`、trackp[164]
    +16B セクタヘッダを (C,H,R) 順に連結) / **FDI** (`.fdi`、LE32 ヘッダ+raw) / **DCP/DCU** (`.dcp/.dcu`、
    mediatype+trackmap[160]) / **raw beta** (`.xdf/.hdm/.2hd/.dup/.flp`/生)。バイト配置は NP2kai
    `diskimage/fd/*` を参照 (GPLv2、コピペなし・配置確認のみ)。
  - **FAT12/16 リーダ**: BPB 検証 → FAT チェーン → ルート/サブディレクトリ**再帰** (相対パスで返す)。
    FAT12/16 自動判別 (クラスタ数 <4085=FAT12)。FAT のディレクトリ日時は LZH/ZIP と同形式なので再利用。
  - **imageToVolumes** は今は `[全体]` を返すだけだが、**HDD 対応時にパーティション分割を差し込む継ぎ目**
    として用意 (FAT16・サブディレクトリ再帰も込みで「HDD は後付けで自然に生える」設計)。
  - **BPB 不正 (自己起動/非FAT) は明示メッセージで弾く** (赤線維持)。
  - **恒久対応外**: NFD (`.nfd`、セクタID保持=プロテクト保全用) / BKDSK (`.hdb/.dd6/.ddb`、BASIC) /
    VFDD (`.fdd`)。いずれも QuuBee のミッション (クリーン・フリーソフト限定) と逆向きなので、未実装ではなく
    **意図的な対応外**として「対応外の形式です」と表示。
- **`web/player/bridge.js`**: FS 書き出しを `writeEntriesToRun()` に共通化し、書庫経路 (`extractArchiveToFs`)
  とディスクイメージ経路で共有。`openDropped` にディスクイメージ分岐を追加 (ok→`/run/` 展開、非FAT/対応外→
  ステータス表示)。
- **SJIS ファイル名 0x5C (ダメ文字) 問題を解消**: 区切り変換を無条件 `replace(/\\/g,'/')` から **SJIS 対応の
  `dosPathToSlash`** (lead バイト直後の 0x5C は trail として素通し) に変更し、**書庫経路にだけ**適用。
  FAT 名は '/' 区切りで生成済 + 0x5C は必ず漢字 trail なので無変換。`ソ`(0x83 5C)/`表`(0x95 5C) 等を含む
  名前の誤分割が消えた (旧コードレビュー棚卸しの懸念を解消、ASCII 名は従来と同挙動で無回帰)。
- **ファイラに現代的なフォルダ移動 UI** (ノスタルジー無視・一般的): パンくず (🏠›DOC›COMMAND、クリックで任意の
  親へジャンプ) + フォルダ行クリックで降下。`currentDir` 状態、`loadedEntries` のフルパスから各階層の
  folders/files を導出。サブフォルダが無い平置き書庫ではパンくずを隠して従来どおりの見た目。投入/クリアで
  ルートへ戻す。EXE 選択・readme 自動オープンは木全体で従来どおり機能。
- **`web/index.html`**: `diskimage.js` 読込、`file-input` の accept にディスクイメージ拡張子を追加、`#crumbs`
  パンくずバー + フォルダ行 CSS、ヒント文更新。
- **検証 `tools/diskimage_test.js`** (Node): `np2tool/*.hdm` (実 FAT12 2HD・サブディレクトリ持ち) で抽出、
  `img2d88.py` で `.hdm→.d88`・FDI ヘッダ合成して **raw/d88/fdi の3経路がバイト一致** (sha1)、FreeDOS
  `boot.d88` の **4 階層再帰**、自作自己起動 `.d88` の非FAT判定、対応外拡張子の拒否を確認 → **pass=27/0**。
  フォルダ移動の振り分け/パンくずロジックも実 FAT イメージで全階層検証済み。
  - 未実測: **DCP/DCU** はサンプル書庫が無く実バイト照合が未 (仕様どおり実装済、実書庫が来れば同ハーネスで検証)。
    lh6/lh7 と同じ「構成上の正当性のみ確認」扱い。

**残 (将来)**: HDD イメージ (`.hdi/.nhd/.thd`) — de-container + PC-98 パーティション解析を足すだけで既存 FAT16/
再帰/継ぎ目に乗る設計。ただし HDD は「DOS 環境ごと/商用丸ごとインストール」率が高く赤線に触れやすいため、
**公開 UI での解禁可否はフロッピーが固まってから別途判断** (種は仕込み済、解禁は保留)。

## [FD 風ファイラ UI — 書庫の中身一覧 / readme 表示(③敬意) / 複数書庫展開 / タイムスタンプ] — 2026-06-01

公開 UI を「書庫ドロップ → Run」だけの最小から、**PC-98/DOS の filer 風の横並びドック**へ刷新。
コンセプトの逸脱 **#1(readme/③敬意)・#2(複数書庫展開)・#4(エントリ選択)** を一画面で解消。実装は JS のみ (Wasm 不変)。

- **横並びドック**: 左=ゲーム画面、右=パネル(ファイル一覧 → Run バー → テキストビュー)。仕切りドラッグで幅調整。
  入力はゲーム(window keydown)、テキストはホイール/スクロール＝**ドキュメントを読みながらプレイ**できる。
- **ファイル一覧**: 展開後の `/run/` を 名前・サイズ・**更新日時**で表示。**タイムスタンプは書庫ヘッダから取得**
  (`archive.js`: LZH L0/L1=DOS時刻 / L2=Unix time / ZIP=DOS時刻)。readme→EXE→他 の順に整列。
- **readme/テキスト表示 (③敬意)**: 選択で SJIS デコードして等幅表示 (AA を崩さない CJK フォントスタック)。
  投入時に readme を自動オープン＝作者の声をまず提示。**DOS EOF (0x1A) は生バイトで切る**
  (`TextDecoder('shift_jis')` のデコード後 0x1A の符号位置が環境依存のため、バイトで判定)。
- **エントリ選択 (#4)**: 一覧から EXE/COM をクリックで Run 対象に (自動検出はデフォルト、ユーザー上書き可)。
- **複数書庫の展開 (#2)**: 「＋追加」やドロップで同じ `/run/` に **last-wins で重ねて展開** (= デジタル HD
  インストール / パッチ上書き)。「クリア」で全消去。
- **パネル表示/非表示トグル**: canvas 全幅に広げて没入。Run バーは 2 行固定 (1行目 Entry/Args可変幅/Stop・Run右端、
  2行目メッセージ専用)。Args 入力欄フォーカス中はゲームにキーを送らないガード。`fitCanvas` は canvas 領域基準に変更。
- **games.json の実行時依存を撤去** (エントリ検出は filer 自前。逸脱 #3 も解消方向)。

**未対応 (将来)**: NEC PC-98 固有外字 (例 ZAR.DOC の `0x86A2`=JIS区12) は CP932 にも無く標準 Unicode グリフが
無いため □ 表示。完全対応は readme を `font.bmp` で canvas 描画する案 (C 側 tty 描画の流用、③敬意とも好相性)。
ディスクイメージのコンテナ展開 (FAT12 リーダ) も将来 (同じ filer に乗せられる)。

## [MVP 公開準備 — ディスクイメージ・ブート UI を撤去 (コンセプト準拠) + .zip を書庫展開化 + HELLO QuuBee] — 2026-06-01

コンセプト（ユーザーのディスクイメージから *ブート* させない／窓口は書庫一本）に沿って公開 UI を調整:
- **A/B/C/D ドライブスロットを UI から撤去**（`web/index.html`）。残すのは「書庫」(Run) スロットのみ。
  内部のローダ用 `loader.d88` ブートは保持（concept「内部利用は OK・窓口だけ絞る、コアはそのまま」）。
- **`.zip` を「中の .fdi を A: にブート」→「書庫として `/run/` へ展開 → 中の EXE/COM を実行」へ変更**。
  `extractLzhToFs` を `extractArchiveToFs` に汎用化（`.zip` は `parseZip` 経由）。**ディスクイメージのブート経路を
  公開 UI から完全排除**。ディスクイメージの「コンテナ展開」（FAT12 リーダ）は未実装＝当面 `.lzh`/`.zip` のみ受付
  （concept「任意・将来」。ドロップされたディスクイメージは「未対応」表示）。
- `file-input` の accept を `.lzh,.zip,.com,.exe` に限定。
- 起動スプラッシュ表示を **「HELLO NP2KAI」→「HELLO QuuBee」**（`boot.asm`、同字数で中央位置不変、nasm 再アセンブル →
  `np2kai_boot.d88` 再生成）。ディスクラベルも `QUUBEE BOOT`。`index.html` の `<title>`/hint も QuuBee・書庫案内に更新。

## [プロジェクト改称 QB → QuuBee + 公開は新リポジトリで (書庫ローカル限定の継続)] — 2026-06-01

**改称:** プロダクト正式名称を **QuuBee**（読み「きゅーびー」）に確定。由来は **QB = Q + Bee（蜂 = はち）
= PC-98 のきゅうはち**。略称「QB」は 2 文字で QBasic/QuickBooks 等と衝突し検索性が弱いため、日本語圏向けに
一意な造語へ寄せた（英語話者には "kwoo-bee" と読まれがちだが、主読者は JP なので許容）。
- **コード識別子 (`qb_*` / `QB_*` / `qbDebug`) と `.qb` フォーマット拡張子は QB のまま据え置き**
  （巨大かつ高リスクなリファクタを避け、継続性も保つ）。改称はプロダクト表記＝docs のみ。
- README / CLAUDE.md / docs/concept.md / docs/structure.md のタイトル・本文を QuuBee に更新（由来も明記）。

**公開リポジトリ方針 (決定、実行は別途):** ゲーム書庫を履歴に一切含めない最も確実な方法として、**履歴書き換え+
force-push は採らず**、現状をクリーン初期化した**新リポジトリ `msonrm/quubee` を公開**する。既存プライベート
repo `msonrm/qb`（full history・**非公開のまま温存**＝過去コミットに書庫が残るが露出ゼロ）はリネームして退避。
書庫 (.lzh 等) は**ローカル限定**の方針を継続（`.gitignore` 済・追跡解除済）。

## [LZH lh1 (適応 Huffman) 対応 + 未対応メソッド skip 継続 + ゲーム書庫をローカル限定 (著作権配慮)] — 2026-06-01

**背景:** `games/bio_100/` に Bio 100% フリーソフトの実 .lzh 群が揃い、棚卸しで `-lh1-` を使う実ゲーム 3 本
(`GETS/GS100/MOG003.LZH`) が判明 (前エントリで Tier C として記録)。これを実装し、あわせて未対応メソッドの
扱いを堅牢化、さらに検証用ゲーム書庫の公開リスクに対処した。

**1. `-lh1-` (LHarc 1.x) デコーダ実装 (`web/player/archive.js::lh1Decode`):**
lh1 は lh4-7 (静的 Huffman) とは別アルゴリズムで、**文字/長さは適応(動的) Huffman 木** (シンボル復号毎に頻度
更新、root freq が 0x8000 で全体再構成)、**位置は静的テーブル**を使う。LHa for UNIX (`dhuf.c`/`shuf.c`/`slide.c`)
を参照しクリーン実装 (逐語コピーなし)。確定した定数: `DICBIT=12` (4KB 窓)、`THRESHOLD=3`、**`maxmatch=60`**
(lh5 の 256 と異なる)、`N_CHAR=314`、位置シンボル `np=64`、リングバッファは空白(0x20)初期化・MSB-first。
**検証**: `tools/lh5_test.js` (実書庫を `lha xq` と全エントリ byte 比較) で 3 本 16 エントリが byte 一致、
**合計 pass 420 / fail 0 / skip 0**。

**2. 未対応メソッドで書庫全体を中断しない:**
`parseEntry` は未対応メソッドを **throw せず `data=null`** で返す (ヘッダは読めているので `next` で次へ進む)。
`parseLzh` はこれを伝播し、混在書庫でも対応エントリを取りこぼさない。`web/player/bridge.js` の
`extractLzhToFs` は `data=null` を skip しつつ `console.warn` で件数を通知 (展開済みエントリのみ返すので
.exe 自動検出も破綻しない)。`tools/lh5_test.js` は `data=null` をエントリ単位 SKIP として計上。

**3. ゲーム書庫をローカル限定に (著作権配慮):**
`games/` 配下の .lzh/.zip/.rar は**著作権者から再配布許可を得ていない**ため、公開リポジトリ (github.com) に
含めない方針へ変更。`.gitignore` を `/games/*` + `!/games/.gitkeep` に更新し、既に追跡されていた 7 書庫
(rabbit31/ray_iv2a/sam98210/zarfw + Super Depth 系) を `git rm --cached` で**追跡解除** (ローカル実体は保持、
検証は引き続き動作)。
> ⚠️ **既に push 済みの履歴には残る**: 追跡解除は今後の混入を止めるのみ。過去コミット (および origin) からの
> 除去には履歴書き換え + force-push が必要 (破壊的なので別途判断)。リポジトリ可視性 (public/private) の確認も推奨。

## [コードレビュー修正 (Run ボタン / エラー表示) + LZH デコーダ拡張 (lh4/6/7 + ヘッダ Level 2)] — 2026-06-01

**背景:** ざっとレビューで挙がった残課題のうち、実害のある 2 件を修正し、LZH 対応をフリーソフト
書庫の実態に合わせて拡張した。

**コードレビュー修正 (`web/player/bridge.js`):**
- **Run ボタンが特定経路で永久に disabled になるバグ**を修正。click 冒頭で `disabled=true` にするが、
  戻すのは polling の `onExit` だけだったため、polling を開始しない経路 (`zip-fdi` / `unknown` /
  stage 前の throw) でボタンが固まっていた。click ハンドラ末尾に `finally` を追加し、
  `currentPoll === null` (= polling 未開始) の経路でのみ Run/Stop を戻す (polling 中は従来どおり
  `onExit` が戻すので二重制御なし)。
- **初期化失敗時に UI へエラーが出ないバグ**を修正。`setDriveName(0, …)` が
  `setDriveName(kind, drive, name)` と引数ずれで無言 no-op だった → `setDriveName('fdd', 0, …)`。

**LZH デコーダ拡張 (`web/player/archive.js`):** 対象スコープ (FD・2D・〜1998 同人/フリー) では `-lh5-` +
ヘッダ Level 1 が支配的だが、後期・大物・UNIX 再梱包の書庫で lh6/lh7 や Level 2 に当たるため拡張。
当初プランの `libarchive.wasm` は採用せず (lh1 等は libarchive も非対応で利得薄・依存重)、軽量な自前
デコーダを拡張する方針を継続。
- **`-lh4-/-lh6-/-lh7-` 対応**: lh4/5/6/7 はアルゴリズム完全同一で、違うのは窓径 (DICBIT=12/13/15/16) と
  連動する NP (=DICBIT+1) / PBIT (lh4/5=4, lh6/7=5) だけ。`lh5Decode` を `lhDecode(src, outSize, dicbit)` に
  パラメータ化し、PBIT は `(1<<PBIT) > NP` を満たす最小として算出。NC/CBIT/NT/TBIT/THRESHOLD は共通のまま。
  `lh5Decode` は dicbit=13 固定の後方互換エイリアスとして残置。
- **ヘッダ Level 2 対応**: L0/L1 と構造が異なる (先頭 2 byte=全ヘッダ長、チェックサム無し、ファイル名は
  ext header type 0x01、ディレクトリは type 0x02 の 0xFF 区切り、データは `base+ヘッダ長` から、ext chain は
  L1 と逆で各ヘッダ先頭にサイズ)。Level 3 は引き続き throw。

**検証 (実書庫):** `games/bio_100/` に Bio 100% フリーソフトの実 .lzh 群が追加されたのを機に、
`tools/lh5_test.js` を **games/ 全 .lzh を `lha xq` (Lhasa) と全エントリ byte 比較する実書庫網羅テスト**に
格上げ。**404 エントリ全て byte 一致 / fail 0**。内訳で新対応分を実データ実証:
- **lh4 (L1)**: `C2RANK.LZH` 5/5 一致。
- **Level 2**: `POLA100.LZH` 33/33・`ROLL100.LZH` 12/12 一致 (lh5 L2 + lh0 L2 を含む)。
これにより当初の合成テスト (`tools/lzh_level2_test.js`、実圧縮データを L2 ヘッダで包み直す手法) は
実書庫に役目を譲り**削除**。
- **未対応で判明したギャップ — `-lh1-` (L0)**: `GETS.LZH` / `GS100.LZH` / `MOG003.LZH` の 3 本が
  全エントリ lh1 (適応 Huffman + 4KB 窓、lh4-7 とは別アルゴリズム) で `parseLzh` が throw → SKIP。
  本スコープ (〜1998 FD フリー) でも実在するため Tier C として `TODO.md` に対応検討を記録。
- **未検証で残るもの**: lh6/lh7 (本 corpus に無く、手元の Lhasa は展開専用で作成不可)、および Level 2 の
  ディレクトリ拡張ヘッダ type 0x02 (実 L2 書庫が全てルート配置で踏まれず) — いずれも構成上の正当性のみ確認。

**その他:** レビューで挙がった確信度 中〜低のエッジ課題 (ローダ側 5 件・JS 側 3 件) を `TODO.md`
「コードレビュー棚卸し (2026-06-01)」に記録。docs (structure.md / TODO.md) の LZH 記述を現状同期
(`libarchive.wasm` 想定 → 自前デコーダ採用)。

## [コンセプト再定義 (v3) — 「PC-98 フリーソフト文化のプレイヤー」へ + CREDITS 整備 + docs 同期] — 2026-06-01

**背景:** Notion v2 仕様（VM2 固定 / FreeDOS 内蔵 / 商業リファレンス 5 本 / フィンガープリント DB 中核 /
持ち込み非永続）は Phase 2〜3 の実装で大きく転換した。本エントリでコンセプトを正式に再定義し、軸を
「PC-98 エミュレータ」から **「PC-98 フリーソフト文化を、罪悪感なく継承・再体験できるプレイヤー」** へ
研ぎ直す。現行コンセプトは [docs/concept.md](docs/concept.md)（Notion にも反映）。
**方針: 各ドキュメントは "現状こそ正" を present-state で記述し、当初構想からの変遷は本 CHANGELOG が保持する。**

**当初構想 (Notion v2) からの主な転換:**
- **軸**: 忠実再現エミュレータ → フリーソフト文化のプレイヤー。2 本柱 ＝ ①著作権クリーン（NEC BIOS も
  MS-DOS も使わない＝公開ホスト可能・**実装済**）②お手軽（書庫ドロップ→即プレイ＝当時の流儀）。＋③敬意。
- **リファレンス機種**: VM2 固定 → **PC-9821/NP21 固定**。
- **DOS**: FreeDOS(98) 内蔵 → **ミニ DOS ローダ（INT 21h HLE）**。
- **フォント**: Takao/IPA/Noto → **font.bmp（修正 BSD, Neko Project 用代替フォント）**。
- **リファレンスゲーム**: 商業 5 本 → **フリーソフト主体**（さめがめ/ザルバール/Super Depth/うさちゃん列車）。
- **入口**: ディスクイメージ前提 → **書庫（.lzh/.zip）一本**。複数書庫の同時展開＝デジタル HD インストール、
  パッチ（上書き型＋パッチャ EXE 型）対応。ディスクイメージは「ユーザーのディスクイメージからのブート」だけを
  公開 UI から外す（コアは保持＝`loader.d88` が依存）。
- **フィンガープリント DB**: 中核インフラ → **廃止**（`.qb` が自己記述的なので不要。エントリ自動検出 +
  readme ビューア + `.qb` 共有で代替）。`db/games.json` は dev fixture として残すのみ。
- **永続化**: 「持ち込みは保存しない」→ **本棚（IndexedDB / File System Access API）として永続化**
  （ユーザー自身の手元ファイルなので著作権問題なし）。セーブステートは作らない方針は維持（ゲーム本来のセーブを永続化）。
- **`.qb` 形式**: **オリジナル書庫 + 展開物 + 設定 + セーブ + サムネ + クレジット**を束ねる完成形
  （原書庫同梱で出所の保全・再展開・検証が可能）。
- **快適化の再定義**: CPU クロックだけでなく「ディスク入れ替え不要・即起動」へ拡張（コンテンツアクセスの快適化）。
- **3D ポリゴン**: 「対象外」から除外（PC-98 に 3D HW は無く全てソフト描画 → CPU+FPU で動く）。

**CREDITS 整備:** `CREDITS.md` を新規作成。`web/assets/font.bmp`（修正 BSD, SimK / Nekosan development team）の
著作権表示・ライセンス全文を収録して帰属義務を満たし、NP2kai（MIT）も明記。「著作権クリーン」を掲げる以上の
当然の整備（参照用 `sazanami-fontbmp.zip` は .gitignore）。

**docs 同期:** `docs/concept.md` を新規作成（present-state のコンセプト）。README / CLAUDE.md / docs/structure.md
から「Notion と乖離」警告・乖離セクションを除去し、現状記述 + concept.md へのポインタに整理。

## [Phase 3 — うさちゃん列車 プレイ可能 (公式 3/4) + 日本語(漢字) tty 表示を根治 (font.bmp は無実だった)] — 2026-06-01

**背景:** Phase 3 公式 4 本目「GO!GO! うさちゃん列車」(`rabbit31.lzh`, .com, KEN Takahashi 1993) を検証。
起動・デモ・キー操作 (生 IRQ1 を自前 INT 09h で受ける経路)・グラフィック・面クリアまで動作し **公式 3/4 達成**。
唯一の不具合「画面上部のタイトル『うさちゃん列車 Ver.3.1 …』が『　　ぁっぴ…』に化ける」を追って、
長く保留していた「日本語(漢字) tty 表示の課題」の真因を特定・根治した。

**真因 (前回の誤診を訂正):** 化けは font.bmp ではなく **`native/dos_int21.c::vram_put_kanji` の 1 行**。
PC-98 テキスト VRAM の漢字セルは **非対称符号化**で、低位 = JIS第1バイト−0x20 (区索引)、
**高位 = JIS第2バイト「そのまま」| 0x80** (索引化して −0x20 してはいけない)。font.bmp も
`fontpc98.c`(pc98knjcpy) も `maketext.c:280` (`(kc&0x7f7f)<<4`) も全てこの配置で内部整合している。
我々は高位も −0x20 していたため ten が 0x20 ずれ、`う`(JIS ku4) 等が fontrom で 0x20 低いスロットを
引き「　　ぁっぴ」になっていた。

**検証 (実データ):** font.bmp を pc98knjcpy のアドレッシングで直接ダンプし、`う`(JIS 0x2426) が
slot(区4, j=0x26=生 jis_lo) に、`列`(JIS 0x4e73) が slot(区46, j=0x73) に **正しく実在**することを確認。
さめがめが使う CG 窓 (`cgrom.c`, port 0xA1/A3 + `(code&0x7f7f)<<4`) と tty レンダラ (`maketext.c`) が
**完全同一式** → font.bmp もレンダラも standard、ずれは我々の符号化のみだった。

**修正:** 高位バイトを `(jis_lo-0x20)|0x80` → **`jis_lo|0x80`** (低位=区索引は不変)。**font.bmp も CG 窓
経路も触らないため さめがめ等への回帰リスクはゼロ** (実機回帰確認済: rabbit タイトル正常・sjistest 全角正常・
さめがめ無回帰)。(保留中の) Ray メニュー日本語も同時に正常化する generic 修正。

**前回の誤診の教訓:** 2026-05-31 に「font.bmp の漢字配置が標準 JIS と不一致 → tty 化け、さめがめと
両立不可で保留」としたのは、**font.bmp を区/点『索引』で覗いたための誤読** (実際は jis_lo『バイト』位置に
正しく格納)。jiskan16 注入で「tty 直る/さめがめ壊れる」と見えたのも正しい font を誤位置で上書きしたため。
真因は最初から `vram_put_kanji` の 1 行で、font.bmp は無実だった。

**ツール整理:** 誤診ベースの `tools/dos_loader/make_kanji_font.py` (jiskan16 注入) を削除。
`sjistest.com.py` は SJIS 全角描画の有効な単離テストとして残置 (build.sh が生成、`.gitignore` に追加)。

**既知の課題 (スコープ外・将来):** Bio 100%「蟹味噌」で、起動時に左上へ出る「KANI.SCRを作成します」の
テキストが、オープニング〜ゲーム本編を通して消えずに残る (テキスト面が graphics の上に残留する系)。
別課題として Phase 4 候補。

## [Phase 3 — Ray 黒画面の原因究明 + イメージ起動 IF=1 + poke/peek メモリマスク統一] — 2026-06-01

**背景:** T6 Ray IV の「RIN 常駐で音は鳴るがオープニング手前で黒画面」を深掘りして原因を局所化。
あわせてコードレビューで挙げた潜在不整合 (poke/peek マスク) と陳腐化コメントを整理した。
さめがめ / ザルバール でブラウザ回帰確認済 (IF=1・マスク統一とも無回帰)。

**1. Ray 黒画面の原因を局所化 (結論は「Ray 内部の上流データ未到達」= Phase 4 候補):**
`qbDebug.{regs,sample,int21Stats,grphdisp,dump}` と ndisasm で hang ループを逆アセンブルした結果、
ループは **Ray 自前の RLE/エスケープ式グラフィック展開ルーチン** (`CS:IP=0110:0x9ca0-0x9f6c`,
linear 0xada0-0xb06c, DS=ES=0xB000=赤プレーン) と判明。決定的な観測:
- **解凍ソースが全ゼロ + エスケープマーカ BL/BH/DL も全 0** (regs: BX=0000, DX=ff00)。データ 0x00 が
  エスケープ 0x00 に一致し続け、ラン長 0 の展開パスを空回り (SI は速く進むが DI はほぼ不動で終端に当たらない)。
- **ループ中 INT 21h ゼロ** (`int21Reset`→3s→`int21Stats`={__total__:0}) = ファイル I/O 駆動ではない。
- **IVT[21h]=F000:EE10 (自ハンドラ)・IVT[1Ch]=FD80:00AC (BIOS) のまま** = RIN はベクタを乗っ取っていない。
- **`grphdisp` ENABLE=off・VRAM 赤プレーン空** = まだ表示前の解凍段階で詰まっている。
→ ベクタ乗っ取り / ファイル I/O ループ / IF / 表示 dirty の**いずれでもない**。真因は「**Ray の
オープニング画像データが解凍バッファ (VRAM) に届いていない (全ゼロ)**」という上流のデータフロー問題で
深い RE が要る。RIN が常駐し音が鳴るようになったことで、以前 RIN EXEC 失敗時には来なかったこの解凍段階に
**到達するようになった**ための回帰的症状。Phase 3 合格条件 (起動・デモ確認) は満たすため保留。

**2. イメージ/EXEC 子の起動時に IF=1 (実 DOS 準拠):** `boot.asm` が `cli` してから loader に来るため、
従来はイメージが**割り込み禁止のまま**走り出していた (`qb_dos_loader_start_hook`)。EXEC 子も INT 21h が
IF をクリアしたまま子へ飛んでいた。実 DOS はプログラムを IF=1 で起動するので、両入口で
`CPU_FLAG |= I_FLAG` を立てるよう修正 (`dos_loader.c`)。Ray には効かなかったが、より正しい挙動なので残置
(ブロッキング入力時に IF を立てる既存処置 = zar quit パスの、起動時版にあたる)。

**3. poke/peek のゲストメモリマスクを 2MB に統一 (`QB_GUEST_MEM_MASK`):** `dos_int21.c` の poke8/peek8 が
`& 0xFFFFF` (1MB) でマスクしており、`dos_loader.c` (マスク無し) と不整合だった。1MB マスクはリアルモード
上限 0x10FFEF (1MB+64KB) の HMA 近傍アクセスを低位メモリへ折り返す潜在バグ (例: `peek16(0xFFFFF)` が
mem[0xFFFFF]+mem[0]=IVT 先頭 を読む)。`mem[0x200000]` (2MB) の実境界に合わせた共有マクロ
`QB_GUEST_MEM_MASK = 0x1FFFFF` を `dos_loader.h` に定義し両ファイルで使用 — 誤ラップを解消しつつ配列外
アクセス (Wasm では即トラップ) の安全ネットも維持。現テストはアドレス全て 1MB 未満なので挙動不変。

**4. コメント整備:** `dos_loader.c` 冒頭の「TSR (AH=31h) 非対応」(実装済みと矛盾) を更新し対応状況に
TSR・COM 子 EXEC を追記。EXEC 子の env/argv[0] が env_seg=0 で親 env を継承する**限界を `qb_dos_exec_load`
にコメント明文化** (現スコープで子の argv[0] を読むものは無いので未対応のまま)。

## [Phase 3 — Ray IV 起動 (RIN.COM 自動常駐) + SJIS 全角 tty 描画 + フォント関連の堅牢化] — 2026-05-31

**背景:** T6 として Ray IV (`ray_iv2a.lzh`) に着手。doc/strings 解析で「Ray は起動時に常駐音源ドライバ
`RIN.COM` を自前で EXEC して常駐させる」構成と判明。EXEC・TSR・DUP を実装して **RIN 常駐 → FM 音楽
再生 → ENV/データ読込 → メインメニュー描画まで動作**。その過程で「日本語が化ける」既知課題を深掘りし、
原因を fontrom 周りに特定した。

**1. AH=4Bh EXEC の COM 子対応** (`dos_loader.c::qb_dos_exec_load`)。従来は MZ 専用で非 MZ を `-3` 弾き。
Ray が EXEC する `RIN.COM` は .COM なので即失敗していた。MZ/ZM マジック判定で EXE/COM を分岐し、COM は
全体を body として `子PSP:0x100` にロード、全 segreg=PSP、IP=0x100、SP=0xFFFE (64KB 以上の塊なら)、
スタックに 0x0000 を 1 word push (near RET → PSP:0000 = INT 20h)。EXE 経路は従来どおり。

**2. AH=31h Keep Process (TSR)** (`dos_loader.c::qb_dos_signal_tsr` + `dos_int21.c`)。子を DX パラグラフに
縮小し**所有者を子 PSP のまま残す (free-on-terminate しない=常駐)**、親 (Ray) へ復帰。`AH=4Dh` で読める
終了コードに AL をセット。RIN.COM が自身を常駐させる本線経路。

**3. AH=45h/46h DUP/DUP2** (`dos_int21.c`)。FILE* ベースなので同 path/mode で開き直し + 元位置へ seek した
独立ハンドルを返す。ファイルハンドル表に `mode` フィールドを追加。Ray が `RAY_IV.RAY` を dup する経路用。

**4. SJIS → 全角 (漢字) tty 描画** (`dos_int21.c`)。tty に Shift-JIS 第1バイト (0x81-9F/E0-FC) 検出 →
次バイトと合成 → SJIS→JIS 変換 → PC-98 テキスト VRAM の漢字セル (低=ku, 高=ten|0x80) を隣接 2 セルに書く
(`sjis_to_jis`/`vram_put_kanji`/`tty_kanji_putc`/`TTY_SJIS2`)。NP2kai `pc98knjcpy`↔`maketext` のレイアウト
`(ten<<12)|(ku<<4)` と整合。**符号化は正しいが、現 `font.bmp` は標準 JIS 配置の漢字を持たない** (下記) ため
現状は休眠。半角カナ (0xA1-0xDF) は単バイト ANK のまま。tty の生バイト stderr エコーは既定 OFF に
(`g_tty_echo_dbg`、ブラウザで巨大スタックトレースが量産されコンソールが埋まるため)。

**5. フォント: リセット時の fontrom ゼロ埋め抑止** (`tools/np2kai_patches/02_font_reset_fix.patch`)。
`pccore_reset()` が `ZeroMemory(mem + FONT_ADRS, 0x08000)` で fontrom 先頭 0x8000 (= JIS 点 0..7 の漢字
ブロック) を**毎リセット消去**していた。本家は消去後 `hook_fontrom` が OS フォントから再生成するが、
Wasm にそのバックエンドが無く、`font_load` も `pccore_init` で一度きりのため、**点1..7 の漢字 (あ/い/う 等)
が永久に欠ける**。この抑止で全漢字が生き残る (generic 改善)。

**フォント配置に関する重要な発見 (未解決の保留課題):**
- font.bmp に対し `pc98knjcpy`/`pc98ankcpy` の読み取りをローカル再現して検証 → **ANK は正しいが、現
  font.bmp の漢字は我々の tty(maketext) が使う標準 JIS の (ku,ten) 配置と一致しない** (tty で「日本語漢字」
  →「頓房弧粥孜」と別字、ひらがなは空白)。一方 **さめがめ等の実ゲームはこの配置に合わせて漢字を読む**
  ので正しく出る。
- 検証用に X11 `jiskan16.pcf` (16x16 JIS 漢字) を標準 JIS 配置で font.bmp に注入すると **tty は直るが
  さめがめが壊れる** (位→一)。両者は同じ fontrom 領域を別レイアウトで奪い合うため両立しない。
- → **font.bmp は元のまま維持** (実ゲーム動作 + 既存書体を優先)。tty(maketext) 日本語表示は別課題として
  保留 (実プレイ対象は自前/グラフィック描画なので実害なし)。生成ツール `make_kanji_font.py` と SJIS-tty
  コードは将来の標準 JIS フォント採用時に備えて残す (現在は未使用)。

**Ray IV の現状:** 起動 → RIN.COM を COM として EXEC → OPNA 検出 → RIN 常駐 (TSR) → FM 音楽再生 →
RAYR.ENV/RAY_IV.RAY 読込 (DUP 含む) → **メインメニュー (テキスト) 描画**まで動作。ただし**オープニング
表示の手前で Ray 内部の描画/イベント待ちループ (`CS:IP≈0110:0xada0-0xb0be`, DS=グラフィック VRAM) に
入ったまま進まず画面は黒** (音楽は鳴る)。フォントでも bitac でもキーIRQでもない (IVT[09]=BIOS のまま確認)
Ray エンジン内部の課題で、深い RE が必要。Phase 3 合格条件 (起動・デモ確認) は満たすが完全表示は保留。

**新規ツール:** `tools/dos_loader/sjistest.com.py` (SJIS 漢字描画の単離検証 COM)、
`tools/dos_loader/make_kanji_font.py` (jiskan16 を標準 JIS 配置で font.bmp 注入、現在未使用)。

## [Phase 3 — コードレビュー指摘の修正 (0Ch 入力バグ + 潜在エッジ + コメント陳腐化)] — 2026-05-30

**背景:** ローダ/INT 21h のコードレビューで洗い出した不具合を修正。すべてコンパイル確認済
(警告ゼロ)。現テストスイートが実行する経路は さめがめ / ザルバール / Super Depth LZH の
**ブラウザ回帰確認が未実施** なので、次セッションで実機確認すること (特に MCB self-shrink 周り)。

**1. 🔴 バグ修正 — AH=0Ch (flush 後入力) が再ポーリングのたびに入力を捨てる** (`dos_int21.c`)。
- `int21_0c_flush_input` は内側がブロッキング系 (01/07/08/0A) のとき、入力待ちで `CPU_IP` を
  巻き戻して同じ INT 21h を踏み直す。このときゲストの AX は不変で **AH=0Ch のまま再入** するため、
  毎回 `kb_flush()` が走り、待機中に届いたキーを捨てて**永久に入力が完了しない**無限ループだった。
- `g_0c_flushing` ラッチを追加し、**flush は 0Ch の初回 1 回だけ**に限定 (内側 fn が完了したら解除、
  `qb_dos_tty_reset` でもクリア)。現スイートは PC-98 キーを INT 18h で読むため未行使パスだが、
  「将来の種」として根治。

**2. 🟡 潜在エッジの堅牢化:**
- **MCB self-shrink の二度掛けでアリーナ全消去** (`dos_loader.c`)。最上位 PSP (0x0100) への 4Ah を
  毎回「アリーナ起点確定=チェーン再初期化」と解釈していたため、起動後にもう一度 self-shrink すると
  その間の 48h 確保ブロックを巻き込んで消す危険があった。`g_prog_shrunk` で**初回のみ初期化**し、
  2 回目以降は保守的に成功扱い (チェーン不変) に。loader-start で 0 に戻す。
- **EXEC エラーパスの子ブロックリーク** (`dos_loader.c::qb_dos_exec_load`)。reloc テーブルの
  範囲外チェックを MCB 割り当ての**後**で行っていたため、不正な子 EXE で抜けると所有者なき
  ブロックがリークしていた。**確保前に前段チェック**へ移動 (`qb_dos_stage_exe` と同様)。
- **EXEC 子の DTA 既定が親 PSP を指す** (`dos_loader.c` + `dos_int21.c`)。DTA を 1 本しか持たない
  ため、子が AH=1Ah 無しで FindFirst すると親 PSP:0080 (cmdline 領域) に結果を書いていた。
  exec frame に親 DTA を退避 → 子の既定を子 PSP:0080 に設定 → 子終了で親 DTA を復元 (per-process
  DTA 相当)。アクセサ `qb_dos_dta_get_packed`/`qb_dos_dta_set` を `dos_int21.h` に追加。
- **AH=4Bh EXEC の子イメージ 256KB サイレント切り捨て** (`dos_int21.c`)。`childbuf` 超のファイルを
  黙って truncate して壊れた EXE を実行していた。事前 `stat` で大きすぎれば**明示的に失敗** (AX=8)。
- **AH=2Ch (Get Time) の DL (1/100秒) が常に 0** (`dos_int21.c`)。`gettimeofday` で秒未満を実値返し、
  time-seed 系ゲームの乱数エントロピーを確保 (同一秒内のシード衝突を回避)。

**3. 🟢 コメント陳腐化修正 (MCB チェーン化の取りこぼし):**
- `dos_int21.c` ヘッダ / `int21_49_free` / `dos_loader.c` ヘッダ / `dos_loader.h` の「bump allocator /
  no-op success / 常に成功扱い=全メモリ保持」記述を、実装どおり **MCB チェーン (first-fit+coalesce+
  分割) + EXEC** に更新。`dos_int21.c`/`dos_int21.h` の「20 fn / T4 範囲」も現状 (~35 fn / T1-T5) に。
- `qb_dos_alloc_reset` のプロト引数名を `image_end_paragraph` → `arena_base_para` (定義と一致)。

## [Phase 3 — DOS メモリマネージャを MCB チェーン化] — 2026-05-30

bump allocator (free=no-op、推定 alloc ベース) を、実 DOS に忠実な **Memory Control Block
チェーン**に置換 (TODO ギャップ④解消)。MCB をゲストメモリに実体として置き
(`'M'`/`'Z'` + 所有者 PSP + サイズ)、アリーナ (プログラム末尾〜0xA000) を管理:
- **48h**: coalesce → first-fit → 大きければ分割。所有者 = 現プロセス PSP。失敗時は largest free。
- **49h**: ES-1 の MCB を空きに + coalesce。
- **4Ah**: 縮小 (末尾を空きに分割) / 拡大 (次が空きなら結合、不足なら largest+CF)。
  最上位 PSP の self-shrink はアリーナ起点を確定。
- **EXEC**: 子に最大空きブロックを割り当て (DOS の EXEC と同じ)、子は 4Ah で自身を縮める。
- **子終了**: その PSP が所有する全ブロックを解放 (DOS の free-on-terminate)。

**成果:**
- **ザルバールの面ごと ~64KB リーク解消** — 子 PSP が一定 (20DE 固定)。以前は +64KB/面で
  〜8 面で枯渇していた。
- **Super Depth (DEPTH100.LZH) がプレイ可能に** — T4.5 の「MML 音楽ドライバ hang」(既知課題) が
  解消。**真因は音楽ドライバではなく、bump allocator が壊れた/重複したバッファを返していた
  メモリ破壊**だった。depth がコンパイル済 MML を置くバッファが壊れ、ドライバが生 MML を舐めて
  無限ループしていた。忠実なメモリ管理で根治 (深い RE は不要だった)。
- さめがめ / ザルバール 回帰なし。

## [Phase 3 T5 — ザルバール プレイ可能 (AH=4Bh EXEC 実装)] — 2026-05-30

**成果:** `zarfw.lzh`「ザルバールの蒸留塔」が **DOS なし** で起動 → タイトル → マウスでメニュー →
ゲーム盤面表示 → **マウスで壁の生成/破壊が可能** = **プレイ可能**。Phase 3 ローダ対象 **2/4**
(さめがめ + ザルバール)。

**構造の発見:** `zar.exe` は**ランチャ**で、`siz3.exe`/`siz4p.exe`(実体エンジン) を **INT 21h
AH=4Bh EXEC** で起動する (cmdline 例 `"SIZ01 ZBG2"` = 面 + 図柄)。面 MAP/CND・図柄 CHL は
エンジン EXE に埋め込み (siz が自分自身を open+seek+read)。EXEC 未対応では「即ゲームオーバー」
に見えていた。

**1. リグレッション修正 — AH=4Ah で alloc ベースを正直化:**
- 堅牢化コミット (c92ff53) が EXE alloc 推定式を旧 `SS+0x1000` から変えた結果、起動時に自前で
  スタックを移動する zar で確保領域がスタックを破壊して暴走していた (zar 未検証だった)。
- `int21_4a_resize` で **`ES == 現プロセス PSP` の self-shrink 時に alloc ベースを `ES+BX` に更新**。
  ローダ推定でなく**ゲームが宣言した保持領域の上**に確保するので推定式に依存せず堅牢。
  現プロセス PSP は `qb_dos_cur_psp()` で追跡 (EXEC した子は PSP が 0x0100 でないため)。

**2. INT 21h 拡張 (zar が実際に叩くギャップを証拠ベースで実装):**
- `47h` Get Current Dir → 空文字列(ルート)+CF=0、`2Fh` Get DTA、`19h` Get Drive、`33h` Ctrl-Break。
- コンソール入力系 `01/06/07/08/0A/0B/0C` (blocking は `bios18.c` AH=00h と同じ `CPU_IP--`/
  `REMCLOCK=-1` 再ポーリング)。※現スイートでは未行使 (PC-98 は INT 18h でキーを読む) の保険。

**3. AH=4Bh EXEC (段階1.5 = 親常駐・子を上にロード):**
- 最初「子で親を置換」したら siz が自データへ暴走 (`PC=08e2:0ee3` のデータ停止)。**親(zar)は
  IVT フックを仕込み常駐前提で子を起動するため、置換すると破壊される**のが真因。
- `qb_dos_exec_load()` で**親を残したまま子をロード** (MZ パース + `child_img` ベースで reloc +
  子 PSP 構築〔親 PSP を 0x16 に保存〕+ env/cmdtail セット + CPU を子エントリへ)。
  親メモリ/IVT は無傷なので IRQ もコールバックも壊れない。**これでプレイ可能**。
- **段階2 (親復帰)**: 子起動時に親コンテキスト (戻り CS:IP/SS:SP/regs/PSP) を `g_exec_stack` に退避、
  子の 4Ch/INT20h 終了で親を復元 (CF=0=成功)、`AH=4Dh` も追加。→ クリアで次面・quit でタイトルの
  往復が成立。**ブロッキング入力の IF デッドロック修正** (quit の `AH=07h` 待ちが黒画面で固着 →
  待ち中だけ `CPU_FLAG |= I_FLAG`) も入れて quit→タイトル復帰が成立。

## [Phase 3 — コードベース堅牢化 (場当たり実装の解消)] — 2026-05-30

**背景:** 次タイトル (T5 ザルバール) 着手前にコードレビューを実施し、「今は偶然動くが将来の
種になる場当たり実装」を棚卸しして解消した。4 コミットに分割し、各段階で さめがめ (ローダ
全経路) / Super Depth (file I/O・alloc・MML 到達) の回帰確認を実施。挙動は現スイートで等価かつ
より正しい。

**1. パス解決の正規化 (`dos_path_to_host` を case-insensitive リゾルバ化):**
- DOS は大小を区別しない / Emscripten FS (MEMFS) は区別する、というギャップを「JS・C 両側で
  強制小文字化」という場当たりで埋めていた。これを廃止し、**C 側で `/run` からコンポーネント
  単位に実在名へ case-insensitive 解決するリゾルバ**に置換 (`ci_equal`/`ci_lookup`/`read_dos_rel`/
  `resolve_dir`)。**サブディレクトリも保持**。実証: 実体 `SAME.KDT` ↔ ゲーム要求 `same.kdt` を解決。
- 解決状態を返し **MS-DOS 準拠のエラーコード**を付与 (途中ディレクトリ欠→AX=3 path-not-found /
  ファイルのみ欠→AX=2 file-not-found)。MS-DOS は中間ディレクトリを自動生成しない挙動に合わせた。
- JS 側 `extractLzhToFs` は原ケース維持 + サブディレクトリ再現、`clearRunDir` を再帰削除に。

**2. INT 21h AH=44h IOCTL の「嘘成功」是正 + FindFirst 強化:**
- 旧実装は AL≠0 の全 sub-fn を「何もせず CF=0 成功」にしており、レジスタ未設定のまま嘘の成功を
  返す沈黙の誤動作の温床だった。**AL=00/01 のみ正規処理し、それ以外は CF=1/AX=1 (invalid
  function) + ログ**に変更 (失敗の方が切り分けが容易)。
- FindFirst (4Eh/4Fh): **属性マスクを尊重** (通常ファイルは常に返す、ディレクトリは attr&0x10 の
  時のみ)、**DTA に `st_mtime` を FAT date/time 変換して格納** (旧: 0 固定)。

**3. ローダ入口の原理化:**
- **argv[0] を実 image 名から生成** (`A:\<実名>`)。stage 関数に `name` 引数を追加し `g_stage.name`
  に保持。旧 `A:\PROG.EXE` 固定は argv[0] の basename を使うゲームで誤名になる場当たりだった
  (Super Depth のパス導出は切れ目位置が同じため不変)。
- **EXE alloc ベースをヘッダ由来に**: `e_minalloc` を保持し `max(body+e_minalloc, 実スタック頂点)`
  で算出。旧マジック `SS+0x1000` を排除、uint32 計算で overflow も安全に。
- **入口レジスタの正直化**: 出所不明のマジック `CPU_ECX=0xFF` / `CPU_EBP=0x091C` を撤去し、
  規定外レジスタは 0。AX=0 (FCB ドライブ有効) の根拠もコメント明記。

**4. コメント陳腐化修正:**
- トランポリン番地コメントを旧 `0xFFE0/FFD0/FFD8` → 実番地 `0xFEE00/EE10/EE20` に訂正。
- `dos_loader.c` 冒頭の「COM 専用 / env 空」(T1 段階) 記述を現状に更新。
- `bridge.js`: `_malloc(4)` の "1B" コメント訂正、`textVram` 用コメントの誤配置を修正。
- 不要な検証用スクショ (sd_*.png、untracked) を削除。

## [Phase 3 — T4.5: INT 21h ローダの一般修正 3 件 (CF/ZF 復帰・env/argv[0]・close整合)] — 2026-05-29

**背景:** コードレビュー中に発見した潜在バグを修正し、Super Depth (DEPTH100.LZH) で検証。
3 件とも特定タイトル依存ではなく **INT 21h ローダの一般的な正しさ** の修正で、全タイトルに効く。
さめがめ ほか実 .d88 タイトルで回帰なしを確認済。

**バグ fix:**

1. **INT 21h の CF/ZF が呼び出し元に返っていなかった** (`native/dos_int21.c`)。
   トランポリンが `F000:EE10 = NOP; IRET` で、IRET が `[SS:SP+4]` から FLAGS を pop して復帰
   するため、ハンドラが `CPU_FLAG` に立てた CF/ZF は破棄されていた (汎用レジスタ返値は無事)。
   NP2kai 純正 BIOS (`bios/bios1f.c:98-100`) と同様、`qb_dos_int21_dispatch` 末尾で **スタック上の
   FLAGS イメージ `[SS:SP+4]` に CF/ZF を書き戻す**よう修正。これがないと `INT 21h; JC error` 形の
   エラー判定や `4Fh` FindNext ループ、`_open` の `JNC` 判定 (Super Depth が依存) が機能しない。
   T1-T4 が正常系のみで CF を踏まなかったため未顕在だった潜在バグ。

2. **env ブロックの空 env で argv[0] が空読みされる** (`native/dos_loader.c::build_env`)。
   空 env (`00 | count | path...`) だと「二重 NUL (00 00) で env 終端を検出」式の C ランタイム
   (Super Depth 等) が最初の `00 00` を path 後ろのゼロ埋め領域に見つけて終端を誤認 →
   count=0 / argv[0]=空 と読む。argv[0] が空だと**自分の実行パスからデータディレクトリを得る
   ゲーム**が破綻 (depth.exe は argv[0] の最後の `\` でディレクトリを切り出し、無いとパス名
   バッファが strcat で累積)。**ダミー変数 1 個 + 二重 NUL 終端 + count + argv[0]** の実機 DOS 風
   レイアウトに修正し、二重NUL検出式・空文字列検出式どちらの cstartup でも argv[0] を読めるように。

3. **close と ioctl の標準ハンドル不整合** (`native/dos_int21.c::int21_3e_close`)。
   `44h IOCTL` は h=0..4 (CON/AUX/PRN) を「常に open の char device」扱いするのに、`3Eh Close`
   は同じ 0..4 を invalid handle と返していた。CF が実際に効くようになった (上記 1) ことで顕在化
   しうるため、close も 0..4 は no-op 成功にして整合を取った。

**Super Depth (DEPTH100.LZH) の到達点:** 上記修正で **全リソース (depth.bgm/scr/fnt/c32/...) の
読込まで到達** (以前はファイル名累積で即死)。ただし起動ロゴ後、**Bio_100% 独自の MML 音楽ドライバ**
内で hang する: 音楽イベント走査ループ (`0xFFFE` 終端の可変長レコードを舐める) が、未コンパイルの
MML バッファ (生 MML には 0xFFFE 無し) を走査して無限ループ。これは INT 21h ローダではなく音楽
ドライバ側の挙動依存で、深い RE が必要なため **既知の追加検証課題** とする (Super Depth LZH は
計画上オマケ扱い、.fdi 版は Phase 2 で動作確認済)。

**デバッグ補助 (恒久):**
- `qbDebug.regs()` (`native/bridge.c::np2kai_debug_get_reg16` + `web/player/bridge.js`) —
  16-bit CPU レジスタ (AX..IP) を一覧。ハング時のレジスタ/セグメント状態の確認に。`int21Stats()`
  と同様の on-demand 調査ヘルパー。

**撤去 (今回の調査用一時計装):** open 呼び出し元/BP チェーン/コードダンプ、read・48h alloc の
逐次ログはすべて除去済。

## [Phase 3 — T4.5 進行中 (INT 21h AH=48h/49h メモリ確保 + MIDI reset 凍結 fix)] — 2026-05-29

**状態:** Super Depth (DEPTH100.LZH) 対応の途中まで。**プレイ可否は未検証**（次セッションで
ロード→動作確認が必要）。今回はメモリ確保 API と、調査中に判明したブラウザ凍結バグの fix までを
コミット可能な状態に整理した。

**追加した INT 21h:**
- **48h Allocate Memory** / **49h Free Memory** — `native/dos_loader.c` の最小 bump allocator。
  loader-start で `qb_dos_alloc_reset()` が image 末尾以降の paragraph を base に設定、上限
  0xA000 (640KB)。49h は no-op 成功 (bump なので巻き戻さない)。Phase 3 の小規模テストでは十分。

**バグ fix (調査中に発見):**
- **MIDI reset → ブラウザ凍結** (`native/qb_commng.c`): リセット時の `COMMSG_MIDIRESET` は
  `midireset()` 内で 16ch × `sound_sync()` を回し、`CPU_CLOCK` 累積状況によって
  `streamprepare()` が大量サンプルを生成 → Wasm でメインスレッドが固まる。我々は実際に MIDI
  出力を使わない (vermouth soundfont 未ロード) ため、2 回目以降の reset での全ボイス停止は
  省略。シングルトン化で dangling pointer は既に解消済なので実害なし。

**デバッグ補助 (恒久):**
- `qbDebug.int21Stats()` / `int21Reset()` — INT 21h の AH 別呼び出し回数を on-demand で集計。
  既存 qbDebug 群と同じくスパムにならない調査ヘルパー。

**撤去 (今回の調査用の一時計装):** `pccore_reset` の段階ログ、`run_frame` のハングプローブ、
INT 21h read の rate-limited ログ、JS の `[BREADCRUMB-*]` 等はすべて除去済。

## [Phase 3 Day 1 — T4 通過 (さめがめプレイ可能、INT 21h 20 fn + dirty-flag 真因解明)] — 2026-05-28

**何が動いたか:** `sam98210.lzh` (さめがめ v2.10 by kyoto & W.Yossy) が **DOS なしで**
LZH → ローダ経由で起動、メニュー → Start Game → カーソルキー移動 + スペースで領域選択 +
領域消去まで**プレイ可能**。Phase 3 ローダの **実ゲーム初通過**。さらに、ゲーム遷移時の
テキスト残留 (ハイスコア表が VRAM に残って透ける) も解決。

**最大の発見 (1日丸ごとハマった真因):**

NP2kai のテキスト面描画は **セル単位の dirty-flag 最適化 (`tramupdate[]`)** を持っており、メモリ直書き
(`mem[0xA0000+] = ...`) では dirty が立たず**前フレームのキャッシュが残る**。VRAM の
実状態は空でも画面に「消えるはずのテキスト」が表示され続け、attribute 仕様 (TXTATR_ST,
secret bit) の解釈や ESC[2J 経路を何度も検証してハマった。

→ 解決: `vram_clear_all` と `vram_put_char` で **メモリ直書き直後に
`gdcs.textdisp |= GDCSCRN_ALLDRAW2`** を立てて NP2kai に「次フレーム全行再描画」を通知。
これだけでメモリ実状態と画面表示が一致。

**追加した INT 21h (20 fn):**
- システム: 02h/06h Direct console I/O / 09h / 1Ah Set DTA / 25h/35h Set/Get Vec /
  2Ah/2Ch Get Date/Time / 30h DOS Ver (5.00 を名乗る)
- ファイル: 3Ch Create / 3Dh Open (mode 0/1/2) / 3Eh Close / 3Fh Read / 40h Write /
  41h Delete / 42h Seek (whence 0/1/2)
- 属性/IOCTL: 43h Get/Set Attr / 44h Get Device Info — **h=0..4 (CON/AUX/PRN) 全てを
  char device 扱い** (実機 DOS 互換、最初 h=3/4 で error 返していた)
- メモリ: 4Ah Resize (常に成功扱い、我々は全メモリ保持)
- 終了: 4Ch Terminate
- ディレクトリ: 4Eh Find First / 4Fh Find Next (DTA に書き込み、`/run/` を opendir スキャン)

**追加した実機相当の細部 (どれもさめがめハマりの試行錯誤で発見された):**

- **PC-98 ANSI/ESC パーサ** (`dos_int21.c::tty_putc`): ESC c / ESC * (reset+clear)、
  CSI [n;mH (cursor pos)、[nA-D (cursor move)、[nJ (erase display)、[nK (erase line)、
  [nm (SGR、無視)、`[>nh,l` mode set。**`[>5h/l` は GDCSCRN_ENABLE bit を操作** (PC-98
  console driver 拡張、テキスト面の master ON/OFF)。BIOS の `INT 18h, AH=0Ch/0Dh` と等価
- **未使用 software INT の IRET stub** (`dos_loader.c::qb_dos_loader_start_hook`):
  IVT[0x22..0xFF] のうち 0 のままのエントリを `0xFEE40` の IRET-only stub に向ける。
  これがないと、`INT 33h` (マウスドライバ) を叩いた瞬間に 0:0 にジャンプ → ゴミ命令
  を実行 → 偶然 `CD 20` バイト並びを踏んで INT 20h で exit、という事故が起きる
- **正規 env segment** (`QB_DOS_ENV_SEG = 0x00F0`): cstartup の env scan が暴走しない
  よう `\0\0` + count=1 + `A:\PROG.EXE\0` で最小 env を作って PSP[0x2C] に設定
- **AH=44h IOCTL の char device 判定**: h=0..4 (CON/AUX/PRN) 全てを bit7 set で返す。
  実機 DOS と整合 (一部のゲームの環境検出に使われる)
- **LZH ファイル名 lowercase 化** (`bridge.js::extractLzhToFs`): Emscripten FS は
  case-sensitive、LZH 内ファイル名が大文字でも DOS path 変換 (`dos_path_to_host`) は
  小文字化するので、書き出し側も小文字化して合わせる

**UI 改善:**
- **`■ Stop` ボタン** (`index.html` + `bridge.js`): 実行中 (polling 中) に出現、polling
  を強制停止 + Run ボタン再有効化。長時間ゲームが exit しないと Run 不可能だった問題を解消
- **連打防止 + focus 外し**: Run click 直後に `runButton.blur()` + `disabled = true`。
  これがないと Start Game の Enter キーが Run ボタンの再 click を引き起こして同じ
  EXE が再 stage されてしまう罠

**debug 用 export 追加:**
- `np2kai_debug_get_textdisp/grphdisp` (bridge.c): `gdcs.textdisp/grphdisp` を読む。
  bit 0x80 (GDCSCRN_ENABLE) でテキスト面/グラフィック面の master ON/OFF を確認
- `qbDebug.watchTextdisp(durationSec)` (bridge.js): textdisp 値の時系列変化を観測
- `qbDebug.textVram(nrows)` (bridge.js): テキスト VRAM の中身を ASCII で一覧

**設計判断:**
- **dirty-flag 通知は GDCSCRN_ALLDRAW2 一択**: セル単位 dirty (`tramupdate[]`、当時は内部詳細
  不明・2026-06-11 に確認) を個別に立てる代わりに「全セルを次フレーム再描画」フラグで対応。
  毎 putc で立つので最適化余地はあるが、無害 (NP2kai 自身の合成 BIOS bios18.c と同じイディオム)
- **default attribute は 0xE1**: NP2kai の `bios_memclear` も `bios0x18_16(0x20, 0xe1)`
  を呼んでおり実機 BIOS 初期値と同じ。途中 0x00 (secret) で埋める実験もしたが、真因が
  dirty-flag だったので戻した
- **同 .num は削除しない**: 作者本人の sample スコア (kyoto, W.Yossy 等) はゲーム作者の
  意図的な「初回起動を賑やかに見せる」演出なので、これがハイスコア表に出るのは仕様

**残課題 (Phase 3 合格条件外、後回し可):**
- グラフィック VRAM 直書きをする場面が来たら同じ dirty-flag 対応が必要 (`gdcs.grphdisp`)
- INT 21h ログは UNIMPL / open / delete 系のみで静音化済だが、verbose flag 化の余地

**次:** T4.5 (Super Depth LZH = `DEPTH100.LZH`)。VSYNC/Timer IRQ + FM 音源 + 大量データ
read。INT 21h は揃ったので、IRQ 配送と FM port 直叩きが本番。

---

## [Phase 3 Day 1 — T2/T3 通過 (PSP cmdline + MZ EXE ローダ)] — 2026-05-28

**何が動いたか:** 同日中に T2 (PSP cmdline) と T3 (MZ EXE + reloc) を通過。
`args.com` が cmdline 入力 `-k` を画面に `ARGS:[ -k]` (先頭スペース込み) として再現し、
`hello.exe` が 1 件の reloc 適用を経て multi-segment 起動 → `HELLO EXE` 表示 → exit 0。
これで Phase 3 ローダは COM / EXE 両 image 形式に対応、PSP 経由の引数渡しも実装済み。

**T2 (PSP cmdline) で入った変更:**
- **`native/dos_loader.c`** — `stage_cmdline()` ヘルパに切り出し、cmdline が空でなければ
  先頭にスペースを 1 byte prepend (実 DOS の PSP tail 慣例。JS は raw 文字列を渡す前提で
  C 側が正規化)。`build_psp` の PSP[0x80] = 長、PSP[0x81..] = 本体、PSP[0x81+len] = 0x0D
  終端はそのまま
- **`tools/dos_loader/args.com.py`** (52 byte) — `MOV CL,[80h]` → `ADD BX,CX` で
  PSP[0x81+len] (= 0x0D) を `MOV BYTE [BX],'$'` で '$' 上書き → 3 回の AH=09h
  (`ARGS:[` + PSP cmdline + `]\r\n`) → AH=4Ch exit
- **`tools/dos_loader/build.sh`** — args.com もビルド

**T3 (MZ EXE) で入った変更:**
- **`native/dos_loader.h`** — `QB_DOS_EXE_IMAGE_SEG = 0x0110` (= PSP 直後の paragraph)、
  `qb_dos_stage_exe` プロト
- **`native/dos_loader.c`** —
  - `g_stage.buf` を **64KB → 640KB** に拡張 (PC-98 基本メモリ上限と一致、DOS EXE 1 本が
    物理的に取れる最大サイズ)。Wasm .bss なのでランタイムコストは初期化のみ
  - `g_stage` に EXE 用フィールド (`exe_cs/ip/ss/sp`) 追加
  - `qb_dos_stage_exe(image, size, cmdline)` — MZ/ZM 両 magic 許容、ヘッダ整合検査
    (e_cp/e_cblp/e_cparhdr/e_crlc/e_lfarlc の値域確認、エラーコード -3〜-9)、body は
    header strip して staging buf にコピー、reloc は (seg×16+off) の word に
    `QB_DOS_EXE_IMAGE_SEG` を即時加算
  - `qb_dos_loader_start_hook` を kind で COM/EXE 分岐。COM は従来通り 0x0100:0x0100、
    EXE は `image_base_seg:0` に body コピー + `CS = image_base + e_cs`, `IP = e_ip`,
    `SS = image_base + e_ss`, `SP = e_sp`、DS/ES は両者とも PSP セグメント
- **`native/bridge.c/h` + `native/CMakeLists.txt`** — `np2kai_dos_stage_exe` を export
- **`web/player/bridge.js`** — `dosStageExe` cwrap、`stageAndRunCom` → `stageAndRunImage(isExe)`
  に統一、`handleRunDrop` の拡張子マップに `.exe` 追加
- **`tools/dos_loader/hello.exe.py`** (76 byte) — 32B MZ ヘッダ + 44B body (18B コード +
  14B NOP padding + 12B "HELLO EXE\r\n$")。reloc 1 件 (body off=1, seg=0) で
  `MOV AX, 0002h` の immediate を image_base 加算 → DS=0x112 で MSG 参照

**副次バグ修正 (T3 検証時に発見):**
- **`native/dos_int21.c/h`** — `g_cur_row/col` が `static` で `pccore_reset` を跨いで残り、
  連続実行のたびに画面が 1 行ずつ下にズレるバグ。`qb_dos_tty_reset()` を export し、
  `loader_start_hook` の PSP 構築直後で毎起動ごとに (0,0) へリセット
  (BIOS POST は VRAM 自体は clear するが、我々の C 側 cursor は独立なので明示リセットが必要)

**設計判断 (この回で確定):**
- **staging buffer = 640KB**: PC-98 基本メモリの物理上限 (0x00600-0x9FFFF) と一致。これ以上
  大きな EXE は DOS でも素直にロード不能なので、原理的な上限値。Wasm 線形メモリ余裕あり
- **EXE image base segment = 0x0110**: PSP セグメント (0x0100) の 256 byte 直後 = 16 paragraphs
  先。実 DOS の慣例通り
- **cmdline 先頭スペースは C 側で付与**: JS は raw 文字列を渡し、C 側 `stage_cmdline` が
  prepend。args.com / 実タイトル両方で一貫した PSP tail を保証 ([[feedback-dos-loader-trampoline]])

**次:** T4 (さめがめ `-k` keyboard モード、sam98210.lzh)。INT 21h でファイル read 系
(3Ch/3Dh/3Eh/3Fh/40h/42h)、メモリ系 (48h/49h/4Ah)、システム系 (25h/2Ah/2Ch/30h/35h)、
属性/IOCTL (43h/44h) の実装が控える。Super Depth (T4.5) で 43h/44h は確実に必要。

---

## [Phase 3 Day 1 — T1 通過 (最小 COM ローダのフルチェーン)] — 2026-05-28

**何が動いたか:** PC-98 用の最小 COM 実行ファイル (`hello.com` 28 byte) が **DOS なしで**
ブラウザで起動・実行・終了。画面に `HELLO PHASE3`、ステータスに `exit code=0`。
これは Phase 3 ローダ機構の **最小チェーン全工程が初めて通った** マイルストーン。

**仕組みの肝 — DOS の再現ではなく "DOS のフリ":**
- guest 内には DOS のコードは **1 行もない** (8 byte の boot sector のみ)
- INT 21h ハンドラは **エミュレータ側 C 言語で実装** (NP2kai の NOP→biosfunc フック機構を流用)
- COM ファイルは「DOS で動いているつもり」だが、実体は C 関数が応答

**追加:**
- **`native/dos_loader.c/h` + `native/dos_int21.c/h`** (合計 ~310 行) — 主要 API:
  - `qb_dos_stage_com(image, size, cmdline)` — JS から呼ぶ image ステージング
  - `qb_dos_loader_start_hook()` — 0xFEE00 で発火、PSP 構築 + image コピー + CPU 状態書換
  - `qb_dos_int21_dispatch()` — 02h/09h/4Ch を実装 (text VRAM 風 tty 出力付き)
  - `qb_dos_install_trampolines()` — `bios_initialize` から呼ばれて BIOS area に NOP プリインストール
  - `qb_dos_get_exit(code_out)` — JS の polling 用
- **`tools/dos_loader/`** — `boot.asm` (8 byte 自己起動、F000:EE00 へ far jmp) +
  `make_d88.py` + `hello.com.py` (T1 テスト用 COM 合成) + `build.sh`
- **`tools/np2kai_patches/01_dos_loader_hooks.patch`** — NP2kai サブモジュール改変
  (bios.c: extern decl + `qb_dos_install_trampolines` 呼び出し + biosfunc switch case 3 個)。
  `emscripten/build.sh` が未適用なら自動 apply
- **`web/assets/loader.d88`** — 1.3MB の 2HD ブートディスク (boot sector に 8B、残りゼロ)
- **`web/index.html`** — `.com`, `.exe` を accept リストに追加
- **`web/player/bridge.js`** に COM 直接実行経路 (`stageAndRunCom`) — ヒープに転送 → stage →
  loader.d88 を A: に挿入 → reset → 100ms polling で exit 検知 → ステータス更新
- **`native/bridge.c/h`** に export 2 つ: `np2kai_dos_stage_com`, `np2kai_dos_get_exit`

**実行フロー (動作確認した):**
1. boot sector (1FC0:0) → `CLI; JMP FAR F000:EE00`
2. 0xFEE00 の NOP → `ia32_bioscall` → `biosfunc(0xFEE00)` → `qb_dos_loader_start_hook`
3. IVT[0x20/0x21] 設置 + PSP 構築 + image コピー + CS:IP/SS:SP 書換
4. CPU が 0x0100:0x0100 から hello.com 実行
5. `INT 21h` → IVT[0x21] → F000:EE10 → NOP → `biosfunc(0xFEE10)` → `qb_dos_int21_dispatch`
6. AH=09h → DS:DX を '$' まで text VRAM へ + stderr
7. AH=4Ch → `qb_dos_signal_exit(code)` → CS:IP を F000:EE30 (HLT;JMP -3) に飛ばして停止

**設計の罠と対処:**
- **トランポリン番地の linear address 計算** — F000:EE00 = `(0xF000<<4)+0xEE00` = **0xFEE00**
  (segment×16+offset)。最初 case `0xFFE0` (= offset のみ) としていて hit せず詰まった
- **既存 BIOS RAM の予約区域** — `0xFD800-0xFEC37` (biosfd80.res)、`0xFFFE8/0xFFFEC`
  (bootstrap NOP+RETF)、`0xFFFF0` (reset vector) — 全て避けて `0xFEE00-0xFEE32` に配置
- **ニワトリ卵問題** — 「NOP が踏まれたら biosfunc が発火」のフックなので、最初の NOP は
  guest が踏む前に存在していなければならない。フック内で NOP を書く設計だと永遠に発火しない。
  → `bios_initialize` (毎リセット呼ばれる) で `qb_dos_install_trampolines()` を呼んで pre-install
- **終了処理** — INT 21h AH=4Ch では「DOS なら program に戻らず」だが、エミュ側で CS:IP を
  HLT ループに書き換えるだけで停止できる。`LOAD_SEGREG` が `ia32_bioscall` 末尾で自動実行されるので
  `CPU_CS`/`CPU_IP` への代入だけで CPU が次サイクルから新番地へ飛ぶ

**規模:** guest 側 asm = 8 byte、C 側 ~310 行、NP2kai 改変 = 6 行 (patch 化)、JS 配線 ~50 行。
FreeDOS をブート完走させる路線と比べ「BIOS ホール `E869:075B` のような未実装 BIOS 番地に
飛び込んでハング」のリスクが構造的にゼロ (我々は INT 21h と loader-start しか踏まない)。

**次:** T2 (PSP cmdline 検証) → T3 (MZ + reloc) → T4 (さめがめ) → T4.5 (Super Depth LZH) → T5 (ザルバール)。
INT 21h の追加実装が必要なのは {25h/2Ah/2Ch/30h/35h/3Ch/3Dh/3Eh/3Fh/40h/42h/**43h**/**44h**/48h/49h/4Ah}。

---

## [Phase 3 Day 0 完了 — LH5 / ZIP-deflate / VSYNC IRQ / Run UI] — 2026-05-27

### 追加 (Day 0c — VSYNC IRQ 配送パス確認)
- **`tools/vsync_test/boot.asm` + `vsync_test.d88`** — 1024 byte 自己起動。
  IVT[0x0A] (IRQ 2 / CRT VSYNC) に独自 ISR を仕込み、master IMR の bit2 解除、
  port 0x64 OUT で `gdc.vsyncint=1` を arm、ISR 内で text VRAM にカウンタを 8 桁
  16 進で表示しつつ port 0x64 を再叩きして次の VSYNC を arm。56Hz でカウンタが
  回ることをユーザが目視確認 → **NP2kai の VSYNC IRQ 配送経路は健全**、Phase 3
  ローダで rabbit (KEY/VSYNC 占有) を狙う前提が成立
- NP2kai 側コード調査の memo: VSYNC IRQ は `pccore.c:1646 pic_setirq(2)` で `screenvsync`
  内発火、有効化は port 0x64 への OUT で `gdc.vsyncint=1`、PC-98 master 8259 EOI は
  port 0x00 へ OCW2=0x20

### 追加 (Day 0a — LH5 デコーダ)
- **`web/player/archive.js`** — LZH アーカイブパーサ + LH5/-lh0- デコーダ (~250 行)。
  Okumura/Yoshizaki リファレンスを参考に PT-len / C-len / NP の Huffman 木を再帰
  オブジェクトで構築、8KB sliding window + LZ77 一致コピーで復元。Level 0/1 ヘッダ
  対応、`-lh5-` (LZSS+動的 Huffman) と `-lh0-` (stored) のみカバー。libarchive.wasm を
  引かない決定 (テスト 5 本の LZH が全て -lh5-/-lh0- のみと判明したため)
- **`tools/lh5_test.js`** — node 上で `parseLzh` を実行、`lha xq` 出力と
  byte-by-byte 比較する検証スクリプト。**4 アーカイブ全 39 ファイルで完全一致**
  (rabbit31 ×2, sam98210 ×12, zarfw ×5, ray_iv2a ×20)
- **LZH Level 1 ヘッダの ext chain 罠を解明** — basic header の末尾 2 byte が
  「最初の ext header のサイズ」(LE)、各 ext header の末尾 2 byte が次の ext size。
  最初これを誤って「basic 直後に独立した ext-size フィールド」として読み、データ
  領域を ext header と解釈してエントリ 1 個目しか取れなかった (修正済)

### 追加 (Day 0b — ZIP-deflate)
- **`parseZip(bytes)` async** (`web/player/archive.js`) — Local File Header チェーン
  パーサ + `DecompressionStream('deflate-raw')` で展開。method 0 (stored) と
  method 8 (deflate) 対応、ZIP64 / encrypted / data descriptor (bit 3) は throw
- **ブラウザ本体 API (DecompressionStream) を採用** — 追加バンドル 0KB、Chrome/Firefox/
  Safari 全て対応 (Chromebook 想定で問題なし)。fflate vendoring せず、INFLATE 自前
  実装もせず。LH5 を自前で書いた方針との非対称性は意図的 (deflate は LH5 と違って
  複雑な codec で、ブラウザ本体が用意してくれているなら使うのが筋)
- **Super Depth zip → .fdi 復元検証** — `parseZip` を node 上でも実行 (Node 20 は
  DecompressionStream を global で持つ)。1,265,664 byte の .fdi が byte-perfect 一致

### 追加 (Run スロット UI)
- **`web/index.html`** — A:/B:/C:/D: の横にオレンジ系の Run スロット (.lzh/.zip 投入用)。
  下に「Title / Entry / Args / ▶ Run / status」の run-config 行 (デフォルト hidden、
  ドロップ時に表示)。`accept` リストに `.lzh,.zip` 追加
- **`web/player/bridge.js`** Run 処理 — Run スロットへの D&D・クリック・ファイル選択を
  既存ドライブ経路と分離。`db/games.json` を fetch して file.name でルックアップ、entry/
  cmdline を pre-fill。Run ボタン:
  - kind=`lzh`: `parseLzh` → `/run/{filename}` に Emscripten FS で書き出し
  - kind=`zip-fdi`: `parseZip` → `.fdi` を抜いて `new File(...)` でラップ → 既存の
    `loadDiskFromBlob(file, 'fdd', 0)` 経路に流す (Phase 2 動作確認流儀)
- **`qbDebug` 拡張** — `ls('/run')`, `read(path)`, `readSize(path)`, `fs` (raw M.FS) を
  追加。DevTools コンソールから展開ファイルを確認できる

### 追加 (data / scaffolding)
- **`db/games.json`** — テスト 5 本 + Super Depth の `{title, kind, entry, cmdline, notes}`
  を populate。kind は `lzh` (Phase 3 ローダ経路) / `zip-fdi` (Phase 2 FDD 経路)
- **`web/db`** → `../db` シンボリックリンク — emrun が `web/` を serve するので
  `db/games.json` をフロントから fetch できるようにする。canonical な場所は root の `db/`

### Phase 3 Day 1-2 設計策定 (TODO.md に取り込み)
- **トランポリン機構**: NP2kai 既存の「NOP @ BIOS 領域 → `ia32_bioscall` → `biosfunc(adrs)`」
  を再利用 (USE_CUSTOM_HOOKINST 不要)。`bios.c:biosfunc()` の switch に case 追加するだけ
- **空き BIOS 領域 0xFE000〜** に NOP+IRET のペアを配置:
  `0xFE00:0000` = INT 21h dispatcher、`0xFE00:0010` = INT 33h、`0xFE00:0080` = ローダ起動
  フック (CS:IP/PSP セット用)
- **モジュール分割**: `native/dos_loader.c/h` (MZ/COM + PSP), `native/dos_int21.c/h`,
  `native/dos_int33.c/h`, `tools/dos_loader/boot.asm` (ブートストラップ)
- **検証順 T1〜T5**: 自作 hello.com → args.com → hello.exe → same.exe `-k` → zar.exe マウス

---

## [Phase 3 計画精緻化 — 中身調査と Super Depth 確定] — 2026-05-27

### 追加
- **`.fdi` を `web/index.html` の `accept` リストに追加** — Super Depth (Bio 100%) の
  `.zip` 内に入っていた 1.21MB の標準 PC-98 2HD FDI ディスクイメージを、既存 Phase 2
  FDD 経路で読めるようにした。NP2kai は `np2_isfdimage()` で `.fdi` を検出済、
  `fdd_set(FTYPE_NONE)` の自動判定でそのまま通る。Wasm 変更なし、リロードのみで反映
- **テストスイート 5 本のアーカイブ中身調査** — `lhasa` + `unar` + `unzip` で全本展開、
  以下を確定:
  - 全本 **MZ/COM 形式**、**DOS Extender 不使用** (DOS/4G, PMODE, GO32, DPMI 全て陰性)
  - **Super Depth (.zip → .fdi)** は Phase 3 ローダ不要、既存 Phase 2 経路で動作確認済
  - **さめがめ** (sam98210.lzh): `mouse.sys` 互換ドライバ経由 (INT 33h)、`-k` で
    keyboard fallback、PSP cmdline 必須
  - **ザルバール** (zarfw.lzh): マウスドライバ不要 (PC-98 native I/O `0x7FD9` 直叩き)、
    Turbo C++ + NASM + ANNEX runtime 製、INT 18×31 / INT DC×3 と PC-98 BIOS 使用多
  - **うさちゃん列車** (rabbit31.lzh): **KEY/VSYNC 割り込み占有 + 裏 VRAM** (doc 明記)、
    BEEP 音源のみ、`rabbit.com` 単体実行
  - **Ray IV** (ray_iv2a.lzh): `rin.com` は **常駐音源ドライバ (TSR)** → INT 21h AH=31h
    Keep Process 要、ただし `rin.com` 無しでも BEEP フォールバック起動可と doc に明記
- **`games/` ディレクトリ** に 6 つのアーカイブを集約 — 元はリポジトリ root に散乱
  していた `*.lzh` / `*.zip` / `*.rar` を `games/` 配下に `git mv`
- **`.gitignore`** に `/games/*.fdi` 等の derived エントリ追加 — 元アーカイブ
  (`.zip` / `.lzh`) はコミット済なので、展開後のディスクイメージはローカル成果物扱い

### 変更 (TODO.md Phase 3 計画)
- **テストスイート表に「経路」列追加** — Super Depth は **Phase 2 FDD 経路**、
  残り 4 本 (さめがめ / ザルバール / うさちゃん列車 / Ray) が Phase 3 ローダ対象、
  と明文化。Phase 3 ローダの実装スコープが実質 4 本に縮小
- **INT 21h 最小セットに `31h Keep Process` 追記** — Ray の `rin.com` TSR install 用、
  ただし +α 扱い (BEEP フォールバック起動を Phase 3 合格条件に)
- **`含むもの` に LZH/ZIP 両対応を明記** — `libarchive.wasm` 1 ライブラリで両対応
  (元計画は LZH のみ、ZIP は Super Depth から判明、RAR は Super Depth 2 除外で不要化)
- **`主な技術選択` に PSP `80h` cmdline UI 入力を追加** — `same [-options] [datfile]` /
  `zar [FILE]` で必須なので、ローダ UI 側に起動引数欄を用意する方針
- **Day 0 に「IRQ 配送 (VSYNC) パス事前確認」追記** — rabbit が動かないと「ローダの
  バグか IRQ パスのバグか」切り分けが面倒なため、bridge 経由で NP2kai 既存 IRQ 経路に
  ベクタ書き込みが届くかを Phase 3 着手前に確認
- **リスク表を調査済マークで更新** — DOS Extender / MZ 以外形式 / マウス方式の各リスクが、
  事前調査で全てクリアまたは方針確定したので「**調査済**」と注記
- **Phase 3 完了の定義を「ローダ 4 本中 3 本 + Super Depth 動作確認」に修正** — Super
  Depth は B1 で先行確認済なので合格条件としてはオマケ、ローダ 4 本のうち 3 本動けば
  Phase 完了とする (元定義は「5 本中 4 本」)

### 除外 (Phase 3 ターゲット)
- **Super Depth 2 Finalty (.rar)** — Bio 100% 製の続編。オリジナル Super Depth (.zip
  → .fdi) で代替できるため Phase 3 のテストスイートから除外。RAR 展開ライブラリも
  Phase 3 スコープから外せる副次効果あり。`.rar` 自体は `games/` に保持

---

## [HDD スロット配線] — 2026-05-27

### 追加
- **`np2kai_insert_hdd(handle, path, drive)`** (`native/bridge.c/h`) — SASI/IDE HDD を
  ランタイムでマウント。`np2cfg.sasihdd[]` / `np2cfg.idetype[]` に書き込んだ上で
  `sxsi_setdevtype` + `sxsi_devopen` を直接呼ぶ二段構え (config に残せば次回 reset
  時の `diskdrv_hddbind` で自動再 bind、その場で開けば現セッションでも有効)。
  `np2kai_eject_hdd` も対で追加
- **C: / D: ドライブ UI** (`web/index.html`, `web/player/bridge.js`) — `.drive` 要素に
  `data-kind="hdd"` を導入し、`setDriveName(kind, drive, name)` でスロットを識別。
  `loadDiskFromBlob` が kind 引数で FDD/HDD を分岐。HDD は挿入後に常に reset
  (BIOS が POST 時に HDD を読むため後付け不可)
- **対応フォーマット** — sxsihdd.c の自動判定 (HDI/THD/NHD/HDD raw) に丸投げ。
  `file-input` の accept にも追加

### 既知の問題 (持ち越し)
- **DOS 系 HDD イメージは未起動の見込み** — MS-DOS (PC-98) / FreeDOS をインストール
  した HDD は、FDD の FreeDOS と同じく `E869:075B` 付近の BIOS ROM `neccheck` 領域に
  飛び込んで暴走する可能性が高い (NP21 系の BIOS 拡張ハンドラ不足)。実イメージでの
  検証と `qbDebug.sample()` での PC サンプリングが再開時の第一歩。回避策は実機
  `bios.rom` 持ち込み or `nosyscode` 拡張。TODO の将来課題参照

---

## [音質・テンポチューニング] — 2026-05-27

### 変更
- **エミュレータ駆動を wall-clock 56Hz catch-up に** (`web/player/bridge.js`) —
  従来は rAF 1 回 = `pccore_exec` 1 回だったため、120Hz ディスプレイで倍速、
  低速機で rAF 遅延 → tempo スロー、という二重の症状があった。新方式は経過時間
  分の emu step を最大 3 step/rAF までキャッチアップし、描画は rAF rate のまま。
  PC-98 24kHz mode の vsync = 56.42Hz に合わせて TARGET_HZ=56 採用
- **RGB565→RGBA32 を LUT 化** (`web/player/bridge.js`) — 65536 エントリの
  Uint32 LUT で per-pixel ビット演算を 1 回テーブル引きに置換。256K iter/frame
  の主スレッド負荷を 5-15ms → 1-2ms に短縮、`pumpAudio` の間隔安定化に寄与
- **ソフトクリップ導入** (`native/qb_soundmng.c`) — `qb_soft_clip()` 関数で
  |x| ≤ 24576 は線形 pass-through、超えた分は ±32767 へ漸近。ハードクリップの
  角がストン特有の高調波歪みを抑制
- **マスター音量 100→65 + FM エンジン opngen 切替** (`native/bridge.c`) —
  低音域で残っていた「ビリビリ」歪み対策。fmgen (デフォルト、cisc.cs C++ ライブラリ)
  は実機 OPNA を精密再現する分、低音 FM チャネルの位相干渉やオーバーサンプリング
  量子化で歪みが乗りやすい。`np2cfg.usefmgen=0` で opngen (NP2 オリジナル、
  理想化合成) に切替し、角の取れた音色を採用。実機至上主義者には別途 runtime
  トグルを将来提供する想定

---

## [Phase 3 着手 → 配線止まり] — 2026-05-26

### 追加
- **MIDI (VERMOUTH + freepats) 配線一式** — MPU98II → cmmidi → VERMOUTH →
  `sound_streamregist` の経路を構築。`np2kai_enable_midi(1)` で有効化可能だが、
  JS 側 UI は出していないため既定では OFF (従来挙動と同一)
- **`tools/setup_freepats.sh`** — `/usr/share/midi/freepats` (Debian/Ubuntu の
  `freepats` パッケージ) から `web/assets/freepats/` に展開、`index.json` を生成
- **`native/qb_vermouth.c`** — `midimod_create` + `midimod_loadall` のラッパ。
  `MIDIMOD vermouth_module` を sdl/cmmidi.c に提供
- **`commng` シングルトン化** (`native/qb_commng.c`) — `mpu98ii_reset` が
  pccore_init / pccore_reset 等で複数回呼ばれるたびに cmmidi_create +
  sound_streamregist が走る。NP2kai には sound_streamregist の解除 API が無く、
  旧 hdl への dangling pointer が cb 配列に残り `midiout_get` で free 済み
  メモリにアクセス → 他音源 (FM 等) にメモリ破壊で「ビリビリ」歪み。MPU98II 用
  COMMNG をシングルトンにして cmmidi_create を 1 回だけに留めることで解消
- **POSIX `chdir(s_data_dir)`** (`native/bridge.c`) — `file_setcd` は NP2kai
  内部の curpath だけ更新するが、`fopen` 等の libc 関数は OS の cwd を見るので
  整合せず、VERMOUTH の `inst_create` が `freepats/Tone_000/...` を `/` 直下に
  探して全失敗していた問題を修正

### 既知の問題 (Phase 3 持ち越し)
- **音質「ビリビリ」歪み** — VERMOUTH の出力は単体テストで妥当 (`peak ~5000`、
  ピアノ的エンベロープ)、楽器ロードも freepats 128/128 成功。だが FM 音源との
  合算で歪みが出る。Pixel 10 でも同症状のため ChromeOS の Audio (CRAS) は無罪。
  原因候補は (a) freepats のサンプル品質、(b) 加算時のクリップ歪み、
  (c) `midiout_get` 内部の preparepcm の副作用 (no-op で症状消失)。
  再開時の選択肢: VERMOUTH 出力減衰調整 / eawpats 差し替え / JS SoundFont 切替
- **音源選択メニュー非表示型のタイトルで MIDI 検出されず** — `mpuopt=0` (IRQ 3) も `mpuopt=2` (IRQ 6 =
  PC-98 「INT2」表記) も MPU port write 0 件で、ゲームから MIDI 無しと判定。
  マニュアルに「FM のみなら音源選択メニュー無し」とある通り、メニュー非表示
  自体がそのサイン。検出経路は MPU port のステータスだけでなく、BIOS の
  音源 ID 領域や別の I/O port にあると推測。再開時は全 port read のログから
  特定する想定

### 調査メモ (再開時の参考)
- `sdl/cmmidi.c` 内 `vermouth_getpcm` の `pcm[i] += ptr[i] >> 1` (出力半減)
  では「ビリビリ」改善せず → 単純なクリップ抑制では不十分
- `vermouth_getpcm` 全体を no-op (`return;`) にすると FM のノイズが大幅減
  → `midiout_get` 経由で何か副作用がある (具体的には未特定)
- `file_attr` (sdl/dosio.c POSIX 経路) は stat 失敗時も `attr=0` を返す
  バグがあり、`midimod_getfile` が誤って「ファイルあり」と判定 → `_file_open`
  で本当に開けず楽器ロード全滅、という症状の調査で気付いた
- `cmmidi_create` を 1 回に絞ったあとも、それでも残るのが現在の歪み。次の
  原因切り分けは「`midiout_get` が voice all free 時にも何か内部状態を持つ」
  仮説の検証から

---

## [Phase 2 進行中] — 2026-05-25

### 達成
- **サウンド品質向上 (AudioWorklet 移行)** — ScriptProcessorNode から AudioWorklet + postMessage 方式へ移行。別スレッド再生によりメインスレッドジャンクの影響を受けず、微ノイズ・途切れを大幅削減 (実機聴感で確認)
- **FM 音源が鳴る** — 実 .d88 タイトルで BGM/効果音を確認、テンポはほぼ正しい
- **2 枚組ディスクが動作** — .d88 ×2 構成でディスプレイ選択 → 名前入力 → オープニング進行確認、CG も綺麗に表示
- **A:/B: 2 ドライブ対応 UI** — スロットごとに D&D / クリックでロード、B: は挿入時リセットなし (ゲーム中のディスク差し替え対応)
- **実 PC-98 のゲームディスクがプレイ可能に**🎉 — 自己起動 .d88 がディスプレイ選択 → タイトル → 本体まで完走、実機相当の速度でキャラクター動作確認
- **マウス入力対応** — Pointer Lock API + 相対移動、ブラウザのクリック判定をそのまま PC-98 マウス I/F に流す
- **ディスクの D&D / ファイル選択 UI** — 任意の .d88 をブラウザにドロップ or クリックでロード
- **PC-98 自己起動ディスクが正しく動作** — `tools/boot_hello/np2kai_boot.d88` をブートし、テキスト VRAM に "HELLO NP2KAI" を 8x16 ネイティブグリフで表示
- **i386 + FPU まで CPU エミュレーション拡張** — i286c → i386c (NP21) へ移行
- **標準キーボード入力**を実装 (英数, 記号, 矢印, F1-F10, テンキー)
- **ピクセルパーフェクト表示**を実現 (非整数 dpr 環境でも 1 ソース px = N 物理 px)

### サウンド対応 (`native/qb_soundmng.c`, `native/qb_soundmng.h`, `native/bridge.c/h`, `web/player/bridge.js`, `web/player/audio-worklet.js`)
- `qb_soundmng.c` のスタブを実装に置き換え、内部リングバッファ (16384 ステレオフレーム) で PCM を蓄積
- `soundmng_create` で NP2kai の sound.c に samples/block を返す、`soundmng_sync` で sound_pcmlock の SINT32 を saturation → SINT16 に変換してリングへ
- ブリッジ: `np2kai_set_audio_rate(rate)`, `np2kai_audio_drain(dst, max_frames)`, `np2kai_audio_get_rate()`
- Web 側は AudioContext を `sampleRate: 48000` でリクエスト、得られた rate を np2kai に伝えて整合
- **AudioWorklet (`audio-worklet.js`) で別スレッド再生**: Worklet 内部に Float32 ステレオリング (~680ms) を持ち、メインスレッドから 1 rAF ごとに Wasm リングを drain → `postMessage(Int16Array, [transferable])` で送る。SharedArrayBuffer 不使用なので COOP/COEP 不要
- 旧 ScriptProcessorNode 構成からの移行で micro-underrun に起因する微ノイズ・途切れが大幅改善 (実機聴感で確認)
- キャプチャ / ファースト操作で AudioContext を resume (オートプレイ規制対応)

### マウス入力 (`native/qb_mousemng.c`, `native/qb_mousemng.h`, `native/bridge.c/h`, `web/player/bridge.js`)
- `qb_mousemng.c` のスタブを実装に置き換え、`mouseif_sync` から呼ばれる `mousemng_getstat()` に応答
- ボタン状態は uPD8255 ビット (`LEFT=0x80`, `RIGHT=0x20`、0=押下)
- ブリッジ: `np2kai_mouse_move(dx, dy)` / `np2kai_mouse_button(button, down)`
- Web 側は canvas クリックで Pointer Lock 取得、`movementX/Y` を CSS px → source px に再スケールして転送
- ESC 解除時はボタン状態を強制リセット (スタックボタン防止)
- これにより実 .d88 がマウス認識を経てディスプレイ選択画面→タイトル→本体まで完走

### ディスク差し替え UI (`web/index.html`, `web/player/bridge.js`, `native/bridge.c/h`)
- `np2kai_reset()` ブリッジ追加 — `pccore_reset()` で新ディスクからブートし直し
- A:/B: 各スロットを独立した drop zone / ファイル選択ボタンに分離
- ドライブごとのドラッグオーバー時に枠ハイライト (`.dragover` クラス)
- A: 挿入時のみリセット (新規ブート想定)、B: は挿入のみ (ゲーム中差し替え想定)
- ロードファイルは衝突回避で `/tmp/disk_<seq>_<name>` に書き、`np2kai_insert_fdd` → (A: なら `np2kai_reset`) の順
- スロット外へのドロップはブラウザ既定 (ファイル open) を抑止

### 表示パイプライン改善 (`web/index.html`, `web/player/bridge.js`)
- PAR (5:6) 補正を撤去 → 4:2.5 表示で完全な整数倍スケーリングへ
- `box-sizing: border-box + 1px border` による subpixel 縮約バグ修正 (border → outline)
- 非整数 dpr (Chromebook の 1.25 等) を物理画素グリッドに合わせ込む `fitCanvas()` 実装
  - bitmap = source × N, css = bitmap / dpr, physical = css × dpr = bitmap
  - 1 ソース px = N 物理 px の完全整数倍に着地

### キーボード入力 (`native/bridge.c/h`, `web/player/bridge.js`)
- `np2kai_key_down(handle, pc98_keycode)` / `np2kai_key_up(...)` の C ブリッジ追加
- `KeyboardEvent.code` → PC-98 NKEY_* 位置ベースマップ (~100 キー)
- オートリピート抑止、フォーカス喪失時の全キー解放
- PC-98 固有キー (XFER, NFER, KANA, GRPH, HELP, COPY, STOP, VF1-5) は未対応、TODO に記録

### CPU エミュレータ切替 i286c → i386c (NP21) (`native/CMakeLists.txt`, `native/compiler_base.h`, `native/qb_sysmng.c`)
- 動機: 386+ 命令を使う近代 PC-98 ソフト (FreeDOS, 多くのゲーム) で `i286c` が INT 6 (invalid opcode) を発火する問題を解消
- `i386c/*.c` + `i386c/ia32/*.c` + `ia32/instructions/*.c` + FPU + SIMD スタブをビルドに追加
- インクルードパスを `i386c/` 系へ拡張
- 必要 defines: `CPUCORE_IA32`, `IA32_REBOOT_ON_PANIC`, `IA32_PAGING_EACHSIZE`, `SUPPORT_PC9821`, `SUPPORT_PEGC`, `SUPPORT_LARGE_MEMORY`, `SUPPORT_PC9801_119`, `SUPPORT_IDEIO`, `SUPPORT_IDEIO_48BIT`, `SUPPORT_GAMEPORT`, `SUPPORT_CRT31KHZ`, `USE_TSC`
- `compiler_base.h` に `MEMORY_MAXSIZE` 定義を追加
- `qb_sysmng.c` に `sysmng_updatecaption` スタブを追加 (fdd/sxsi.c から参照)
- SIMD (MMX/SSE/3DNow) は `USE_*` を立てずにコンパイルのみ → 実行時は UD_EXCEPTION

### FPU エミュレータ有効化 (`native/CMakeLists.txt`)
- 動機: 386 切替後、FreeDOS が `FADD ST(0), ST(1)` (`D8 C1`) に遭遇して NM_EXCEPTION (#NM) を吐き、ハンドラ未登録の FreeDOS が IRET で同じ命令へ戻る永久ループに
- `fpemul_dosbox2.c` (DOSBox2 系 FPU エミュレータ) を追加
- defines: `USE_FPU`, `SUPPORT_FPU_DOSBOX2`

### 自己起動デモディスク (`tools/boot_hello/boot.asm`)
- **DS レジスタ初期化を追加** ← 「文字化けに見えた症状」の真因。ブート直後の DS は不定 (通常 0) で、IVT を msg バッファとして読んでいた
- INT 18h, AH=0Ah (テキストモード 80x25 ANK 8x16) と AH=0Ch (表示有効化) 呼び出しを追加
- これで PC-98 BIOS POST 直後の状態でも text VRAM に正しく書き込めるようになった

### デバッグ API (`native/bridge.c/h`, `web/player/bridge.js`)
- `np2kai_debug_get_pc/get_cs/get_linear_pc/peek8/get_gdc_mode1` の C 側関数群
- JS から `window.qbDebug.cs() / linear() / pc() / sample(n, ms) / dump(addr, n) / dumpHere() / gdcMode1()` で呼び出し可能
- ハング地点の特定（FPU 永久ループ、DS バグ）に決定的な役割を果たしたので、ランタイム残置

### 既知の問題
- **FreeDOS(98) は完走しない**: NP21 系の BIOS 拡張ハンドラが我々の `nosyscode` ベース最小 BIOS に揃っておらず、`E869:075B` (BIOS ROM の NEC 著作権文字列領域) に飛び込んで暴走。実機 `bios.rom` 供給か、`nosyscode` 拡張で解決可能だが当面は据え置き。Phase 2 のゴールは自己起動ゲームディスク優先

---

## [Phase 1 Wasm] — 2026-05-24

### 達成
- **FreeDOS(98) がブラウザ上で起動** — NP2kai Wasm版の動作を確認

### 主な変更
- プロジェクトをAndroid/Flutter/NDK構成からWebAssembly/Emscripten構成へ全面移行
- `core/np2kai/` にサブモジュールを移動（旧: `native/np2kai/`）
- `native/CMakeLists.txt` をEmscripten専用に書き直し
  - `add_executable`（Wasm出力）、MODULARIZE=1、EXPORTED_FUNCTIONS設定
- `native/bridge.c` — JS↔C ブリッジAPI実装
  - `np2kai_create/destroy/run_frame/get_framebuffer/insert_fdd`
  - `fdd_set()` 直接呼び出しで `fdc.equip` ガードと20フレーム遅延をバイパス
- `web/index.html` + `web/player/bridge.js` — ブラウザフロントエンド
  - Emscripten FS経由でディスクイメージをロード
  - RGB16 (5-6-5) → RGBA32変換してCanvasに描画
- `emscripten/build.sh` — ローカルビルドスクリプト
- `tools/img2d88.py` — PC-98 2HD raw .img → .d88 変換ツール
- `web/assets/boot.d88` — FreeDOS(98) 2HDディスクイメージ

### 環境
- Emscripten 3.1.69（`apt install emscripten`、aarch64 Crostini上でネイティブ動作）

---

## [Phase 1 Android] — （破棄）

Android/NDK/Flutter構成で進めていたが、WebAssemblyへ方針転換。
Flutter関連ファイル（android/, lib/, pubspec.yaml等）を削除。
