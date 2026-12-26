"""アハ体験（普通の横長動画）。写真の一か所の色が20秒かけてじわっと変わる問題を、N問つなげる。
    python3 lib/ahalib.py episodes/aha/a001.json preview   -> out/<name>_preview.jpg（各問の 前/後/変わる範囲）を目視
    python3 lib/ahalib.py episodes/aha/a001.json           -> out/<name>.mp4（1920x1080）
写真は Pexels（無料・商用OK・加工OK）。assets/aha/<id>.jpg に置く（幅1920）。
各問: {"photo": id, "box": [x0,y0,x1,y1], "seed": [x,y], "htol": 色の幅, "smin", "vmin", "shift": 色相の回転(0-255),
       "poly": 任意の多角形, "exclude_circles": [[x,y,r]...], "answer": "ナプキンの色", "spoken_answer": "..."}
"""
import json, os, sys, ssl, asyncio, subprocess, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shortlib import font, grad, bgm, SR, CACHE, OUT_DIR, YEL, WHITE, RED
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS = 1920, 1080, 30
T_TITLE, T_CARD, T_CHANGE, T_REVEAL, T_END = 7.0, 2.5, 20.0, 6.0, 9.0
PH = 930; PY = 140                     # 写真の高さ・上端


def load(qq):
    im = Image.open(os.path.join(ROOT, "assets/aha", f"{qq['photo']}.jpg")).convert("RGB")
    if im.size[0] != 1920: im = im.resize((1920, round(im.size[1] * 1920 / im.size[0])))
    return im


def make_mask(qq, im):
    a = np.asarray(im).astype(float) / 255
    hsv = np.asarray(im.convert("HSV")).astype(float)
    h, s, v = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255
    Hh, Ww = h.shape
    reg = Image.new("L", (Ww, Hh), 0); d = ImageDraw.Draw(reg)
    if qq.get("poly"): d.polygon([tuple(p) for p in qq["poly"]], fill=255)
    else: d.rectangle(qq["box"], fill=255)
    for x, y, r in qq.get("exclude_circles", []): d.ellipse([x - r, y - r, x + r, y + r], fill=0)
    R = np.asarray(reg) > 0
    sx, sy = qq["seed"]
    h0 = np.median(h[sy - 6:sy + 7, sx - 6:sx + 7])
    dh = np.minimum(np.abs(h - h0), 256 - np.abs(h - h0))
    m = R & (dh <= qq.get("htol", 14)) & (s >= qq.get("smin", 0.15)) & (s <= qq.get("smax", 1.01)) & (v >= qq.get("vmin", 0.2))
    m = ndimage.binary_opening(m, iterations=2)
    m = ndimage.binary_closing(m, iterations=4)
    lab, n = ndimage.label(m)
    if n:                                   # seed を含むかたまり（無ければ最大）だけ残す
        k = lab[sy, sx]
        if k == 0: k = 1 + int(np.argmax(ndimage.sum(m, lab, range(1, n + 1))))
        keep = qq.get("keep", "seed")
        if keep == "seed": m = lab == k
    m = ndimage.binary_fill_holes(m)
    M = Image.fromarray((m * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(qq.get("feather", 2.0)))
    return np.asarray(M).astype(float)[..., None] / 255, m


def after_img(qq, im):
    hsv = np.asarray(im.convert("HSV")).copy()
    hsv[..., 0] = (hsv[..., 0].astype(int) + qq.get("shift", 100)) % 256
    if "sat_mul" in qq: hsv[..., 1] = np.clip(hsv[..., 1] * qq["sat_mul"], 0, 255).astype("uint8")
    return np.asarray(Image.fromarray(hsv, "HSV").convert("RGB")).astype(float)


def prep(ep):
    out = []
    for qq in ep["questions"]:
        im = load(qq)
        M, m = make_mask(qq, im)
        ys, xs = np.nonzero(m)
        out.append(dict(q=qq, before=np.asarray(im).astype(float), after=after_img(qq, im), M=M,
                        bbox=(int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())), area=m.mean()))
    return out


def fit(arr):  # 写真を PH の高さにそろえる
    im = Image.fromarray(arr.clip(0, 255).astype("uint8"))
    w = round(im.size[0] * PH / im.size[1]);  w = min(w, W - 40)
    return im.resize((w, PH)) if im.size[1] != PH else im


BG = None
def bg():
    global BG
    if BG is None: BG = grad(W, H, (14, 22, 48), (8, 10, 24)).convert("RGB")
    return BG.copy()


def header(c, left, right, rcol=WHITE):
    d = ImageDraw.Draw(c)
    d.rounded_rectangle([40, 34, 250, 100], 30, fill=YEL); d.text((145, 67), "アハ体験", font=font(44), fill=(20, 20, 40), anchor="mm")
    d.text((290, 67), left, font=font(62), fill=WHITE, anchor="lm", stroke_width=3, stroke_fill=(0, 0, 0))
    d.text((W - 50, 67), right, font=font(62), fill=rcol, anchor="rm", stroke_width=3, stroke_fill=(0, 0, 0))


def title_frame(ep):
    c = bg(); d = ImageDraw.Draw(c)
    d.rounded_rectangle([W // 2 - 180, 200, W // 2 + 180, 290], 44, fill=YEL)
    d.text((W // 2, 245), "アハ体験", font=font(64), fill=(20, 20, 40), anchor="mm")
    d.text((W // 2, 450), ep["headline"], font=font(120), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    d.text((W // 2, 620), ep["sub"], font=font(84), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 820), "写真のどこか1か所が、20秒かけてゆっくり変わります", font=font(54), fill=WHITE, anchor="mm")
    return c


def card_frame(i, n):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, H // 2 - 40), f"第{i}問", font=font(200), fill=YEL, anchor="mm", stroke_width=6, stroke_fill=(0, 0, 0))
    d.text((W // 2, H // 2 + 130), f"（全{n}問）", font=font(64), fill=WHITE, anchor="mm")
    return c


def q_frame(P, i, n, t):  # t: 0..T_CHANGE+T_REVEAL
    c = bg()
    if t < T_CHANGE:
        a = np.clip((t - 1.0) / (T_CHANGE - 2.0), 0, 1); a = a * a * (3 - 2 * a)
        arr = P["before"] * (1 - P["M"] * a) + P["after"] * (P["M"] * a)
        header(c, f"第{i}問  どこが変わる？", f"あと{max(1, int(np.ceil(T_CHANGE - t)))}秒", YEL)
        ph = fit(arr); x = (W - ph.size[0]) // 2; c.paste(ph, (x, PY))
        d = ImageDraw.Draw(c); p = 1 - t / T_CHANGE
        d.rounded_rectangle([290, 112, 290 + int((W - 340) * p), 124], 6, fill=YEL if p > 0.2 else RED)
    else:
        tr = t - T_CHANGE
        k = int(tr * 1.6) % 2
        arr = P["before"] if k == 0 else P["before"] * (1 - P["M"]) + P["after"] * P["M"]
        header(c, f"第{i}問  正解は…", P["q"]["answer"] + "！", RED)
        ph = fit(arr); x = (W - ph.size[0]) // 2; c.paste(ph, (x, PY))
        s = ph.size[1] / P["before"].shape[0]
        x0, y0, x1, y1 = P["bbox"]; pad = 30
        d = ImageDraw.Draw(c)
        d.ellipse([x + x0 * s - pad, PY + y0 * s - pad, x + x1 * s + pad, PY + y1 * s + pad], outline=RED, width=10)
        d.rounded_rectangle([W // 2 - 260, PY + PH - 90, W // 2 + 260, PY + PH - 20], 20, fill=(0, 0, 0))
        d.text((W // 2, PY + PH - 55), "変わる前 ⇔ 変わった後", font=font(40), fill=WHITE, anchor="mm")
    return c


def end_frame(ep):
    c = bg(); d = ImageDraw.Draw(c)
    d.text((W // 2, 330), "何問わかりましたか？", font=font(120), fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    d.text((W // 2, 520), "コメントで「◯問」と教えてね！", font=font(84), fill=YEL, anchor="mm", stroke_width=4, stroke_fill=(0, 0, 0))
    d.text((W // 2, 740), "まっくの脳トレでは、毎日1問ショートでも出しています", font=font(52), fill=WHITE, anchor="mm")
    return c


def timeline(ep):
    n = len(ep["questions"]); segs = [("title", None, T_TITLE)]
    for i in range(n): segs += [("card", i, T_CARD), ("q", i, T_CHANGE + T_REVEAL)]
    segs.append(("end", None, T_END))
    return segs


def lines(ep):
    n = len(ep["questions"]); L = {"title": ep.get("spoken_title", f"アハ体験、全{n}問。写真のどこかが、ゆっくり変わります。全部わかったら天才！"),
                                   "end": "何問わかりましたか？コメントで教えてね！"}
    for i, qq in enumerate(ep["questions"], 1):
        L[f"c{i}"] = f"第{i}問。"
        L[f"a{i}"] = qq.get("spoken_answer", f"正解は、{qq['answer']}でした！")
    return L


def tts(ep, workdir):
    import edge_tts, edge_tts.communicate as cm
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca): cm._SSL_CTX = cm.SSL_CTX = ssl.create_default_context(cafile=ca)
    vo = os.path.join(workdir, "vo"); os.makedirs(vo, exist_ok=True)
    L = lines(ep); meta = os.path.join(vo, "lines.json")
    if os.path.exists(meta) and json.load(open(meta)) == L and all(os.path.exists(f"{vo}/{k}.wav") for k in L): return vo
    async def one(k, s):
        for i in range(4):
            try: return await edge_tts.Communicate(s, "ja-JP-NanamiNeural", rate="+5%").save(f"{vo}/{k}.mp3")
            except Exception:
                if i == 3: raise
                await asyncio.sleep(2)
    async def main():
        for k, s in L.items(): await one(k, s)
    asyncio.run(main())
    for k in L:
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f"{vo}/{k}.mp3", "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                        "-ar", str(SR), "-ac", "1", f"{vo}/{k}.wav"], check=True, stdin=subprocess.DEVNULL)
    json.dump(L, open(meta, "w"), ensure_ascii=False)
    return vo


def audio(ep, path, vo):
    segs = timeline(ep); total = sum(s[2] for s in segs); n = int(SR * total)
    out = np.zeros(n); voice = np.zeros(n)
    def wav(k):
        with wave.open(f"{vo}/{k}.wav") as w: return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768.0
    def put(buf, sig, at, g=1.0):
        s = int(at * SR); e = min(n, s + len(sig)); buf[s:e] += sig[:e - s] * g
    def tone(f, dur, dec, g):
        x = np.arange(int(dur * SR)) / SR; return np.sin(2 * np.pi * f * x) * np.exp(-x * dec) * g
    t = 0.0
    for kind, i, dur in segs:
        if kind == "title": put(voice, wav("title"), t + 0.4)
        if kind == "card": put(voice, wav(f"c{i+1}"), t + 0.3); put(out, tone(880, 0.5, 6, 0.18), t + 0.05)
        if kind == "q":
            for k in (T_CHANGE - 3, T_CHANGE - 2, T_CHANGE - 1): put(out, tone(2400, 0.06, 80, 0.2), t + k)
            put(out, tone(1318.5, 1.0, 4, 0.25) + np.pad(tone(1760, 0.9, 4, 0.2), (int(0.1 * SR), 0))[:int(1.0 * SR)], t + T_CHANGE)
            put(voice, wav(f"a{i+1}"), t + T_CHANGE + 0.5)
        if kind == "end": put(voice, wav("end"), t + 0.5)
        t += dur
    music = bgm(n, seed=ep.get("seed", 3), bpm=96) * 0.35
    m = np.convolve((np.abs(voice) > 0.01).astype(float), np.ones(6000) / 6000, mode="same")
    mix = music * (1 - 0.55 * np.clip(m * 4, 0, 1))[:, None] + (out + voice * 1.15)[:, None]
    mix *= np.clip((total - np.arange(n) / SR) / 1.5, 0, 1)[:, None]
    pcm = (np.tanh(mix * 1.2) * 0.88 * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    return total


def preview(ep, name):
    Ps = prep(ep); rows = []
    for i, P in enumerate(Ps, 1):
        b = Image.fromarray(P["before"].astype("uint8")); a = Image.fromarray((P["before"] * (1 - P["M"]) + P["after"] * P["M"]).astype("uint8"))
        mk = Image.fromarray((P["M"][..., 0] * 255).astype("uint8")).convert("RGB")
        row = Image.new("RGB", (1500, 360), "white"); d = ImageDraw.Draw(row)
        for k, im in enumerate((b, a, mk)):
            im = im.copy(); im.thumbnail((490, 330)); row.paste(im, (k * 500, 0))
        d.text((6, 336), f"Q{i} {P['q']['answer']}  area={P['area']*100:.1f}%  bbox={P['bbox']}", fill="black", font=font(20))
        rows.append(row)
    sh = Image.new("RGB", (1500, 360 * len(rows)), "white")
    for k, r in enumerate(rows): sh.paste(r, (0, k * 360))
    p = os.path.join(OUT_DIR, name + "_preview.jpg"); sh.save(p, quality=85); print("preview:", p)
    for i, P in enumerate(Ps, 1):
        if not (0.002 < P["area"] < 0.15): raise SystemExit(f"Q{i}: 変わる範囲が小さすぎ/大きすぎ ({P['area']*100:.2f}%)")


def render(ep, name):
    Ps = prep(ep); n = len(Ps)
    workdir = os.path.join(CACHE, "aha_" + name); os.makedirs(workdir, exist_ok=True)
    vo = tts(ep, workdir); wa = os.path.join(workdir, "audio.wav"); total = audio(ep, wa, vo)
    out = os.path.join(OUT_DIR, name + ".mp4")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                          "-i", "-", "-i", wa, "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "12M", "-bufsize", "24M", "-pix_fmt", "yuv420p",
                          "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for kind, i, dur in timeline(ep):
        nf = int(round(dur * FPS))
        if kind in ("title", "card", "end"):
            fr = (title_frame(ep) if kind == "title" else card_frame(i + 1, n) if kind == "card" else end_frame(ep)).tobytes()
            for _ in range(nf): p.stdin.write(fr)
            continue
        last_key, buf = None, None
        for f in range(nf):
            t = f / FPS
            key = round(t * 10) if t < T_CHANGE else ("r", int((t - T_CHANGE) * 1.6) % 2)   # 変化中は0.1秒ごと
            if key != last_key: buf = q_frame(Ps[i], i + 1, n, t).tobytes(); last_key = key
            p.stdin.write(buf)
    p.stdin.close(); p.wait()
    print("video:", out, f"{total:.1f}s")


if __name__ == "__main__":
    path = sys.argv[1]; mode = sys.argv[2] if len(sys.argv) > 2 else "render"
    ep = json.load(open(path)); name = os.path.splitext(os.path.basename(path))[0]
    os.makedirs(OUT_DIR, exist_ok=True)
    preview(ep, name) if mode == "preview" else render(ep, name)
