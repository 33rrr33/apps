"""脳トレショート（1080x1920, 30fps）の生成器。2026-12-19 チャンネルを脳トレに転換（ユーザー決定）。

クイズは JSON（episodes/quiz/qNNN_<slug>.json）で書き、答えは必ずこのプログラムが盤面から計算・検証する
（人の手で答えを書かない＝間違いが入らない）。

type:
  odd_char  … base の文字だけの盤面に odd が1つだけ。{"base":"シ","odd":"ツ","rows":9,"cols":8,"seed":1}
  find_num  … 2けたの数字の盤面に target がちょうど count 個。{"target":16,"count":3,"rows":9,"cols":6,"seed":1}

使い方:
  python3 lib/quizlib.py <quiz.json> stills   # 確認用の一覧画像 out/<name>_sheet.png
  python3 lib/quizlib.py <quiz.json>          # out/<name>.mp4
"""
import asyncio, json, os, random, ssl, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shortlib import font, txt, rr, grad, bgm, SR, CACHE, OUT_DIR, W, H, FPS, YEL, WHITE, RED, INK

DURATION = 12.5
REVEAL = 9.6            # 答えを出す時刻（それまで残り時間のバー）
NAVY0, NAVY1 = (18, 28, 60), (8, 10, 24)
GRID_BOX = (70, 570, 950, 1560)   # 右下のショートのボタン・下のタイトルに重ならない範囲


# ---------------------------------------------------------------- 都道府県（総務省の47都道府県。読みは「都・道・府・県」を除いた名前）
PREFS = [("北海道", "ほっかいどう"), ("青森", "あおもり"), ("岩手", "いわて"), ("宮城", "みやぎ"), ("秋田", "あきた"), ("山形", "やまがた"),
         ("福島", "ふくしま"), ("茨城", "いばらき"), ("栃木", "とちぎ"), ("群馬", "ぐんま"), ("埼玉", "さいたま"), ("千葉", "ちば"),
         ("東京", "とうきょう"), ("神奈川", "かながわ"), ("新潟", "にいがた"), ("富山", "とやま"), ("石川", "いしかわ"), ("福井", "ふくい"),
         ("山梨", "やまなし"), ("長野", "ながの"), ("岐阜", "ぎふ"), ("静岡", "しずおか"), ("愛知", "あいち"), ("三重", "みえ"),
         ("滋賀", "しが"), ("京都", "きょうと"), ("大阪", "おおさか"), ("兵庫", "ひょうご"), ("奈良", "なら"), ("和歌山", "わかやま"),
         ("鳥取", "とっとり"), ("島根", "しまね"), ("岡山", "おかやま"), ("広島", "ひろしま"), ("山口", "やまぐち"), ("徳島", "とくしま"),
         ("香川", "かがわ"), ("愛媛", "えひめ"), ("高知", "こうち"), ("福岡", "ふくおか"), ("佐賀", "さが"), ("長崎", "ながさき"),
         ("熊本", "くまもと"), ("大分", "おおいた"), ("宮崎", "みやざき"), ("鹿児島", "かごしま"), ("沖縄", "おきなわ")]
assert len(PREFS) == 47 and len({a for a, _ in PREFS}) == 47


def pref_matches(q):
    """mode: kanji（名前の漢字に ch が入る）/ yomi_has（読みに ch が入る）/ yomi_start（読みが ch で始まる）"""
    m, ch = q["mode"], q["ch"]
    if m == "kanji": return [a for a, _ in PREFS if ch in a]
    if m == "yomi_has": return [a for a, y in PREFS if ch in y]
    if m == "yomi_start": return [a for a, y in PREFS if y.startswith(ch)]
    if m == "yomi_end": return [a for a, y in PREFS if y.endswith(ch)]
    if m == "yomi_nth":                       # n文字目（1始まり、マイナスは後ろから）が ch
        n = q["n"]; return [a for a, y in PREFS if len(y) >= abs(n) and y[n - 1 if n > 0 else n] == ch]
    if m == "yomi_both": return [a for a, y in PREFS if ch in y and q["ch2"] in y]
    if m == "yomi_len": return [a for a, y in PREFS if len(y) == q["n"]]
    raise SystemExit("unknown pref mode " + m)


# ---------------------------------------------------------------- 盤面（答えはここで計算して検証）
def board(q):
    rng = random.Random(q.get("seed", 0))
    if q["type"] == "pref":
        ms = pref_matches(q)
        assert 3 <= len(ms) <= 8, ("pref: 当てはまる数が出題に向かない", ms)
        if "count" in q: assert q["count"] == len(ms), ("pref: count が実際と違う", q["count"], ms)
        hide = q.get("hide") or rng.choice(ms)
        assert hide in ms
        order = ms[:]; rng.shuffle(order)
        return order, [hide]
    R, C = q["rows"], q["cols"]
    if q["type"] == "odd_char":
        cells = [[q["base"]] * C for _ in range(R)]
        # 端すぎない位置（外周1マスは避ける）に1つだけ
        r, c = rng.randrange(1, R - 1), rng.randrange(1, C - 1)
        cells[r][c] = q["odd"]
        ans = [(r, c)]
    elif q["type"] == "find_num":
        t = q["target"]; n = q.get("count", 3)
        ban = {t}
        pool = [x for x in range(10, 100) if x not in ban]
        cells = [[str(rng.choice(pool)) for _ in range(C)] for _ in range(R)]
        spots = rng.sample([(r, c) for r in range(R) for c in range(C)], n)
        for r, c in spots: cells[r][c] = str(t)
        ans = sorted(spots)
    else:
        raise SystemExit("unknown type " + q["type"])
    verify(q, cells, ans)
    return cells, ans


def verify(q, cells, ans):
    """答えが盤面とちょうど一致することを確認（1つでも違えば作らない）。"""
    if q["type"] == "odd_char":
        found = [(r, c) for r, row in enumerate(cells) for c, v in enumerate(row) if v != q["base"]]
        assert found == ans and cells[ans[0][0]][ans[0][1]] == q["odd"], ("odd_char mismatch", found, ans)
        assert q["odd"] != q["base"]
    elif q["type"] == "find_num":
        found = sorted((r, c) for r, row in enumerate(cells) for c, v in enumerate(row) if v == str(q["target"]))
        assert found == ans and len(found) == q.get("count", 3), ("find_num mismatch", found, ans)


# ---------------------------------------------------------------- 絵
def cell_geom(q):
    x0, y0, x1, y1 = GRID_BOX
    R, C = q["rows"], q["cols"]
    s = min((x1 - x0) / C, (y1 - y0) / R)
    sx = (x1 - x0) / C if q["type"] == "find_num" else s     # 数字は横長のマスで大きく
    gx = x0 + ((x1 - x0) - sx * C) / 2; gy = y0 + ((y1 - y0) - s * R) / 2
    return gx, gy, s, sx


def pref_cond(q):
    m, ch = q["mode"], q["ch"]
    if m == "yomi_nth":
        n = q["n"]; return f"{n}文字目が「{ch}」の" if n > 0 else ("最後が「%s」の" % ch if n == -1 else f"最後から{-n}番目が「{ch}」の")
    if m == "yomi_both": return f"「{ch}」も「{q['ch2']}」もつく"
    if m == "yomi_len": return f"ひらがな{q['n']}文字の"
    return {"kanji": f"「{ch}」が入る", "yomi_has": f"読みに「{ch}」が入る", "yomi_start": f"「{ch}」で始まる", "yomi_end": f"最後が「{ch}」の"}[m]


NOT_KEN = {"東京", "北海道", "京都", "大阪"}   # 都・道・府（それ以外は県）


def pref_word(q):
    return "県" if not (set(pref_matches(q)) & NOT_KEN) else "都道府県"


def header_lines(q):
    if q["type"] == "pref":
        n = len(pref_matches(q))
        return [(f"{pref_cond(q)}{pref_word(q)}は{n}つ", WHITE), ("あと1つは？", YEL)]
    if q["type"] == "odd_char":
        return [(f"「{q['base']}」の中に", WHITE), (f"1つだけ「{q['odd']}」", YEL)]
    return [(f"「{q['target']}」を", YEL), (f"{q.get('count', 3)}個さがせ！", WHITE)]


def cta_line(c, q, t, default):
    """下のひとこと。答えが出たら「何秒でわかった？」を大きく出してコメントを誘う。"""
    if t >= REVEAL and not q.get("no_seconds_cta"):
        rr(c, (120, 1592, 960, 1670), 28, (255, 214, 10))
        txt(c, (540, 1631), "何秒でわかった？コメントで教えて！", 46, INK, anchor="mm")
    else:
        txt(c, (540, 1610), q.get("cta", default), 40, WHITE, anchor="mm", stroke=4, sf=(0, 0, 0))


def frame(q, cells, ans, t):
    c = grad(W, H, NAVY0, NAVY1).convert("RGBA")
    d = ImageDraw.Draw(c)
    # 見出し（0秒目から全部見せる）
    tag = q.get("tag", "脳トレ")
    rr(c, (380, 60, 700, 130), 35, (255, 214, 10))
    txt(c, (540, 95), tag, 44, INK, anchor="mm")
    for i, (s, col) in enumerate(header_lines(q)):
        size = 110
        while font(size).getlength(s) > 960 and size > 60: size -= 4
        txt(c, (540, 215 + i * 125), s, size, col, anchor="mm", stroke=8, sf=(0, 0, 0))
    # 残り時間のバー
    if t < REVEAL:
        p = 1 - t / REVEAL
        rr(c, (90, 430, 990, 466), 18, (60, 66, 96))
        rr(c, (90, 430, 90 + 900 * p, 466), 18, (255, 214, 10) if p > 0.3 else RED)
        sec = int(np.ceil(REVEAL - t))
        txt(c, (540, 505), f"あと{sec}秒", 34, (200, 205, 225), anchor="mm")
    else:
        txt(c, (540, 480), "正解は…！" if q["type"] == "pref" else "正解はここ！", 64, RED, anchor="mm", stroke=6, sf=(255, 255, 255))
    if q["type"] == "pref":
        draw_pref(c, q, cells, ans, t)
        cta_line(c, q, t, "わかったらコメントで答えて！")
        d.rectangle((0, 0, int(W * t / DURATION), 10), fill=YEL)
        return c.convert("RGB")
    # 盤面
    gx, gy, s, sx = cell_geom(q)
    rr(c, (gx - 20, gy - 20, gx + sx * q["cols"] + 20, gy + s * q["rows"] + 20), 30, (250, 249, 244))
    fs = int(s * (0.78 if q["type"] == "odd_char" else 0.66))
    f = font(fs)
    reveal = t >= REVEAL
    hit = set(ans)
    for r, row in enumerate(cells):
        for k, v in enumerate(row):
            cx, cy = gx + sx * (k + 0.5), gy + s * (r + 0.5)
            col = INK
            if reveal and (r, k) not in hit: col = (200, 200, 205)
            d.text((cx, cy), v, font=f, fill=col, anchor="mm")
    if reveal:
        k = min(1.0, (t - REVEAL) / 0.25)
        for r, cc in ans:
            cx, cy = gx + sx * (cc + 0.5), gy + s * (r + 0.5)
            rad = s * 0.62 * (1.6 - 0.6 * k)
            d.ellipse((cx - rad, cy - rad, cx + rad, cy + rad), outline=RED, width=10)
    # 下のひとこと（ショートのタイトルより上）
    cta_line(c, q, t, "見つけたら「見つけた」とコメント！")
    # 上の進行バー
    d.rectangle((0, 0, int(W * t / DURATION), 10), fill=YEL)
    return c.convert("RGB")


def draw_pref(c, q, order, ans, t):
    d = ImageDraw.Draw(c)
    n = len(order); cols = 2 if n > 4 else 1
    rows = (n + cols - 1) // cols
    x0, y0, x1, y1 = 90, 580, 990, 1540
    ch = min(230, (y1 - y0) / rows); cw = (x1 - x0) / cols
    y0 = y0 + ((y1 - y0) - ch * rows) / 2
    reveal = t >= REVEAL
    for i, name in enumerate(order):
        r, k = divmod(i, cols)
        bx, by = x0 + k * cw, y0 + r * ch
        box = (bx + 12, by + 12, bx + cw - 12, by + ch - 12)
        hidden = name == ans[0]
        if hidden and not reveal:
            rr(c, box, 26, (255, 214, 10))
            txt(c, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), "？？？", int(ch * 0.45), INK, anchor="mm")
        else:
            rr(c, box, 26, (250, 249, 244), outline=RED if hidden else None, width=10 if hidden else 0)
            sz = int(min(ch * 0.45, (cw - 60) / max(2, len(name)) * 0.95))
            txt(c, ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2), name, sz, RED if hidden else INK, anchor="mm")


# ---------------------------------------------------------------- 声と音
def lines(q):
    if q["type"] == "pref":
        hide = board(q)[1][0]
        return {"q": q["spoken"], "a": q.get("answer_spoken", f"正解は、{dict(PREFS)[hide]}！")}
    if q["type"] == "odd_char":
        qs = q.get("spoken", f"{q['base']}の中に、{q['odd']}が1つだけ。見つけられたら天才！")
    else:
        qs = q.get("spoken", f"{q['target']}を、{q.get('count', 3)}個さがして！")
    return {"q": qs, "a": q.get("answer_spoken", "正解はここ！")}


def tts(q, workdir):
    import edge_tts, edge_tts.communicate as cm
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca): cm._SSL_CTX = cm.SSL_CTX = ssl.create_default_context(cafile=ca)
    vo = os.path.join(workdir, "vo"); os.makedirs(vo, exist_ok=True)
    ls = lines(q)
    meta = os.path.join(vo, "lines.json")
    if os.path.exists(meta) and json.load(open(meta)) == ls and all(os.path.exists(f"{vo}/{k}.wav") for k in ls):
        return vo
    async def one(k, s):
        for i in range(4):
            try: return await edge_tts.Communicate(s, "ja-JP-NanamiNeural", rate="+15%").save(f"{vo}/{k}.mp3")
            except Exception:
                if i == 3: raise
                await asyncio.sleep(2)
    async def main(): await asyncio.gather(*(one(k, s) for k, s in ls.items()))
    asyncio.run(main())
    for k in ls:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{vo}/{k}.mp3", "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                        "-ar", str(SR), "-ac", "1", f"{vo}/{k}.wav"], check=True, stdin=subprocess.DEVNULL)
    json.dump(ls, open(meta, "w"), ensure_ascii=False)
    return vo


def audio(q, path, vo):
    n = int(SR * DURATION); out = np.zeros(n); rng = np.random.default_rng(q.get("seed", 0))
    def add(sig, at, g=1.0):
        s = int(at * SR); e = min(n, s + len(sig))
        if 0 <= s < n: out[s:e] += sig[: e - s] * g
    def tone(f, dur, dec, g):
        x = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * x) * np.exp(-x * dec) * g
    def wav(k):
        with wave.open(f"{vo}/{k}.wav") as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    vq, va = wav("q"), wav("a")
    if len(vq) / SR > 4.2: raise SystemExit(f"問題の読み上げが長すぎ（{len(vq)/SR:.1f}秒 > 4.2秒）")
    voice = np.zeros(n)
    s = int(0.15 * SR); voice[s:s + len(vq)] += vq[: n - s]
    s = int((REVEAL + 0.05) * SR); voice[s:s + len(va)] += va[: n - s]
    for k in range(1, int(REVEAL)):                      # 1秒ごとのチクタク（最後の3秒は高く）
        add(tone(2000 if REVEAL - k > 3 else 2600, 0.06, 80, 0.22), k)
    add(tone(1318.5, 1.0, 4, 0.25) + np.pad(tone(1760, 0.9, 4, 0.2), (int(0.1 * SR), 0))[: int(1.0 * SR)], REVEAL)
    music = bgm(n, seed=q.get("seed", 0), bpm=118) * 0.55
    mask = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(6000) / 6000, mode="same")
    mix = music * (1 - 0.5 * np.clip(mask * 4, 0, 1))[:, None] + (out + voice * 1.15)[:, None]
    mix *= np.clip((DURATION - np.arange(n) / SR) / 0.4, 0, 1)[:, None]
    pcm = (np.tanh(mix * 1.2) * 0.88 * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def main():
    path = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else "render"
    q = json.load(open(path)); name = os.path.splitext(os.path.basename(path))[0]
    cells, ans = board(q)
    print("answer (row,col 0始まり):", ans)
    os.makedirs(OUT_DIR, exist_ok=True)
    if mode == "stills":
        ts = [0.0, 3.0, 8.0, REVEAL + 0.4, DURATION - 0.6]
        ims = [frame(q, cells, ans, x).resize((360, 640)) for x in ts]
        sh = Image.new("RGB", (360 * len(ims), 640))
        for k, im in enumerate(ims): sh.paste(im, (k * 360, 0))
        p = os.path.join(OUT_DIR, name + "_sheet.png"); sh.save(p); print("sheet:", p); return
    workdir = os.path.join(CACHE, "quiz_" + name); os.makedirs(workdir, exist_ok=True)
    vo = tts(q, workdir)
    wa = os.path.join(workdir, "audio.wav"); audio(q, wa, vo)
    out = os.path.join(OUT_DIR, name + ".mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-i", wa, "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    cache = {}
    for k in range(int(DURATION * FPS)):
        t = k / FPS
        key = ("r", round(t, 2)) if t >= REVEAL - 0.01 and t < REVEAL + 0.3 else (int(t * 10) if t < REVEAL else "rev")
        if key not in cache:
            cache.clear(); cache[key] = frame(q, cells, ans, t).tobytes()
        p.stdin.write(cache[key])
    p.stdin.close(); p.wait()
    print("video:", out)


if __name__ == "__main__":
    main()
