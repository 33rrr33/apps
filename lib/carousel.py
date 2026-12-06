"""Instagram用のスライド（カルーセル）画像をエピソードから作る。
使い方: python3 lib/carousel.py episodes/.../epXX.py out/X.meta.json
出力: out/<name>_slide1.jpg ... と out/<name>_slides.png（確認用の一覧）
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shortlib as S
from PIL import Image, ImageDraw, ImageFilter

SW, SH = 1080, 1350
BG0, BG1 = (24, 30, 52), (10, 10, 18)


def base():
    return S.grad(SW, SH, BG0, BG1).convert("RGBA")


def headline(c, s, cy, size=96):
    tl = Image.new("RGBA", (SW, 420), (0, 0, 0, 0))
    S.big_text(tl, s, 210, max_size=size, maxw=960)
    c.alpha_composite(tl, (0, int(cy - 210)))


def phone(c, scr, crop, top, maxh):
    scr = scr.crop(crop)
    k = min(maxh / scr.height, 840 / scr.width)
    scr = scr.resize((int(scr.width * k), int(scr.height * k)), Image.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
    x = (SW - scr.width) // 2
    m = Image.new("L", scr.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, scr.width - 1, scr.height - 1), 40, fill=255)
    S.rra(c, (x - 14, top - 14, x + scr.width + 14, top + scr.height + 14), 52, (60, 64, 84, 255))
    c.paste(scr.convert("RGBA"), (x, top), m)


def footer(c, i, n):
    for k in range(n):
        x = SW / 2 + (k - (n - 1) / 2) * 30
        d = ImageDraw.Draw(c)
        d.ellipse((x - 7, 1300 - 7, x + 7, 1300 + 7), fill=(255, 214, 10) if k == i else (90, 90, 110))
    if i < n - 1:
        S.txt(c, (SW - 50, 1300), "スワイプ →", 30, (200, 200, 215), anchor="rm")


def steps_from(desc):
    m = re.search(r"▼やり方\n━+\n(.+?)\n\n", desc, re.S)
    return [l.strip() for l in m.group(1).split("\n")] if m else []


def main():
    ep_path, meta_path = sys.argv[1], sys.argv[2]
    ep = S.load_episode(ep_path)
    S.TOTAL = getattr(ep, "DURATION", S.TOTAL)
    name = S.out_name(ep)
    durs = S.load_durs(ep, os.path.join(S.CACHE, name))
    T = S.build_timeline(ep, durs)
    meta = json.load(open(meta_path))
    crop = getattr(ep, "SLIDE_CROP", (0, 56, 400, 480))        # 画面の上側（主役がある範囲）を大きく見せる
    cover_crop = getattr(ep, "SLIDE_COVER_CROP", (0, 56, 400, 600))
    cues = [S.cue_t(T, c) for c, _ in ep.TELOPS] + [T.cta]
    slides = []

    # 1) 表紙：フック＋超拡大の画面
    c = base()
    headline(c, ep.HOOK, 220, 120)
    phone(c, ep.SCREEN(0.05, T), cover_crop, 420, 840)
    slides.append(c)
    # 2..) テロップごと：見出し＋その場面（区間の後半＝ハイライト後）
    for i, (cue, s) in enumerate(ep.TELOPS):
        t = cues[i] + (cues[i + 1] - cues[i]) * 0.75
        c = base()
        headline(c, s, 200, 96)
        phone(c, ep.SCREEN(t, T), crop, 420, 840)
        slides.append(c)
    # 最後）手順まとめ＋保存/フォロー
    c = base()
    S.txt(c, (SW / 2, 120), "やり方まとめ", 72, (255, 214, 10), anchor="mm")
    y = 240
    for line in steps_from(meta.get("description", "")):
        for w in S.wrap(line, S.font(50), 940):
            S.txt(c, (70, y), w, 50, S.WHITE, anchor="la"); y += 76
        y += 18
    S.rra(c, (70, 1010, SW - 70, 1210), 40, (255, 214, 10, 255))
    S.txt(c, (SW / 2, 1075), "保存して、あとで設定しよう", 52, S.INK, anchor="mm")
    S.txt(c, (SW / 2, 1150), "フォローで毎日1つ、iPhoneの損しない設定", 34, S.INK, bold=False, anchor="mm")
    slides.append(c)

    n = len(slides)
    paths = []
    for i, c in enumerate(slides):
        footer(c, i, n)
        p = os.path.join(S.OUT_DIR, f"{name}_slide{i + 1}.jpg")
        c.convert("RGB").save(p, quality=92)
        paths.append(p)
    sheet = Image.new("RGB", (360 * n, 450))
    for i, c in enumerate(slides):
        sheet.paste(c.convert("RGB").resize((360, 450)), (i * 360, 0))
    sp = os.path.join(S.OUT_DIR, f"{name}_slides.png")
    sheet.save(sp)
    print(json.dumps({"slides": paths, "sheet": sp}, ensure_ascii=False))


if __name__ == "__main__":
    main()
