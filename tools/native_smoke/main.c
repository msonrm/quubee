/* SPDX-License-Identifier: MIT */
/*
 * tools/native_smoke/main.c — コアをネイティブの静的ライブラリとして焼いたときの通し検査 (2026-11-29)。
 * iPad 版の Engine が使うのと同じ bridge.h の API・同じ呼び順 (bridge.h 冒頭の約束) で、
 * 本物のファイルシステム上の A: に .COM を走らせる。SDL も画面も使わない。
 *
 *   tools/native_smoke/run.sh で焼いて走らせる (結果の行と終了コード 0/1)。
 *
 * 検めること:
 *   1. 静的ライブラリだけでリンクが閉じる (未定義シンボルが無い)
 *   2. 起動〜.COM の終了まで走り切る (np2kai_dos_get_exit)
 *   3. ゲストが SJIS の名前で作ったファイルが、run_root の下に latin1→UTF-8 の名前で実在する
 *   4. ゲストの AH=09h の出力がテキスト VRAM に出る (CSI の生バイト数字の修正込み)
 *   5. 音声をブロック長ちょうどで汲める
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include "bridge.h"

static int fails = 0;
static void chk(int ok, const char *msg) { printf("  %s: %s\n", ok ? "PASS" : "FAIL", msg); if (!ok) fails++; }

static uint8_t *read_all(const char *path, long *len) {
    FILE *f = fopen(path, "rb"); if (!f) return NULL;
    fseek(f, 0, SEEK_END); *len = ftell(f); fseek(f, 0, SEEK_SET);
    uint8_t *b = malloc(*len); if (fread(b, 1, *len, f) != (size_t)*len) { fclose(f); free(b); return NULL; }
    fclose(f); return b;
}

int main(int argc, char **argv) {
    if (argc != 4) { fprintf(stderr, "usage: %s <data dir (FONT.BMP)> <run root> <loader.d88>\n", argv[0]); return 2; }
    const char *data = argv[1], *run = argv[2], *loader = argv[3];

    /* AH=3Ch で SJIS の名前「ア.TXT」(83h 41h) を作り "HELLO" を書く → AH=09h で
     * "ESC[2J" + "ESC [ 03h 02h m" + "OK$" → 4C00h で終わる */
    static const uint8_t com[] = {
        0xB4,0x3C, 0x31,0xC9, 0xBA,0x2B,0x01, 0xCD,0x21,      /* 0100 mov ah,3C / xor cx,cx / mov dx,name / int 21 */
        0x89,0xC3, 0xB4,0x40, 0xB9,0x05,0x00, 0xBA,0x32,0x01, /* 0109 mov bx,ax / mov ah,40 / mov cx,5 / mov dx,data */
        0xCD,0x21, 0xB4,0x3E, 0xCD,0x21,                      /* 0113 int 21 / mov ah,3E / int 21 */
        0xB4,0x09, 0xBA,0x37,0x01, 0xCD,0x21,                 /* 0119 mov ah,09 / mov dx,msg / int 21 */
        0xB8,0x00,0x4C, 0xCD,0x21,                            /* 0120 mov ax,4C00 / int 21 */
        0x90,0x90,0x90,0x90,0x90,0x90,                        /* 0125 (詰め物) */
        0x83,0x41,'.','T','X','T',0x00,                       /* 012B name */
        'H','E','L','L','O',                                  /* 0132 data */
        0x1B,'[','2','J', 0x1B,'[',0x03,0x02,'m', 'O','K','$' /* 0137 msg */
    };

    /* 1〜3: create より前に要求値、データ置き場の FONT.BMP は呼び手が置いてある */
    np2kai_set_data_dir(data);
    np2kai_set_audio_rate(48000);
    np2kai_handle h = np2kai_create();
    chk(h != NULL, "np2kai_create");
    if (!h) return 1;
    np2kai_set_run_root(run);
    /* 4: ステージ → 7: ローダのディスク → reset → 8: 倍率 */
    chk(np2kai_dos_stage_com(com, (int)sizeof(com), "", "SMOKE.COM") == 0, "np2kai_dos_stage_com");
    chk(np2kai_insert_fdd(h, loader, 0, 0) == 0, "np2kai_insert_fdd (loader.d88)");
    np2kai_reset(h);
    np2kai_set_clock_multiple(20);

    uint32_t bs = np2kai_audio_get_bufsize(h);
    int16_t *abuf = malloc(bs * 2 * sizeof(int16_t));
    double produced = 0, rate = 48000.0, fps = 56.42;
    /* 300 フレーム (約 5.3 秒) 回し、終了を最初に見たフレームを記録する */
    int code = -1, exit_frame = -1;
    char m[160];
    snprintf(m, sizeof m, "reset 直後はまだ終わっていない (get_exit = %d)", np2kai_dos_get_exit(NULL)); chk(np2kai_dos_get_exit(NULL) == 0, m);
    for (int f = 0; f < 300; f++) {
        np2kai_run_frame(h);
        double target = (f + 1) * rate / fps;
        while (produced + bs <= target) { np2kai_audio_fill(h, abuf, bs); produced += bs; }
        if (exit_frame < 0 && np2kai_dos_get_exit(&code)) exit_frame = f + 1;
    }
    snprintf(m, sizeof m, ".COM が終わった (frame %d, exit code %d)", exit_frame, code); chk(exit_frame > 0 && code == 0, m);

    char path[600]; long len = 0;
    snprintf(path, sizeof path, "%s/\xC2\x83" "A.TXT", run);   /* 83h 41h → U+0083 'A' の UTF-8 */
    uint8_t *b = read_all(path, &len);
    snprintf(m, sizeof m, "SJIS の名前のファイルが latin1→UTF-8 の名前で実在し中身が HELLO (%ld バイト)", len);
    chk(b && len == 5 && memcmp(b, "HELLO", 5) == 0, m);
    free(b);

    uint32_t c0 = np2kai_debug_peek8(h, 0xA0000), c1 = np2kai_debug_peek8(h, 0xA0002);
    uint32_t a0 = np2kai_debug_peek8(h, 0xA2000);
    snprintf(m, sizeof m, "テキスト VRAM 0 行目 = '%c%c' 属性 0x%02X (期待 'OK' 0x81 = 生バイト数字の緑)", (int)c0, (int)c1, a0);
    chk(c0 == 'O' && c1 == 'K' && a0 == 0x81, m);
    snprintf(m, sizeof m, "音声ブロック長 %u フレーム・%.0f サンプル汲んだ", bs, produced);
    chk(bs > 0 && produced > rate, m);

    np2kai_destroy(h);
    printf("\n%s — FAIL %d\n", fails ? "NG" : "OK", fails);
    return fails ? 1 : 0;
}
