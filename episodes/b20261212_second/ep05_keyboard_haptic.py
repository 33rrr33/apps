# 12/16 お試し：本物の手持ちiPhone映像フック（HOOK_STYLE="hand"）＋電池系 約12秒1ネタ
# 設定→サウンドと触覚→キーボードのフィードバック→「触覚」をオフ
# 根拠：Apple公式 support.apple.com/ja-jp/102463（2026-12-13取得）原文
#   「設定アプリで「サウンドと触覚」をタップします。」「「キーボードのフィードバック」をタップします。」「「触覚」のオン／オフを切り替えます。」
#   「キーボードの触覚をオンにする (振動させる) と、iPhone のバッテリーの持続時間に影響する場合があります。」
#   言い過ぎない：「〇％減る」「すごく減る」とは言わない。「影響する場合あり」まで
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "文字を打つたびブルッとする人、電池が… #Shorts"
NUM, SLUG = 5, "keyboard_haptic"
NEXT = "次も電池の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "12秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め",
        "topic_kind": "電池", "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK_STYLE = ""  # 12/15夜：ユーザー返事なし→PLAYBOOKどおり従来型で予約（手持ち版は commit e13154a）
HOOK = "打つたびブルッ…\n{電池}に影響あり！"
HOOK_SPOKEN = "文字を打つたびブルッとする人、電池に影響するかも！"
TELOPS = [("b1", "設定 →\n[サウンドと触覚]"), ("b2", "[キーボードの\nフィードバック]"), ("b3", "[触覚]をオフ")]
ACTIONS = [("b1", "b2", "設定アプリを開く"), ("b2", "b3", "下の方にある"), ("b3", "cta", "Apple公式に書いてある")]
BODY = [
    ("b1", "設定のサウンドと触覚から、", 0.05),
    ("b2", "キーボードのフィードバックを開いて、", 0.05),
    ("b3", "触覚をオフ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オンだった人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="オンだった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def batt(ps, x, y, lvl, s=1.0):
    d = ImageDraw.Draw(ps)
    w, h = 120 * s, 56 * s
    d.rounded_rectangle((x - w / 2, y - h / 2, x + w / 2, y + h / 2), int(10 * s), outline=INK, width=int(5 * s), fill=WHITE)
    d.rectangle((x + w / 2, y - h / 6, x + w / 2 + 10 * s, y + h / 6), fill=INK)
    d.rectangle((x - w / 2 + 8 * s, y - h / 2 + 8 * s, x - w / 2 + 8 * s + (w - 16 * s) * lvl, y + h / 2 - 8 * s), fill=RED)

def keys(ps, y, t):
    # 小さなキーボード＋振動の波線（打つたびブルッ）
    d = ImageDraw.Draw(ps)
    for r, n in enumerate((10, 9, 7)):
        kw = 25
        x0 = BW / 2 - n * (kw + 4) / 2
        for i in range(n):
            x = x0 + i * (kw + 4)
            hit = (int(t * 6) % 9 == i and r == 1)
            d.rounded_rectangle((x, y + r * 40, x + kw, y + r * 40 + 34), 6, fill=(255, 220, 90) if hit else WHITE, outline=(180, 180, 190))
    sh = 3 if int(t * 12) % 2 else -3
    for k in (0, 1, 2):
        for sx in (1, -1):
            cx = BW / 2 + sx * (148 + k * 12)
            d.arc((cx - 14 + sh, y + 20 - 30 - k * 8, cx + 14 + sh, y + 20 + 30 + k * 8), 300 if sx > 0 else 120, 60 if sx > 0 else 240, fill=RED, width=5)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (245, 245, 250))
    keys(ps, 140, t)
    txt(ps, (BW / 2, 290), "打つたびブルッ…", 24, RED, anchor="mm")
    batt(ps, BW / 2, 370, 0.15, 1.2)
    d.ellipse((BW / 2 - 115, 320, BW / 2 + 115, 422), outline=RED, width=8)
    pill(ps, "この振動、電池に影響する場合あり", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    txt(ps, (40, y + 27 if not sub else y + 20), label, 16, INK, bold=hi, anchor="lm")
    if sub: txt(ps, (40, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "設定", 20, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.7
        for i, lab in enumerate(["通知", "サウンドと触覚", "集中モード", "スクリーンタイム"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "サウンドと触覚" and hi))
        if not hi: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
        if a["b1"] + 0.35 <= t < a["b1"] + 0.75: finger(ps, BW / 2, 209)
        pill(ps, "「サウンドと触覚」", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "サウンドと触覚", 18, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.8
        for i, lab in enumerate(["着信音", "テキストトーン", "キーボードのフィードバック", "ロック時の音"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "キーボードのフィードバック" and hi))
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b2"] + 0.4 <= t < a["b2"] + 0.85: finger(ps, BW / 2, 271)
        pill(ps, "「キーボードのフィードバック」", (10, 132, 255))
        return ps
    off = t >= a["b3"] + 0.6
    txt(ps, (BW / 2, 84), "キーボードのフィードバック", 18, WHITE, anchor="mm")
    row(ps, 120, "サウンド", on=True)
    row(ps, 182, "触覚", on=not off, hi=off)
    if not off: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
    if a["b3"] + 0.25 <= t < a["b3"] + 0.65: finger(ps, BW - 60, 209)
    if off:
        rr(ps, (30, 290, BW - 30, 430), 20, (245, 245, 250))
        txt(ps, (BW / 2, 330), "Apple公式", 16, GRAY, anchor="mm")
        txt(ps, (BW / 2, 368), "オンにすると", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 400), "電池の持ちに影響する場合あり", 18, RED, anchor="mm")
        pill(ps, "オフでブルッが止まる", (52, 199, 89))
    else:
        pill(ps, "「触覚」をオフ", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.7), ("click", a["b2"] + 0.8), ("click", a["b3"] + 0.6), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.9, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
