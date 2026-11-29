#pragma once
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef void *np2kai_handle;

/* ===== ホスト (フロントエンド) との約束 =====================================================
 * ブラウザ (web/player/emu-worker.js + bridge.js)・ネイティブ (iPad 版・PortMaster 実験) の共通規約。
 *
 * スレッド: コアはスレッド安全ではない。下の関数はすべて 1 本のスレッド (エミュスレッド) から呼ぶ。
 *   np2kai_audio_fill もこのスレッドで呼ぶ (sound_pcmlock がその場でチップを合成するため、別スレッド
 *   から呼ぶとエミュと競合する)。OS の音声コールバック (iOS のリアルタイムスレッド等) からは呼ばず、
 *   エミュスレッドが fill した PCM をロック無しのリングへ書き、コールバックはそれを読むだけにする。
 *   音声は np2kai_audio_get_bufsize のブロック長ちょうどで汲む (端数で汲むと 1 ブロック丸ごと消費する)。
 *
 * 呼ぶ順番 (initload が np2cfg を戻すので、create より前に「要求値」として渡すものがある):
 *   1. np2kai_set_data_dir / np2kai_set_audio_rate / np2kai_set_audio_delay   … create より前
 *   2. データ置き場に FONT.BMP (・リズム音源の 2608_*.WAV) を置く                 … create より前
 *   3. np2kai_create → np2kai_set_run_root (A: のルート。既定 "/run")
 *   以後、起動 (Run) のたびに:
 *   4. ゲームのファイルを A: のルートへ置く → np2kai_dos_stage_bat / _exe / _com
 *   5. 音源ボード (np2kai_set_wss / np2kai_set_chibioto)・np2kai_set_extmem・np2kai_set_y2k_clamp
 *   6. MIDI を使うなら soundfont.sf2 をデータ置き場に置いて np2kai_enable_midi_now
 *   7. loader.d88 を np2kai_insert_fdd (drive 0) → np2kai_set_pmd_irq → np2kai_reset
 *   8. np2kai_set_clock_multiple (reset の後。np2cfg.multiple も書くので以後は保たれる)
 *   9. 毎フレーム np2kai_run_frame + その分の np2kai_audio_fill
 * ============================================================================================ */

__attribute__((visibility("default")))
np2kai_handle np2kai_create(void);

__attribute__((visibility("default")))
void np2kai_destroy(np2kai_handle h);

__attribute__((visibility("default")))
int np2kai_set_data_dir(const char *path);

__attribute__((visibility("default")))
int np2kai_set_bios_dir(np2kai_handle h, const char *path);

/* HLE-DOS の A: のルートにあたるホストのディレクトリ (末尾スラッシュ無しに正規化)。既定は "/run"
 * (ブラウザの Emscripten FS)。ネイティブではゲームフォルダを指す。ファイル名は DOS の生 SJIS の各バイトを
 * latin1 とみなした UTF-8 でホストに置く (dos_int21.c の fs_path_utf8)。このフォルダはコアだけが読み書きし、
 * ホストの他の API (Foundation 等の Unicode 正規化) には名前を渡さないこと。 */
__attribute__((visibility("default")))
void np2kai_set_run_root(const char *path);

__attribute__((visibility("default")))
void np2kai_run_frame(np2kai_handle h);

__attribute__((visibility("default")))
int np2kai_insert_fdd(np2kai_handle h, const char *path, int drive, int readonly);

/* SASI/IDE HDD をマウント。drive は 0-3。フォーマット (HDI/THD/NHD/HDD raw 等) は
 * 自動判定される。インストール型ゲームを動かす想定。挿入後は np2kai_reset を呼んで
 * HDD からブートし直すのが通常フロー。 */
__attribute__((visibility("default")))
int np2kai_insert_hdd(np2kai_handle h, const char *path, int drive);

__attribute__((visibility("default")))
void np2kai_eject_hdd(np2kai_handle h, int drive);

/* PC をリセット (新ディスクからのブートし直し用) */
__attribute__((visibility("default")))
void np2kai_reset(np2kai_handle h);

__attribute__((visibility("default")))
const uint8_t *np2kai_get_framebuffer(
	np2kai_handle h,
	int *out_width,
	int *out_height,
	int *out_bytes_per_pixel);

/* Debug: 現在の CPU PC を CS:EIP として返す (0xCS<<32 | EIP の 64bit) */
__attribute__((visibility("default")))
uint64_t np2kai_debug_get_pc(np2kai_handle h);

/* Debug: リアルモード換算の線形アドレス (CS<<4 + EIP & 0xffff) を 32bit で */
__attribute__((visibility("default")))
uint32_t np2kai_debug_get_linear_pc(np2kai_handle h);

/* Debug: CS のみ (16bit) */
__attribute__((visibility("default")))
uint32_t np2kai_debug_get_cs(np2kai_handle h);

/* Debug: 物理線形アドレスから 1byte 読む (CPU の cpu_vmemoryread を使用) */
__attribute__((visibility("default")))
uint32_t np2kai_debug_peek8(np2kai_handle h, uint32_t linear_addr);

/* Debug: gdc.mode1 (テキスト GDC モードレジスタ) を読む */
__attribute__((visibility("default")))
uint32_t np2kai_debug_get_gdc_mode1(np2kai_handle h);

/* Debug: gdcs.textdisp / gdcs.grphdisp を読む。bit 0x80 (GDCSCRN_ENABLE) で
 * テキスト面 / グラフィック面の表示 master enable を確認できる。
 * テキスト面が STOP コマンドで OFF になっているかの判定に使う。 */
__attribute__((visibility("default")))
uint32_t np2kai_debug_get_textdisp(np2kai_handle h);

__attribute__((visibility("default")))
uint32_t np2kai_debug_get_grphdisp(np2kai_handle h);

/* Keyboard: pc98_keycode は NP2kai の NKEY_* (0x00-0x7f) と同じ。
 * 値の意味は core/np2kai/keystat.h の enum を参照。 */
__attribute__((visibility("default")))
void np2kai_key_down(np2kai_handle h, uint8_t pc98_keycode);

__attribute__((visibility("default")))
void np2kai_key_up(np2kai_handle h, uint8_t pc98_keycode);

/* ホスト IME で確定した Shift-JIS バイト列をゲストの DOS 文字入力に注入する (FEP 不要の日本語入力)。
 * 受理したバイト数を返す。bytes は SJIS 生バイト (2 バイト文字はリード+トレイルを順に)。 */
__attribute__((visibility("default")))
int np2kai_inject_text(np2kai_handle h, const uint8_t *bytes, int len);

/* HLE FEP: 未確定文字列 (composition) をカーソル位置へインライン描画/消去 (dos_fep.c)。
 * sjis = SJIS バイト列、attrs = バイト対応の PC-98 属性 (NULL なら白下線)。
 * show は「復元→退避→描画」を毎回行う。戻り値 = 描画セル数。確定は hide → inject_text。 */
__attribute__((visibility("default")))
int np2kai_fep_show(np2kai_handle h, const uint8_t *sjis, const uint8_t *attrs, int len);

__attribute__((visibility("default")))
void np2kai_fep_hide(np2kai_handle h);

/* Mouse: 相対移動量を累積。PC-98 のマウス I/F は周期的に取り出して
 * カウンタをクリアする。Pointer Lock の movementX/Y をそのまま渡す想定。 */
__attribute__((visibility("default")))
void np2kai_mouse_move(np2kai_handle h, int dx, int dy);

/* button: 0=左, 1=右. down: 1=押下, 0=解放 */
__attribute__((visibility("default")))
void np2kai_mouse_button(np2kai_handle h, int button, int down);

/* INT 33h マウスドライバ HLE (dos_mouse33.c)。mode: 0=off / 1=MS 仕様 (既定) / 2=NEC 仕様。
 * stat which: 0=mode 1=呼び出し数 2=x 3=y 4=buttons 5=hidden カウンタ */
__attribute__((visibility("default")))
void np2kai_mouse33_ctl(np2kai_handle h, int mode);
__attribute__((visibility("default")))
uint32_t np2kai_mouse33_stat(np2kai_handle h, int which);

/* Audio: np2kai_create より前に呼ぶ。AudioContext.sampleRate に合わせる想定。
 * 受け付ける値: 11025/22050/44100/48000/88200/96000/176400/192000 */
__attribute__((visibility("default")))
int np2kai_set_audio_rate(uint32_t rate);

/* 音声ブロックの長さ (ms、np2cfg.delayms)。np2kai_create より前に呼ぶ。0 = 既定 (100)。
 * ブラウザは既定のまま。ネイティブ (SDL の音声キュー) で遅延を詰めるときに使う。 */
__attribute__((visibility("default")))
int np2kai_set_audio_delay(int ms);

/* FM 音源エンジンの実行時 A/B 切替 (1=fmgen / 0=opngen)。次の Run (reset) から反映。
 * 戻り値: 設定後の値。FM 音質チューニング用 (qbDebug.fmgen から呼ぶ)。 */
__attribute__((visibility("default")))
int np2kai_set_fmgen(int on);

/* パート別音量バランスの実行時調整 (FM/SSG/Rhythm/ADPCM、各 0..128、負値=据え置き)。
 * np2cfg を更新し、生きている fmgen インスタンスにも opna_reset と同じ dB 換算で即反映する
 * (reset を待たず live A/B 可)。症状: リズムがメロより前に出すぎ等のミックス調整用。 */
__attribute__((visibility("default")))
void np2kai_set_vol(int fm, int ssg, int rhythm, int adpcm);

/* 現在のパート別音量 (which: 0=fm 1=ssg 2=rhythm 3=adpcm 4=master) を 0..128 で返す。 */
__attribute__((visibility("default")))
uint32_t np2kai_get_vol(int which);

/* 起動音 (PC-98 の「ピポ」= BEEP) のミュート。音楽セッションのブートでだけ消す用途
 * (pipo は BEEP・PMD 曲は FM で別音源)。mute!=0 で 0 に、mute=0 で復帰。戻り値 = 設定後の beep 音量。 */
__attribute__((visibility("default")))
int np2kai_set_beep_mute(int mute);

/* BEEP (PC-98 内蔵ブザー) の音量ブースト。gain_pct=100 が素の np2kai (peak 2048 = -24dBFS)。
 * vol_master が fmgen FM/TSF MIDI に効かず BEEP/ADPCM/PCM だけに効く性質を使い、ADPCM/PCM を相殺
 * しつつ BEEP だけ増幅する。純設定の上限 ~383% (BEEP_VOL=3 × vol_master=255)。既定 400 (→クランプ
 * 383)。戻り値 = 実際に適用した % (クランプ後)。qbDebug.beepgain(x) の実体。 */
__attribute__((visibility("default")))
int np2kai_set_beep_gain(int gain_pct);

/* 86 ボードの割り込みを INT5/IRQ12 に寄せる (on) / 既定へ戻す (off)。PMD .M 単体再生の音楽
 * セッションでだけ on。常駐ドライバ同梱ゲームは既定 (off)。reset の前に設定すること。 */
__attribute__((visibility("default")))
int np2kai_set_pmd_irq(int on);

/* 「ちびおと」= PC-9801-86 + ADPCM RAM (SOUNDID 0x14) のセッション限定有効化。on で 86+ADPCM、
 * off で素の 86 (0x04)。FMP .ovi / PMD .PPC 等 ADPCM(PCM) 声部のある曲で要る。既定 OFF
 * (0x14 は OPNA 実時間挙動を変えるので ADPCM が要るセッションだけ on)。次 Run (reset) から反映。
 * qbDebug.chibioto(0|1) の実体。 */
__attribute__((visibility("default")))
int np2kai_set_chibioto(int on);

/* 「Mate-X PCM」= PC-9821 内蔵 PCM (CS4231/WSS) の有効化。on で SOUND_SW を
 * SOUNDID_PC_9801_86_WSS (0x64) = 86 ボード(ADPCM 込み) + Mate-X PCM に、off で素の 86 (0x04) に。
 * 0x64 の 86 側は board86_reset(pConfig, TRUE) で 0x14 (ちびおと) と同一の ADPCM 付き経路なので
 * 上位互換。DOS/4GW 系の近代エンジン (Suika3 等) が探す I/O 0xF40 の CS4231 を生やす。既定 ON
 * (JS 側 forceWss)。next Run (reset) から反映。qbDebug.wss(0|1) の実体。 */
__attribute__((visibility("default")))
int np2kai_set_wss(int on);

/* 拡張メモリ量 (MB、既定 32)。次 Run (reset) から反映。PC-98 の物理 15〜16MB は RAM でないので、
 * DOS エクステンダに渡せる連続 XMS はホール上側の (EXTMEM - 15) MB。qbDebug.extmem(MB) の実体 (診断用)。 */
__attribute__((visibility("default")))
int np2kai_set_extmem(int mb);

/* ブート時 ITF (BIOS POST) ROM のトグル。on=1 で POST (メモリカウント+ピポ音) を復活、on=0 で
 * 既定どおりスキップ。次 Run (reset) から反映。qbDebug.itfpost(0|1) の実体。 */
__attribute__((visibility("default")))
int np2kai_set_itf_post(int on);

/* 仮想 30行BIOS: 30 行テキスト表示 (640×480) + 30BIOS-API のセッション限定オン/オフ。on で次の
 * Run (loader-start) から有効。既定 OFF (= ゼロ回帰)。qbDebug.lines30(0|1) の実体。詳細: docs/30line_spec.md。 */
__attribute__((visibility("default")))
int np2kai_set_lines30(int on);

/* CPU クロック倍率の live 設定 (快適化 A/B / async 自動クロック / ベンチ用)。倍率↑ = エミュ CPU
 * 高速化だが host 負荷も比例増 (CPU-bound 時。HLT-idle 時は HLT fast-forward でほぼ無影響)。
 * pull 型音声では host が追いつかない倍率にすると音声が枯れて途切れるので real-time を割らない
 * 範囲で使う。reset 不要でその場反映 (engine と同一の changeclock + gdc_updateclock カスケード)、
 * np2cfg.multiple も書くので次の Run でも保持。戻り値: クランプ後の適用倍率。 */
__attribute__((visibility("default")))
int np2kai_set_clock_multiple(int multiple);

/* Y2K クランプ (RTC/DOS の年 20xx→1999 写像) の実行時オン/オフ。既定 ON=1。90 年代の pre-Y2K
 * タイトル (蟹味噌 1992 の KANI.SCR 等) が RTC/DOS 日付を「年-1900」の 2 桁前提で扱い、現在年
 * 2026 → 3 桁で固定幅セーブを壊す Y2K バグを防ぐシム。本当の日付を見せたいカレンダー/時計系
 * ツールでは off にできる。3 系統 (RTC 種=qb_timemng・RTC 直読み=calendar.c date2bcd・DOS AH=2Ah=
 * dos_int21) が一括で参照。反映は次に日付を読む時から (ゲームは起動時に一度読むので次の Run 推奨)。
 * 戻り値: 設定後の値。qbDebug.y2k(0|1) の実体。 */
__attribute__((visibility("default")))
int np2kai_set_y2k_clamp(int on);

/* Y2K クランプの現在値 (1=ON / 0=OFF) を返す。qbDebug.y2k() 引数なしの読み取り用。 */
__attribute__((visibility("default")))
int np2kai_get_y2k_clamp(void);

/* HLE-DOS が名乗るバージョン (INT 21h AH=30h / AX=3306h) の実行時変更。
 * packed = (major << 8) | minor で、既定は 0x0500 = DOS 5.00 — 90 年代ソフトの大半が >= 3.30 を
 * 期待し、5.00 が最も無難な中庸なので既定は動かさない。一方 MS-DOS 6.2 の標準コマンドのように
 * 自前で版数を検査するものは 5.00 だと「DOSのバージョンが違います」で弾く (issue #3) ため、
 * 持ち込んだ DOS のツール群に合わせて名乗り直せるようにする。設定ダイアログには出さない
 * (需要が上級者向けに限られるため) 上級者オプション = qbDebug.dosver('6.20') の実体。
 * major が 0 の指定は既定 (5.00) に戻す。戻り値: 設定後の packed 値。 */
__attribute__((visibility("default")))
int np2kai_set_dos_version(int packed);

/* 名乗っているバージョンの packed 値を返す。qbDebug.dosver() 引数なしの読み取り用。 */
__attribute__((visibility("default")))
int np2kai_get_dos_version(void);

/* 音声 pull 型 (C1)。JS の ScriptProcessorNode.onaudioprocess から呼ばれ、
 * dst に frames ぶんのステレオ int16 (L,R 交互) を書き出す。 */
__attribute__((visibility("default")))
void np2kai_audio_fill(np2kai_handle h, int16_t *dst, uint32_t frames);

/* ScriptProcessorNode に使うバッファ長 (ステレオフレーム数) を返す */
__attribute__((visibility("default")))
uint32_t np2kai_audio_get_bufsize(np2kai_handle h);

/* 現在のサンプリングレートを返す (sound_create に渡された値) */
__attribute__((visibility("default")))
uint32_t np2kai_audio_get_rate(np2kai_handle h);

/* ---- Phase 3 ミニマル DOS ローダ ---- */
/* COM image をステージング (次回 loader-start フック発火時に展開される)。
 * 戻り値: 0 = OK、< 0 = エラー (-1: NULL/empty、-2: 64KB 超え)。
 * cmdline / name は NULL 可。cmdline max 126 byte (PSP 0x80 の最大長)。
 * name は image の表示名 (例 "HELLO.COM")。argv[0] = "A:\<basename>" の生成に使う。 */
__attribute__((visibility("default")))
int np2kai_dos_stage_com(const uint8_t *image, int size, const char *cmdline,
                         const char *name);

/* MZ / ZM EXE image をステージング。body (header strip 後) は最大 640KB
 * (PC-98 基本メモリ上限)。reloc 適用と CS/IP/SS/SP 計算はローダ側で行う。
 * 戻り値: 0 = OK、< 0 = エラー (-1: NULL/too small、-3: bad magic、-5: truncated、
 * -7: > 640KB、-8/-9: reloc 不整合、その他: ヘッダ矛盾)。
 * cmdline / name は NULL 可 (name の用途は stage_com と同じ)。 */
__attribute__((visibility("default")))
int np2kai_dos_stage_exe(const uint8_t *image, int size, const char *cmdline,
                         const char *name);

/* DOS image の exit 状態を取得。
 * 戻り値: 0 = まだ動作中、1 = 終了済み。code_out が non-NULL なら exit code を書く。 */
__attribute__((visibility("default")))
int np2kai_dos_get_exit(int *code_out);

/* 起動 .bat の文列を消化し尽くしたか (1 = 完走)。シェルは常駐 TSR のため 4Ch を出さず
 * アイドルし続けるので get_exit は立たない。UI の表示切替 (running → finished) 用。 */
__attribute__((visibility("default")))
int np2kai_dos_batch_done(void);

/* 音楽セッション (PMD .M を再起動なしで次々演奏)。stage_music で PMD86 常駐セッションを stage し、
 * loader.d88 で 1 度起動 → 以後 music_play(song) で曲だけ差し替える (別 DOS セッション=reset 不要)。
 * song は /run 相対の DOS パス。戻り値 0=OK / <0=エラー。 */
__attribute__((visibility("default")))
int np2kai_dos_stage_music(void);
__attribute__((visibility("default")))
int np2kai_dos_music_play(const char *song);

/* ステートセーブの NP2kai 区画 (statsave) を path へ書く / path から読む。フレーム境界で呼ぶこと。
 * 戻り値: 0=成功 / 0x80=WARNING / 0x01=DISKCHG / 0x02=VERCHG / -1=FAILURE (statsave のまま)。 */
__attribute__((visibility("default")))
int np2kai_state_np2_save(const char *path);
__attribute__((visibility("default")))
int np2kai_state_np2_load(const char *path);
/* ステートセーブの QuuBee 区画 (HLE-DOS・XMS・INT 33h)。busy = セーブを断る理由 (0=可 / 1=FEP 変換中)。
 * save/load の戻り値: 0=成功 / 負=失敗 (load 失敗時は呼び出し側がロード前の状態へ戻す)。 */
__attribute__((visibility("default")))
int np2kai_state_qb_busy(void);
__attribute__((visibility("default")))
int np2kai_state_qb_save(const char *path);
__attribute__((visibility("default")))
int np2kai_state_qb_load(const char *path);

#ifdef __cplusplus
}
#endif
