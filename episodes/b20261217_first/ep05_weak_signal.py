# 12/21 06:00 13秒1ネタ（電池／新しい切り口：電波が弱い場所）
# 根拠：Apple公式 apple.com/jp/batteries/maximizing-performance/（2026-12-19取得）原文
#   「「圏外」と「低信号」：あなたがいる場所の通信電波が弱いためにiOSデバイスがより強い信号を探しているか、電波が弱い環境でデバイスを使用したためにバッテリー駆動時間が影響を受けたことを示します。」
#   「機内モードをオンにして、バッテリー駆動時間を延ばすことができます。コントロールセンターを開き、機内モードのアイコンをタップしてください。機内モードがオンの状態では、電話の受発信ができないことに注意してください。」
#   言い過ぎない：電話が受けられない注意を必ず入れる。「〇%長持ち」と言わない。過去の機内モード回（盗難対策）とは別の切り口
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261217_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=25)
TITLE = "電波が弱い場所にいる人、電池が… #Shorts"
NUM, SLUG = 5, "weak_signal"
NEXT = "次も電池の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "電池",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "電波が弱いと\n{電池}が減るって知ってた？"
HOOK_SPOKEN = "電波が弱いと、電池が減るって知ってた？"
TELOPS = [("b1", "iPhoneが\n{強い電波を探し続ける}"), ("b2", "[コントロールセンター]\nを開いて"), ("b3", "[機内モード]を\nタップ")]
ACTIONS = [("b1", "b2", "Apple公式に書いてある"), ("b2", "b3", "いつもの開き方でOK"), ("b3", "cta", "電話は受けられないので注意")]
BODY = [
    ("b1", "電波が弱いと、強い電波を探し続けます。", 0.05),
    ("b2", "コントロールセンターから、", 0.05),
    ("b3", "機内モードをオン！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("電波が弱い場所", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="電波が弱い場所、コメントで教えて！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
GREEN = (52, 199, 89)
ORANGE = (255, 159, 10)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def bars(ps, x, y, n, s=1.0, col=INK):
    d = ImageDraw.Draw(ps)
    for i in range(4):
        h = (12 + i * 10) * s
        c = col if i < n else (190, 190, 200)
        d.rounded_rectangle((x + i * 16 * s, y - h, x + i * 16 * s + 11 * s, y), int(3 * s), fill=c)

def batt(ps, x, y, lvl, s=1.0):
    d = ImageDraw.Draw(ps)
    w, h = 120 * s, 56 * s
    d.rounded_rectangle((x - w / 2, y - h / 2, x + w / 2, y + h / 2), int(10 * s), outline=INK, width=int(5 * s), fill=WHITE)
    d.rectangle((x + w / 2, y - h / 6, x + w / 2 + 10 * s, y + h / 6), fill=INK)
    d.rectangle((x - w / 2 + 8 * s, y - h / 2 + 8 * s, x - w / 2 + 8 * s + (w - 16 * s) * lvl, y + h / 2 - 8 * s), fill=RED)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (245, 245, 250))
    bars(ps, 140, 230, 1, 2.0, RED)
    txt(ps, (BW / 2, 270), "電波が弱い…", 24, RED, anchor="mm")
    batt(ps, BW / 2, 365, 0.15, 1.1)
    d.ellipse((BW / 2 - 110, 318, BW / 2 + 110, 412), outline=RED, width=8)
    pill(ps, "電波を探して電池が減る", RED)
    return ps

def cc(ps, t, on, hi):
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, 200, 280), 28, (70, 70, 80))
    cols = [ORANGE if on else (120, 120, 130), (10, 132, 255), (10, 132, 255), (10, 132, 255)]
    for i, c in enumerate(cols):
        cx, cy = 80 + (i % 2) * 80, 160 + (i // 2) * 80
        d.ellipse((cx - 28, cy - 28, cx + 28, cy + 28), fill=c)
    x, y = 80, 160
    d.polygon([(x - 16, y + 2), (x + 16, y - 2), (x + 18, y + 2), (x - 16, y + 6)], fill=WHITE)
    d.polygon([(x - 2, y), (x + 6, y), (x - 6, y - 16), (x - 10, y - 16)], fill=WHITE)
    d.polygon([(x - 2, y + 4), (x + 6, y + 4), (x - 6, y + 20), (x - 10, y + 20)], fill=WHITE)
    d.polygon([(x - 16, y + 2), (x - 12, y + 2), (x - 18, y - 8), (x - 21, y - 8)], fill=WHITE)
    rr(ps, (210, 120, 360, 280), 28, (70, 70, 80))
    txt(ps, (285, 200), "再生中", 16, (200, 200, 210), anchor="mm")
    if hi: d.ellipse((40, 120, 120, 200), outline=RED, width=5)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        rr(ps, (30, 120, BW - 30, 400), 20, (245, 245, 250))
        txt(ps, (BW / 2, 150), "Apple公式", 16, GRAY, anchor="mm")
        bars(ps, 160, 230, 1, 1.6, RED)
        txt(ps, (BW / 2, 280), "電波が弱いと", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 316), "より強い信号を探して", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 352), "電池に影響する", 18, RED, anchor="mm")
        pill(ps, "Apple公式に書いてある", (10, 132, 255))
        return ps
    on = t >= a["b3"] + 0.6
    txt(ps, (BW / 2, 84), "コントロールセンター", 18, WHITE, anchor="mm")
    cc(ps, t, on, t >= a["b3"] and not on)
    if a["b3"] + 0.2 <= t < a["b3"] + 0.65: finger(ps, 80, 160)
    if t < a["b3"]:
        pill(ps, "コントロールセンターを開く", (10, 132, 255))
    elif on:
        rr(ps, (30, 310, BW - 30, 430), 20, (245, 245, 250))
        txt(ps, (BW / 2, 342), "機内モード中は", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 378), "電話の受発信ができない", 18, RED, anchor="mm")
        txt(ps, (BW / 2, 410), "（電波が戻ったらオフに）", 14, GRAY, anchor="mm")
        pill(ps, "電波が弱い間だけオン", GREEN)
    else:
        pill(ps, "「機内モード」をタップ", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"] + 0.2), ("pop", a["b2"]), ("click", a["b3"] + 0.6), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
