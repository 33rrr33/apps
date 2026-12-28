"""都道府県クイズ（普通の横長動画 1920x1080・シニア向けにゆっくり）。
1問 = 第N問(2秒) → 問題（考える時間 THINK 秒・途中でヒント＝読みの1文字目）→ 正解（読み仮名つき）。
答えは quizlib.pref_matches で計算（手で書かない）。
    python3 lib/preflong.py episodes/long/lpNNN.json stills   -> out/<name>_sheet.jpg
    python3 lib/preflong.py episodes/long/lpNNN.json          -> out/<name>.mp4
questions: [{"mode": "yomi_has"|"yomi_start"|"yomi_end"|"kanji"|"yomi_nth"|"yomi_both", "ch": "ひ", ...}, ...]"""
import json, os, sys, ssl, asyncio, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as Q
from shortlib import font, grad, bgm, SR, CACHE, OUT_DIR, YEL, WHITE, RED
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
T_INTRO, T_CARD, THINK, HINT_AT, T_ANS, T_OUT = 8.0, 2.0, 22.0, 12.0, 8.0, 10.0
INK = (25, 25, 40); YOMI = dict(Q.PREFS)
_BG = None


def bg():
    global _BG
    if _BG is None: _BG = grad(W, H, (16, 40, 70), (8, 14, 30)).convert("RGB")
    return _BG.copy()


def prep(ep):
    out = []
    for qq in ep["questions"]:
        qq = dict(qq, type="pref"); ms = Q.pref_matches(qq)
        assert 2 <= len(ms) <= 6, ("答えの数がおかしい", qq, ms)
        ms = sorted(ms, key=lambda a: [p for p, _ in Q.PREFS].index(a))   # 北から順
        out.append((qq, ms))
    return out


def cond(qq):
    m, ch = qq["mode"], qq["ch"]
    if m == "yomi_start": return f"読みが「{ch}」で始まる"
    if m == "yomi_end": return f"読みの最後が「{ch}」の"
    if m == "kanji": return f"漢字に「{ch}」が入る"
    return Q.pref_cond(qq)


def cond_text(qq, ms):
    return f"{cond(qq)}{'県' if not (set(ms) & Q.NOT_KEN) else '都道府県'}は？"


def spoken_cond(qq, ms):
    c = cond(qq).replace("「", "、").replace("」", "、")
    return f"{c}{'県' if not (set(ms) & Q.NOT_KEN) else '都道府県'}は？全部で{len(ms)}つ。"


def boxes(c, ms, mode, hint):
    d = ImageDraw.Draw(c); n = len(ms); cols = 3 if n > 4 else n; rows = (n + cols - 1) // cols
    bw, bh = (420 if cols == 3 else 460), 190; gap = 40
    tw = cols * bw + (cols - 1) * gap; x0 = (W - tw) // 2; y0 = 520 if rows == 1 else 430
    for i, name in enumerate(ms):
        r, k = divmod(i, cols); x = x0 + k * (bw + gap); y = y0 + r * (bh + 30)
        if mode == "q":
            d.rounded_rectangle([x, y, x + bw, y + bh], 30, fill=YEL)
            d.text((x + bw // 2, y + bh // 2), (YOMI[name][0] + "…") if hint else "？？？", font=font(84), fill=INK, anchor="mm")
        else:
            d.rounded_rectangle([x, y, x + bw, y + bh], 30, fill=(250, 249, 244), outline=RED, width=8)
            fs = 96 if len(name) <= 2 else 80
            d.text((x + bw // 2, y + bh // 2 - 22), name, font=font(fs), fill=RED, anchor="mm")
            d.text((x + bw // 2, y + bh - 30), YOMI[name], font=font(36), fill=INK, anchor="mm")


def q_frame(item, i, n, t, mode):
    qq, ms = item; c = bg(); d = ImageDraw.Draw(c)
    d.rounded_rectangle([40, 30, 330, 100], 30, fill=YEL); d.text((185, 65), "都道府県クイズ", font=font(38), fill=INK, anchor="mm")
    d.text((W - 50, 65), f"第{i}問 / 全{n}問", font=font(52), fill=WHITE, anchor="rm")
    s = cond_text(qq, ms); fs = 104
    while font(fs).getlength(s) > W - 160: fs -= 4
    d.text((W // 2, 200), s, font=font(fs), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((W // 2, 320), f"全部で{len(ms)}つ", font=font(72), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    if mode == "q":
        hint = t >= HINT_AT; boxes(c, ms, "q", hint)
        p = 1 - t / THINK; d.rounded_rectangle([260, 960, 1660, 990], 15, fill=(60, 70, 100))
        d.rounded_rectangle([260, 960, 260 + int(1400 * p), 990], 15, fill=YEL if p > 0.25 else RED)
        d.text((W // 2, 1030), ("ヒント：読みの1文字目" if hint else "思い出してね") + f"　あと{max(1, int(np.ceil(THINK - t)))}秒", font=font(40), fill=WHITE, anchor="mm")
    else:
        boxes(c, ms, "a", False)
        d.text((W // 2, 1000), "いくつ思い出せた？", font=font(56), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    return c


def card(i, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, H // 2 - 30), f"第{i}問", font=font(230), fill=YEL, anchor="mm", stroke_width=8, stroke_fill=(0, 0, 0))
    d.text((W // 2, H // 2 + 160), f"（全{n}問）", font=font(64), fill=WHITE, anchor="mm")
    return c


def intro(ep, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.rounded_rectangle([W // 2 - 260, 150, W // 2 + 260, 245], 46, fill=YEL)
    d.text((W // 2, 197), "都道府県クイズ", font=font(62), fill=INK, anchor="mm")
    d.text((W // 2, 420), ep["headline"], font=font(120), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((W // 2, 590), f"全{n}問　1問{int(THINK)}秒・ヒントつき", font=font(72), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 790), "声に出して答えると、もっと脳トレになります", font=font(54), fill=WHITE, anchor="mm")
    return c


def outro(ep, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, 300), "おつかれさまでした！", font=font(120), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    d.text((W // 2, 480), "いちばん難しかったのは第何問？", font=font(80), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 600), "コメントで教えてね", font=font(68), fill=YEL, anchor="mm")
    d.text((W // 2, 800), "まっくの脳トレでは、毎日1問ショートでも出しています", font=font(52), fill=WHITE, anchor="mm")
    return c


def timeline(n):
    segs = [("intro", None, T_INTRO)]
    for i in range(n): segs += [("card", i, T_CARD), ("q", i, THINK), ("a", i, T_ANS)]
    return segs + [("out", None, T_OUT)]


def say(lines, workdir):
    import edge_tts, edge_tts.communicate as cm
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca): cm._SSL_CTX = cm.SSL_CTX = ssl.create_default_context(cafile=ca)
    vo = os.path.join(workdir, "vo"); os.makedirs(vo, exist_ok=True)
    meta = os.path.join(vo, "lines.json")
    if not (os.path.exists(meta) and json.load(open(meta)) == lines):
        async def one(k, s):
            for r in range(4):
                try: return await edge_tts.Communicate(s, "ja-JP-NanamiNeural", rate="-5%").save(f"{vo}/{k}.mp3")
                except Exception:
                    if r == 3: raise
                    await asyncio.sleep(2)
        async def main():
            for k, s in lines.items(): await one(k, s)
        asyncio.run(main())
        for k in lines:
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{vo}/{k}.mp3", "-af",
                            "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                            "-ar", str(SR), "-ac", "1", f"{vo}/{k}.wav"], check=True, stdin=subprocess.DEVNULL)
        json.dump(lines, open(meta, "w"), ensure_ascii=False)
    out = {}
    for k in lines:
        with wave.open(f"{vo}/{k}.wav") as w: out[k] = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    return out


def audio(ep, items, path, workdir):
    n = len(items); segs = timeline(n); total = sum(s[2] for s in segs); N = int(SR * total)
    voice = np.zeros(N); fx = np.zeros(N)
    L = {"intro": ep.get("spoken_intro", f"都道府県クイズ、全{n}問。1問{int(THINK)}秒で、途中でヒントも出ます。声に出して答えてみてね。"),
         "out": "おつかれさまでした！いちばん難しかったのは第何問でしたか？コメントで教えてね。", "hint": "ヒントです。"}
    for i, (qq, ms) in enumerate(items):
        L[f"c{i}"] = f"第{i+1}問。"; L[f"q{i}"] = spoken_cond(qq, ms)
        L[f"a{i}"] = "正解は、" + "、".join(YOMI[m] for m in ms) + "、でした。"
    v = say(L, workdir)
    def put(buf, sig, at, g=1.0):
        s = int(at * SR); e = min(N, s + len(sig)); buf[s:e] += sig[:e - s] * g
    def tone(f, dur, dec, g):
        x = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * x) * np.exp(-x * dec) * g
    t = 0.0
    for kind, i, dur in segs:
        if kind == "intro": put(voice, v["intro"], t + 0.5)
        if kind == "card": put(voice, v[f"c{i}"], t + 0.2); put(fx, tone(880, 0.5, 6, 0.15), t + 0.02)
        if kind == "q":
            put(voice, v[f"q{i}"], t + 0.3); put(voice, v["hint"], t + HINT_AT + 0.1); put(fx, tone(1046, 0.4, 7, 0.15), t + HINT_AT)
            for k in range(1, 6): put(fx, tone(2200, 0.06, 80, 0.16), t + THINK - k)
        if kind == "a":
            put(fx, tone(1318.5, 1.0, 4, 0.22) + np.pad(tone(1760, 0.9, 4, 0.18), (int(0.1 * SR), 0))[:int(1.0 * SR)], t)
            put(voice, v[f"a{i}"], t + 0.8)
        if kind == "out": put(voice, v["out"], t + 0.5)
        t += dur
    music = bgm(N, seed=ep.get("seed", 7), bpm=92) * 0.22
    m = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(6000) / 6000, mode="same")
    mix = music * (1 - 0.6 * np.clip(m * 4, 0, 1))[:, None] + (fx + voice * 1.15)[:, None]
    mix *= np.clip((total - np.arange(N) / SR) / 1.5, 0, 1)[:, None]
    pcm = (np.tanh(mix * 1.1) * 0.9 * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    return total


def chapters(n):
    t = T_INTRO; out = ["00:00 はじめに"]
    for i in range(n): out.append(f"{int(t//60):02d}:{int(t%60):02d} 第{i+1}問"); t += T_CARD + THINK + T_ANS
    out.append(f"{int(t//60):02d}:{int(t%60):02d} おわりに"); return out


def main():
    path = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else "render"
    ep = json.load(open(path)); name = os.path.splitext(os.path.basename(path))[0]
    items = prep(ep); n = len(items); os.makedirs(OUT_DIR, exist_ok=True)
    for i, (qq, ms) in enumerate(items, 1): print(f"Q{i}", cond_text(qq, ms), ms)
    if mode == "stills":
        ims = [intro(ep, n), q_frame(items[0], 1, n, 3, "q"), q_frame(items[0], 1, n, 15, "q"), q_frame(items[0], 1, n, 0, "a"),
               q_frame(items[-1], n, n, 15, "q"), outro(ep, n)]
        sh = Image.new("RGB", (960, 270 * 3))
        for k, im in enumerate(ims): sh.paste(im.resize((480, 270)), ((k % 2) * 480, (k // 2) * 270))
        p = os.path.join(OUT_DIR, name + "_sheet.jpg"); sh.save(p, quality=88); print("sheet:", p); print("\n".join(chapters(n))); return
    workdir = os.path.join(CACHE, "preflong_" + name); os.makedirs(workdir, exist_ok=True)
    wa = os.path.join(workdir, "audio.wav"); total = audio(ep, items, wa, workdir)
    out = os.path.join(OUT_DIR, name + ".mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-i", wa, "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "8M", "-bufsize", "16M",
                          "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for kind, i, dur in timeline(n):
        nf = int(round(dur * FPS))
        if kind in ("intro", "card", "out"):
            fr = (intro(ep, n) if kind == "intro" else card(i + 1, n) if kind == "card" else outro(ep, n)).tobytes()
            for _ in range(nf):
                try: p.stdin.write(fr)
                except BrokenPipeError: break
            continue
        last, buf = None, None
        for f in range(nf):
            t = f / FPS
            key = int(t * 5) if kind == "q" else 0
            if key != last: buf = q_frame(items[i], i + 1, n, t, kind).tobytes(); last = key
            try: p.stdin.write(buf)
            except BrokenPipeError: break
    p.stdin.close(); p.wait()
    print("video:", out, f"{total:.1f}s"); print("\n".join(chapters(n)))


if __name__ == "__main__":
    main()
