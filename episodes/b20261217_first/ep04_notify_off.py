# 12/20 12:00 13秒1ネタ（電池／12/16 キーボード触覚 936回の別の切り口）
# 根拠：Apple公式 apple.com/jp/batteries/maximizing-performance/（バッテリー駆動時間を延ばすページ、2026-12-18取得）原文
#   「アプリケーションからの通知によってディスプレイが頻繁にスリープ解除される場合は、「設定」>「通知」でプッシュ通知を止めることができます。
#    通知を止めたいアプリケーションをタップして、「通知を許可」をオフにしてください。」
#   言い過ぎない：「〇%長持ち」とは言わない。「Appleの電池のページに載ってる」まで
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261217_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=25)
TITLE = "通知で画面が何度も光る人、電池が… #Shorts"
NUM, SLUG = 4, "notify_off"
NEXT = "次も電池の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "電池",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "通知で画面が光る人\n{いらない通知}は切って！"
HOOK_SPOKEN = "通知で画面が何度も光る人、いらない通知は切って！"
TELOPS = [("b1", "設定 →\n[通知]"), ("b2", "止めたい{アプリ}を\nタップ"), ("b3", "[通知を許可]を\nオフ")]
ACTIONS = [("b1", "b2", "設定アプリを開く"), ("b2", "b3", "いらないアプリだけ"), ("b3", "cta", "Apple公式の電池のページに載ってる")]
BODY = [
    ("b1", "設定の通知から、", 0.05),
    ("b2", "止めたいアプリを選んで、", 0.05),
    ("b3", "通知を許可をオフ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("通知多い人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="通知が多い人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
GREEN = (52, 199, 89)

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

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (40, 40, 50))
    n = 1 + int(t * 4) % 3
    for i in range(n):
        y = 130 + i * 58
        rr(ps, (50, y, BW - 50, y + 48), 14, (235, 235, 240))
        txt(ps, (66, y + 24), ["アプリA：セール中！", "アプリB：新着のお知らせ", "アプリC：ポイント付与"][i], 15, INK, anchor="lm")
    txt(ps, (BW / 2, 330), "そのたび画面が光る…", 20, (255, 140, 130), anchor="mm")
    batt(ps, BW / 2, 395, 0.2, 0.9)
    pill(ps, "いらない通知は切ろう", RED)
    return ps

def row(ps, y, label, on=None, hi=False, val=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    txt(ps, (40, y + 27), label, 16, INK, bold=hi, anchor="lm")
    if val: txt(ps, (BW - 40, y + 27), val, 14, GRAY, bold=False, anchor="rm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "設定", 20, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.7
        for i, lab in enumerate(["一般", "通知", "サウンドと触覚", "集中モード"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "通知" and hi), val="＞")
        if not hi: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
        if a["b1"] + 0.35 <= t < a["b1"] + 0.75: finger(ps, BW / 2, 209)
        pill(ps, "「通知」", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "通知", 20, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.7
        for i, lab in enumerate(["アプリA", "アプリB", "アプリC", "メッセージ"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "アプリA" and hi), val="＞")
        if not hi: d.ellipse((10, 108, BW - 10, 186), outline=RED, width=5)
        if a["b2"] + 0.35 <= t < a["b2"] + 0.75: finger(ps, BW / 2, 147)
        pill(ps, "止めたいアプリをタップ", (10, 132, 255))
        return ps
    off = t >= a["b3"] + 0.6
    txt(ps, (BW / 2, 84), "アプリA", 20, WHITE, anchor="mm")
    row(ps, 120, "通知を許可", on=not off, hi=off)
    if not off: d.ellipse((10, 108, BW - 10, 186), outline=RED, width=5)
    if a["b3"] + 0.2 <= t < a["b3"] + 0.65: finger(ps, BW - 60, 147)
    if off:
        rr(ps, (30, 220, BW - 30, 380), 20, (245, 245, 250))
        txt(ps, (BW / 2, 252), "Apple公式", 16, GRAY, anchor="mm")
        txt(ps, (BW / 2, 290), "バッテリーのページに", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 322), "「通知を許可」をオフ", 18, GREEN, anchor="mm")
        txt(ps, (BW / 2, 354), "と書いてある", 18, INK, anchor="mm")
        pill(ps, "いらないアプリだけでOK", GREEN)
    else:
        pill(ps, "「通知を許可」をオフ", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.7), ("click", a["b2"] + 0.7), ("click", a["b3"] + 0.6), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 0.6, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.9, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
