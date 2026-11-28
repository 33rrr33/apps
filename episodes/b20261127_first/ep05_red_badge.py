# 12/01 06:00 13秒1ネタ（危険サイン型・plan w11）設定アプリの赤い①＝アップデート待ち→自動アップデートをオン（画面録画風・損失回避）
# 11/25ルール：指示語なし（「設定アプリに赤い①」と具体的に）＋冒頭は主役（赤い①の付いた設定アイコン）を超拡大＋赤丸
# 根拠：設定→一般→ソフトウェアアップデート。アップデートにはセキュリティの修正が含まれる。「自動アップデート」→iOSアップデートをダウンロード／インストールをオン
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261127_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=15)
TITLE = "設定アプリに赤い①が付いたままの人へ… #Shorts"
NUM, SLUG = 5, "red_badge"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "設定アプリに\n{赤い①}付いたまま？"
HOOK_SPOKEN = "設定アプリに、赤い1が付いたままの人！"
TELOPS = [("b1", "{アップデート待ち}の\nサイン"), ("b2", "セキュリティの\n{修正}が入ってない"),
          ("b3", "[自動アップデート]を\nオンにしておく")]
ACTIONS = [("b1", "b2", "一般 → ソフトウェアアップデート"), ("b2", "b3", "放置すると守りが古いまま"),
           ("b3", "cta", "寝てる間に更新してくれる")]
BODY = [
    ("b1", "それは、アップデート待ちのサイン。", 0.1),
    ("b2", "放置すると、セキュリティの修正が入りません。", 0.1),
    ("b3", "自動アップデートを、オンにしておこう！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("付いてた人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="付いてた人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def gear_icon(ps, x, y, s):
    d = ImageDraw.Draw(ps)
    rr(ps, (x, y, x + s, y + s), int(s * 0.22), (142, 142, 147))
    cx, cy, r = x + s / 2, y + s / 2, s * 0.3
    import math
    for k in range(8):
        ang = k * math.pi / 4
        d.line((cx + math.cos(ang) * r * 0.6, cy + math.sin(ang) * r * 0.6, cx + math.cos(ang) * r * 1.25, cy + math.sin(ang) * r * 1.25), fill=(230, 230, 235), width=max(3, int(s * 0.07)))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(230, 230, 235))
    d.ellipse((cx - r * 0.45, cy - r * 0.45, cx + r * 0.45, cy + r * 0.45), fill=(142, 142, 147))

def badge(ps, cx, cy, r):
    d = ImageDraw.Draw(ps)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 59, 48))
    txt(ps, (cx, cy), "1", int(r * 1.2), WHITE, anchor="mm")

def zoom(t, T):
    ps = grad(BW, BH, (40, 70, 140), (140, 80, 160))
    d = ImageDraw.Draw(ps)
    gear_icon(ps, BW / 2 - 90, 130, 180)
    badge(ps, BW / 2 + 85, 140, 38)
    d.ellipse((BW / 2 + 85 - 64, 140 - 64, BW / 2 + 85 + 64, 140 + 64), outline=(255, 59, 48), width=7)
    txt(ps, (BW / 2, 345), "設定", 30, WHITE, anchor="mm")
    rr(ps, (30, 380, BW - 30, 436), 14, (20, 20, 26))
    txt(ps, (BW / 2, 408), "ずっと付いたまま…", 20, WHITE, anchor="mm")
    pill(ps, "放置するとセキュリティが古いまま", (255, 59, 48))
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    if t < a["b3"]:
        txt(ps, (24, 124), "‹ 一般", 18, BLUE, bold=False, anchor="lm")
        txt(ps, (24, 162), "ソフトウェアアップデート", 24, INK, anchor="lm")
        rr(ps, (16, 186, BW - 16, 330), 14, WHITE)
        txt(ps, (34, 216), "iOS 27.2", 20, INK, anchor="lm")
        txt(ps, (34, 246), "このアップデートには重要な", 14, INK, bold=False, anchor="lm")
        txt(ps, (34, 268), "セキュリティの修正が含まれます", 14, (255, 59, 48) if t >= a["b2"] else INK, anchor="lm")
        rr(ps, (34, 286, 220, 318), 16, BLUE)
        txt(ps, (127, 302), "今すぐアップデート", 14, WHITE, anchor="mm")
        rr(ps, (16, 346, BW - 16, 400), 14, WHITE)
        txt(ps, (34, 373), "自動アップデート", 17, INK, anchor="lm")
        txt(ps, (BW - 34, 373), "オフ ›", 15, (255, 59, 48), anchor="rm")
        pill(ps, "一般 → ソフトウェアアップデート", (10, 132, 255)) if t < a["b2"] else pill(ps, "放置＝守りが古いまま…", (255, 59, 48))
        return ps
    on_at = a["b3"] + 1.0
    txt(ps, (24, 124), "‹ 戻る", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), "自動アップデート", 26, INK, anchor="lm")
    for i, lab in enumerate(["iOSアップデートをダウンロード", "iOSアップデートをインストール"]):
        y = 190 + i * 64
        rr(ps, (16, y, BW - 16, y + 56), 12, (255, 236, 150) if t >= on_at - 0.3 + 0.4 * i else WHITE)
        txt(ps, (34, y + 28), lab, 16, INK, anchor="lm")
        toggle(ps, BW - 86, y + 8, t >= on_at + 0.4 * i)
        at = on_at + 0.4 * i
        if at - 0.3 <= t < at + 0.1: finger(ps, BW - 60, y + 28)
    if t < on_at + 0.5: pill(ps, "両方オンに", (10, 132, 255))
    else: pill(ps, "寝てる間に自動で更新！", (52, 199, 89))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("ding", a["b2"]), ("click", a["b3"] + 1.0), ("click", a["b3"] + 1.4)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.6, a["b3"] + 0.6, a["b3"] + 1.8, a["cta"] + 0.6]
