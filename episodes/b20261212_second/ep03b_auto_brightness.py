# 12/14 12:00 差し替え版 13秒1ネタ（電池／11月に当たった「毎日使う損」系へ戻す。12/13ユーザー判断）
# 設定→アクセシビリティ→画面表示とテキストサイズ→いちばん下「明るさの自動調節」をオン
# 根拠：Apple公式 iPhoneユーザガイド iph60ba71065（アクセシビリティ→画面表示とテキストサイズ→明るさの自動調節）
#   apple.com/jp/batteries/maximizing-performance 原文「画面の明るさを落とすか、明るさの自動調節をオンにすると、バッテリー駆動時間を延ばすことができます。」
#   言い過ぎない：「〇時間伸びる」とは言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "画面の明るさを自分で変えてる人、電池が… #Shorts"
NUM, SLUG = 3, "auto_brightness"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "電池",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "この設定オフだと\n{電池}が減りやすい！"
HOOK_SPOKEN = "この設定がオフだと、電池が減りやすい！"
TELOPS = [("b1", "設定 → [アクセシビリティ] →\n画面表示とテキストサイズ"), ("b2", "いちばん下の\n[明るさの自動調節]"),
          ("b3", "オンで\n{電池が長持ち}")]
ACTIONS = [("b1", "b2", "「画面表示と明るさ」じゃない"), ("b2", "b3", "いちばん下までスクロール"),
           ("b3", "cta", "Apple公式もおすすめ")]
BODY = [
    ("b1", "設定のアクセシビリティから、画面表示とテキストサイズを開いて、", 0.1),
    ("b2", "いちばん下の、明るさの自動調節を、", 0.1),
    ("b3", "オンにすると、電池が長持ち！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オフだった人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="オフだった人はコメントで！",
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

def sun(ps, x, y, s=1.0, col=(255, 200, 0)):
    import math
    d = ImageDraw.Draw(ps)
    r = 26 * s
    d.ellipse((x - r, y - r, x + r, y + r), fill=col)
    for i in range(8):
        a = math.radians(i * 45)
        d.line((x + math.cos(a) * r * 1.4, y + math.sin(a) * r * 1.4, x + math.cos(a) * r * 2.0, y + math.sin(a) * r * 2.0), fill=col, width=int(6 * s))

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, BW - 40, 420), 28, (245, 245, 250))
    sun(ps, BW / 2, 185, 1.0)
    txt(ps, (BW / 2, 278), "減りが早い…", 22, RED, anchor="mm")
    batt(ps, BW / 2, 355, 0.12, 1.2)
    d.ellipse((BW / 2 - 115, 305, BW / 2 + 115, 408), outline=RED, width=8)
    pill(ps, "この設定オフだと電池が減りやすい", RED)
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
        txt(ps, (BW / 2, 84), "設定 ＞ アクセシビリティ", 18, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.8
        for i, lab in enumerate(["VoiceOver", "ズーム", "画面表示とテキストサイズ", "動作", "読み上げコンテンツ"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "画面表示とテキストサイズ" and hi))
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b1"] + 0.4 <= t < a["b1"] + 0.85: finger(ps, BW / 2, 271)
        pill(ps, "「画面表示とテキストサイズ」", (10, 132, 255))
        return ps
    on = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "画面表示とテキストサイズ", 18, WHITE, anchor="mm")
    off = int(min(1.0, max(0.0, (t - a["b2"]) / 0.6)) * 1.0)
    row(ps, 120, "透明度を下げる", on=False)
    row(ps, 182, "コントラストを上げる", on=False)
    row(ps, 244, "ホワイトポイントを下げる", on=False)
    row(ps, 320, "明るさの自動調節", on=on, hi=on)
    if not on: d.ellipse((10, 308, BW - 10, 386), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 60, 347)
    if t < a["b3"]: pill(ps, "いちばん下までスクロール", (10, 132, 255))
    elif on: pill(ps, "オンで電池が長持ち！", (52, 199, 89))
    else: pill(ps, "「明るさの自動調節」をオン", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.8), ("pop", a["b2"]), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
