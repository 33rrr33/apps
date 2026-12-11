# 12/14 12:00 13秒1ネタ（プライバシー・トラッキング／plan y8。守り系HIT（パスコード・電話・最後の位置情報）の続き）
# 設定→プライバシーとセキュリティ→トラッキング。許可済みのアプリを個別にオフ、上の「アプリからのトラッキング要求を許可」もオフ
# 根拠（Apple公式 102420 12/12 原文確認）：「プライバシーとセキュリティ」→「トラッキング」／「アプリからのトラッキング要求を許可」がオフだと
#   アプリでメッセージが表示されなくなる／個々のアプリはタップしてオン/オフ
#   言い過ぎない：上のスイッチで既存の許可が消えるとは言わない（公式に記載なし）→ 既に許可したアプリは個別にオフ、と見せる
#   紛失モード（紛失としてマーク）は公式文言を原文で確認できず見送り
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "アプリに行動を追跡されたままの人、今すぐ確認… #Shorts"
NUM, SLUG = 3, "tracking"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "アプリに行動を\n{追跡}されてない？"
HOOK_SPOKEN = "アプリに行動を、追跡されてない？"
TELOPS = [("b1", "設定 → プライバシーと\nセキュリティ → [トラッキング]"), ("b2", "許可したアプリを\n{オフ}に"),
          ("b3", "上のスイッチもオフで\n{もう聞かれない}")]
ACTIONS = [("b1", "b2", "「トラッキング」を開く"), ("b2", "b3", "1つずつタップでオフ"),
           ("b3", "cta", "要求を許可をオフ")]
BODY = [
    ("b1", "設定のプライバシーとセキュリティから、トラッキングを開いて、", 0.1),
    ("b2", "許可しているアプリをオフ。", 0.1),
    ("b3", "上のスイッチもオフで、もう聞かれません！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オンのアプリあった人は", WHITE, 92), ("コメントで教えて！", YEL, 100)], spoken="オンのアプリがあった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def eye(ps, x, y, s=1.0, col=RED):
    d = ImageDraw.Draw(ps)
    d.ellipse((x - 60 * s, y - 30 * s, x + 60 * s, y + 30 * s), outline=col, width=int(7 * s))
    d.ellipse((x - 20 * s, y - 20 * s, x + 20 * s, y + 20 * s), fill=col)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, BW - 40, 420), 28, (245, 245, 250))
    for i, (x, y) in enumerate([(110, 190), (200, 170), (290, 190)]):
        rr(ps, (x - 30, y - 30, x + 30, y + 30), 14, [(10, 132, 255), (255, 159, 10), (48, 209, 88)][i])
    txt(ps, (BW / 2, 255), "見られてる？", 24, RED, anchor="mm")
    eye(ps, BW / 2, 335, 1.3)
    d.ellipse((BW / 2 - 115, 280, BW / 2 + 115, 395), outline=RED, width=8)
    pill(ps, "アプリに行動を追跡されてる？", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None, icon=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    lx = 40
    if icon:
        rr(ps, (36, y + 12, 66, y + 42), 8, icon); lx = 78
    txt(ps, (lx, y + 27 if not sub else y + 20), label, 15, INK, bold=hi, anchor="lm")
    if sub: txt(ps, (lx, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

APPS = [("ショッピングA", (255, 159, 10)), ("ゲームB", (175, 82, 222)), ("ニュースC", (10, 132, 255))]

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "設定 ＞ プライバシーとセキュリティ", 17, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.8
        for i, lab in enumerate(["位置情報サービス", "トラッキング", "連絡先", "カレンダー", "写真"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "トラッキング" and hi))
        if not hi: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
        if a["b1"] + 0.4 <= t < a["b1"] + 0.85: finger(ps, BW / 2, 209)
        pill(ps, "「トラッキング」をタップ", (10, 132, 255))
        return ps
    master_on = t < a["b3"] + 0.7
    n_off = 0 if t < a["b2"] else min(3, int((t - a["b2"] - 0.3) / 0.45) + 1) if t >= a["b2"] + 0.3 else 0
    txt(ps, (BW / 2, 84), "トラッキング", 18, WHITE, anchor="mm")
    row(ps, 120, "アプリからのトラッキング要求を許可", on=master_on, hi=(not master_on))
    for i, (lab, col) in enumerate(APPS):
        row(ps, 196 + i * 62, lab, on=(i >= n_off), icon=col)
    if t < a["b3"]:
        d.ellipse((10, 184, BW - 10, 384), outline=RED, width=5)
        pill(ps, "許可したアプリを1つずつオフ", RED)
        return ps
    if master_on:
        d.ellipse((10, 108, BW - 10, 186), outline=RED, width=5)
        if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 60, 147)
        pill(ps, "「アプリからのトラッキング要求を許可」", (10, 132, 255))
    else:
        pill(ps, "もう許可を聞かれない！", (52, 199, 89))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.8), ("pop", a["b2"]), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
