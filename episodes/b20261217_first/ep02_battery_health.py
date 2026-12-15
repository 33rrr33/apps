# 12/18 12:00 13秒1ネタ（電池）
# 根拠：Apple公式 support.apple.com/ja-jp/101575（2026-12-16取得）原文
#   「設定アプリを開いて「バッテリー」をタップします。」「「バッテリーの状態」をタップします。」
#   「iPhone 6以降のiOSには、バッテリーの状態を表示し、バッテリーの交換が必要な場合はそれを推奨する機能が追加されています。」
#   「バッテリーの最大容量は、新品時と比較したバッテリー容量の基準です。」
#   言い過ぎない：「〇%なら交換」とは言わない（80%は“設計上の目安”で条件付き）。交換推奨が出る、まで
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261217_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=25)
TITLE = "電池がすぐ減る人、交換どきか分かる… #Shorts"
NUM, SLUG = 2, "battery_health"
NEXT = "次も電池の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "電池",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "電池がすぐ減る人\n{最大容量}見て！"
HOOK_SPOKEN = "電池がすぐ減る人、最大容量を見て！"
TELOPS = [("b1", "設定 →\n[バッテリー]"), ("b2", "[バッテリーの状態]"), ("b3", "最大容量＝\n{新品と比べた容量}")]
ACTIONS = [("b1", "b2", "設定アプリを開く"), ("b2", "b3", "タップするだけ"), ("b3", "cta", "Apple公式に書いてある")]
BODY = [
    ("b1", "設定のバッテリーから、", 0.05),
    ("b2", "バッテリーの状態を開くと、", 0.05),
    ("b3", "新品と比べた容量が分かります！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("あなたは何％？", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="何パーセントだったかコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
GREEN = (52, 199, 89)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def batt(ps, x, y, lvl, s=1.0, col=RED):
    d = ImageDraw.Draw(ps)
    w, h = 120 * s, 56 * s
    d.rounded_rectangle((x - w / 2, y - h / 2, x + w / 2, y + h / 2), int(10 * s), outline=INK, width=int(5 * s), fill=WHITE)
    d.rectangle((x + w / 2, y - h / 6, x + w / 2 + 10 * s, y + h / 6), fill=INK)
    d.rectangle((x - w / 2 + 8 * s, y - h / 2 + 8 * s, x - w / 2 + 8 * s + (w - 16 * s) * lvl, y + h / 2 - 8 * s), fill=col)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (245, 245, 250))
    txt(ps, (BW / 2, 160), "最大容量", 24, INK, anchor="mm")
    txt(ps, (BW / 2, 235), "??%", 64, RED, anchor="mm")
    d.ellipse((BW / 2 - 105, 180, BW / 2 + 105, 290), outline=RED, width=8)
    batt(ps, BW / 2, 370, 0.3, 1.1)
    pill(ps, "交換どきか、ここで分かる", RED)
    return ps

def row(ps, y, label, hi=False, val=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    txt(ps, (40, y + 27), label, 16, INK, bold=hi, anchor="lm")
    if val: txt(ps, (BW - 40, y + 27), val, 14, GRAY, bold=False, anchor="rm")

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "設定", 20, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.7
        for i, lab in enumerate(["一般", "画面表示と明るさ", "バッテリー", "プライバシーとセキュリティ"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "バッテリー" and hi))
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b1"] + 0.35 <= t < a["b1"] + 0.75: finger(ps, BW / 2, 271)
        pill(ps, "「バッテリー」", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "バッテリー", 18, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.7
        row(ps, 120, "バッテリー残量(%)")
        row(ps, 182, "低電力モード")
        row(ps, 244, "バッテリーの状態", hi=hi, val="＞")
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b2"] + 0.35 <= t < a["b2"] + 0.75: finger(ps, BW / 2, 271)
        pill(ps, "「バッテリーの状態」", (10, 132, 255))
        return ps
    txt(ps, (BW / 2, 84), "バッテリーの状態", 18, WHITE, anchor="mm")
    p = min(1.0, max(0.0, (t - a["b3"]) / 0.6))
    rr(ps, (24, 120, BW - 24, 214), 14, (245, 245, 250))
    txt(ps, (44, 150), "最大容量", 18, INK, anchor="lm")
    txt(ps, (BW - 44, 150), "◯◯%", 26, GREEN if p >= 1 else INK, anchor="rm")
    txt(ps, (44, 190), "新品時と比較した容量の基準", 13, GRAY, bold=False, anchor="lm")
    d.ellipse((10, 110, BW - 10, 224), outline=RED, width=5)
    if p >= 1:
        rr(ps, (30, 250, BW - 30, 400), 20, (245, 245, 250))
        txt(ps, (BW / 2, 280), "Apple公式", 16, GRAY, anchor="mm")
        txt(ps, (BW / 2, 320), "交換が必要な場合は", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 352), "それを推奨してくれる", 18, RED, anchor="mm")
        pill(ps, "まず数字を見てみよう", GREEN)
    else:
        pill(ps, "「最大容量」を見る", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.7), ("click", a["b2"] + 0.7), ("pop", a["b3"] + 0.6), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.9, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
