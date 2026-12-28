"""脳トレのまとめ（普通の横長動画 1920x1080）。ショートと同じ問題（quizlib が答えを検証）を N 問つなげる。
    python3 lib/quizlong.py episodes/long/lq001.json stills  -> out/<name>_sheet.jpg を目視
    python3 lib/quizlong.py episodes/long/lq001.json         -> out/<name>.mp4
questions は episodes/quiz/*.json のパス、または同じ形の辞書（seed 必須）。"""
import json, os, sys, ssl, asyncio, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import quizlib as Q
from shortlib import font, grad, bgm, SR, CACHE, OUT_DIR, YEL, WHITE, RED
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
T_INTRO, T_CARD, T_OUT = 6.0, 2.0, 8.0
CROP = (0, 150, 1080, 1690)                    # 縦の問題画面の上下の余白を切って大きく見せる
QH = 1080; QW = round(1080 * QH / (CROP[3] - CROP[1])); QX = (W - QW) // 2
_BG = None


def bg():
    global _BG
    if _BG is None: _BG = grad(W, H, (16, 24, 52), (8, 10, 24)).convert("RGB")
    return _BG.copy()


def load_qs(ep):
    out = []
    for i, x in enumerate(ep["questions"]):
        q = json.load(open(os.path.join(ROOT, x))) if isinstance(x, str) else dict(x)
        q.setdefault("seed", 500 + i)
        cells, ans = Q.board(q)                   # ここで答えを計算・検証（合わなければ止まる）
        out.append((q, cells, ans))
    return out


def side(c, i, n, t):
    d = ImageDraw.Draw(c)
    cx = QX // 2
    d.text((cx, 330), f"第{i}問", font=font(120), fill=YEL, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((cx, 460), f"全{n}問", font=font(56), fill=WHITE, anchor="mm")
    for k in range(n):                            # 進み具合の丸
        x = cx - (min(n, 10) - 1) * 26 + (k % 10) * 52; y = 600 + (k // 10) * 52
        d.ellipse((x - 18, y - 18, x + 18, y + 18), fill=YEL if k < i - 1 else (RED if k == i - 1 else (70, 76, 110)))
    rx = QX + QW + (W - QX - QW) // 2
    d.text((rx, 380), "わかった数を", font=font(64), fill=WHITE, anchor="mm")
    d.text((rx, 470), "数えてね！", font=font(64), fill=WHITE, anchor="mm")
    d.text((rx, 650), "全部わかったら", font=font(54), fill=YEL, anchor="mm")
    d.text((rx, 730), "天才！", font=font(90), fill=YEL, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))


def q_frame(item, i, n, t):
    q, cells, ans = item
    qq = dict(q, no_seconds_cta=True, cta="わかった数を数えてね！")
    f = Q.frame(qq, cells, ans, t).crop(CROP).resize((QW, QH))
    c = bg(); c.paste(f, (QX, 0)); side(c, i, n, t); return c


def card(i, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, H // 2 - 30), f"第{i}問", font=font(220), fill=YEL, anchor="mm", stroke_width=8, stroke_fill=(0, 0, 0))
    d.text((W // 2, H // 2 + 150), f"（全{n}問）", font=font(64), fill=WHITE, anchor="mm")
    return c


def intro(ep):
    c = bg(); d = ImageDraw.Draw(c)
    d.rounded_rectangle([W // 2 - 170, 170, W // 2 + 170, 260], 44, fill=YEL)
    d.text((W // 2, 215), "脳トレ", font=font(60), fill=(20, 20, 40), anchor="mm")
    d.text((W // 2, 430), ep["headline"], font=font(130), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((W // 2, 610), ep["sub"], font=font(76), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 800), "1問10秒。わかった数を数えながら見てね", font=font(52), fill=WHITE, anchor="mm")
    return c


def outro(ep, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, 300), f"{n}問中、何問わかった？", font=font(116), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    d.text((W // 2, 490), "コメントで「◯問」と教えてね！", font=font(84), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 700), "まっくの脳トレでは、毎日1問ショートでも出しています", font=font(52), fill=WHITE, anchor="mm")
    return c


def timeline(n):
    segs = [("intro", None, T_INTRO)]
    for i in range(n): segs += [("card", i, T_CARD), ("q", i, Q.DURATION)]
    return segs + [("out", None, T_OUT)]


def say(lines, workdir):
    import edge_tts, edge_tts.communicate as cm
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca): cm._SSL_CTX = cm.SSL_CTX = ssl.create_default_context(cafile=ca)
    vo = os.path.join(workdir, "vo_long"); os.makedirs(vo, exist_ok=True)
    async def one(k, s):
        for r in range(4):
            try: return await edge_tts.Communicate(s, "ja-JP-NanamiNeural", rate="+10%").save(f"{vo}/{k}.mp3")
            except Exception:
                if r == 3: raise
                await asyncio.sleep(2)
    async def main():
        for k, s in lines.items(): await one(k, s)
    asyncio.run(main())
    out = {}
    for k in lines:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{vo}/{k}.mp3", "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                        "-ar", str(SR), "-ac", "1", f"{vo}/{k}.wav"], check=True, stdin=subprocess.DEVNULL)
        with wave.open(f"{vo}/{k}.wav") as w: out[k] = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    return out


def audio(ep, items, path, workdir):
    n = len(items); segs = timeline(n); total = sum(s[2] for s in segs); N = int(SR * total)
    mix = np.zeros((N, 2))
    v = say({"intro": ep.get("spoken_intro", f"脳トレ{n}問。全部わかったら天才！わかった数を数えながら見てね。"),
             "out": f"{n}問中、何問わかりましたか？コメントで教えてね！",
             **{f"c{i+1}": f"第{i+1}問。" for i in range(n)}}, workdir)
    def put(sig, at, g=1.0):
        s = int(at * SR); e = min(N, s + len(sig))
        if sig.ndim == 1: mix[s:e] += sig[:e - s, None] * g
        else: mix[s:e] += sig[:e - s] * g
    t = 0.0
    for kind, i, dur in segs:
        if kind == "intro": put(v["intro"], t + 0.4, 1.15)
        if kind == "card": put(v[f"c{i+1}"], t + 0.25, 1.15)
        if kind == "q":
            q = items[i][0]; wd = os.path.join(CACHE, f"qlong_{i}_{q['type']}_{q.get('seed')}"); os.makedirs(wd, exist_ok=True)
            vo = Q.tts(q, wd); wa = os.path.join(wd, "a.wav"); Q.audio(q, wa, vo)
            with wave.open(wa) as w: a = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2) / 32768.0
            put(a, t, 0.9)
        if kind == "out": put(v["out"], t + 0.5, 1.15)
        t += dur
    quiet = np.ones(N)                                   # 問題中はショートの BGM が入るので、つなぎだけ BGM
    t = 0.0
    for kind, i, dur in segs:
        if kind == "q": quiet[int(t * SR):int((t + dur) * SR)] = 0
        t += dur
    mix += bgm(N, seed=ep.get("seed", 5), bpm=110) * 0.3 * quiet[:, None]
    mix *= np.clip((total - np.arange(N) / SR) / 1.5, 0, 1)[:, None]
    pcm = (np.tanh(mix * 1.1) * 0.9 * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    return total


def chapters(n):
    t = T_INTRO; out = ["00:00 はじめに"]
    for i in range(n): out.append(f"{int(t//60):02d}:{int(t%60):02d} 第{i+1}問"); t += T_CARD + Q.DURATION
    out.append(f"{int(t//60):02d}:{int(t%60):02d} 何問わかった？"); return out


def main():
    path = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else "render"
    ep = json.load(open(path)); name = os.path.splitext(os.path.basename(path))[0]
    items = load_qs(ep); n = len(items); os.makedirs(OUT_DIR, exist_ok=True)
    if mode == "stills":
        ims = [intro(ep), q_frame(items[0], 1, n, 3), q_frame(items[0], 1, n, Q.REVEAL + 0.5), q_frame(items[-1], n, n, 5), outro(ep, n)]
        sh = Image.new("RGB", (960, 540 * 3), "white")
        for k, im in enumerate(ims): sh.paste(im.resize((480, 270)), ((k % 2) * 480, (k // 2) * 270))
        p = os.path.join(OUT_DIR, name + "_sheet.jpg"); sh.save(p, quality=88); print("sheet:", p)
        print("\n".join(chapters(n))); return
    workdir = os.path.join(CACHE, "long_" + name); os.makedirs(workdir, exist_ok=True)
    wa = os.path.join(workdir, "audio.wav"); total = audio(ep, items, wa, workdir)
    out = os.path.join(OUT_DIR, name + ".mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-i", wa, "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "10M", "-bufsize", "20M",
                          "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for kind, i, dur in timeline(n):
        nf = int(round(dur * FPS))
        if kind != "q":
            fr = (intro(ep) if kind == "intro" else card(i + 1, n) if kind == "card" else outro(ep, n)).tobytes()
            for _ in range(nf): p.stdin.write(fr)
            continue
        last, buf = None, None
        for f in range(nf):
            t = f / FPS
            key = int(t * 10) if t < Q.REVEAL else ("r", round(min(t - Q.REVEAL, 0.3), 2))
            if key != last: buf = q_frame(items[i], i + 1, n, t).tobytes(); last = key
            try: p.stdin.write(buf)
            except BrokenPipeError: break
    p.stdin.close(); p.wait()
    print("video:", out, f"{total:.1f}s"); print("\n".join(chapters(n)))


if __name__ == "__main__":
    main()
