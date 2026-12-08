# 12/11 06:00 13秒1ネタ（セキュリティ・盗難紛失／plan y7。守り系HIT（12/5パスコード1,025・12/7電話1,115）の続き）
# 電池が切れたら探せない？ → 「最後の位置情報を送信」をオン：電池が少なくなると位置がAppleに送られる
# 11/25ルール：指示語なし＋冒頭は主役（電池切れ寸前の地図ピン）を超拡大＋赤丸
# 根拠：設定→自分の名前→探す→「iPhoneを探す」→「最後の位置情報を送信」（Apple公式 ht205362 で確認 12/9）
#       言い過ぎない：「必ず見つかる」とは言わない。「電池が少なくなった時の場所が送られる」
#       通知プレビュー（plan y2）は日本語の選択肢名が確定できず見送り
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261207_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=20)
TITLE = "電池が切れたら探せないと思ってる人へ… #Shorts"
NUM, SLUG = 5, "last_location"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "電池が切れても\n{最後の場所}が残る！"
HOOK_SPOKEN = "電池が切れても、最後の場所が残せます！"
TELOPS = [("b1", "落とした時に\n{電池切れ}だと困る"), ("b2", "設定 → 自分の名前 →\n[探す]"),
          ("b3", "[最後の位置情報を送信]\nをオン")]
ACTIONS = [("b1", "b2", "探す前に電池が…"), ("b2", "b3", "「iPhoneを探す」を開く"),
           ("b3", "cta", "電池が少ない時に場所を送る")]
BODY = [
    ("b1", "落とした時、電池切れだと探しにくい。", 0.1),
    ("b2", "設定の自分の名前から、探すを開いて、", 0.1),
    ("b3", "最後の位置情報を送信をオン！", 0.0),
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

def mapbg(ps, y0=60, y1=470):
    d = ImageDraw.Draw(ps)
    rr(ps, (20, y0, BW - 20, y1), 22, (222, 232, 214))
    for x in range(40, BW - 20, 70): d.line((x, y0 + 5, x + 30, y1 - 5), fill=(250, 250, 245), width=8)
    for y in range(y0 + 40, y1, 80): d.line((25, y, BW - 25, y - 20), fill=(250, 250, 245), width=10)

def pin(ps, x, y, s=1.0, col=(52, 199, 89)):
    d = ImageDraw.Draw(ps)
    r = 26 * s
    d.ellipse((x - r, y - r, x + r, y + r), fill=col, outline=WHITE, width=int(5 * s))
    d.polygon([(x - r * 0.5, y + r * 0.7), (x + r * 0.5, y + r * 0.7), (x, y + r * 1.6)], fill=col)

def battery(ps, x, y, lvl, s=1.0):
    d = ImageDraw.Draw(ps)
    w, h = 90 * s, 42 * s
    d.rounded_rectangle((x - w / 2, y - h / 2, x + w / 2, y + h / 2), int(8 * s), outline=INK, width=int(4 * s), fill=WHITE)
    d.rectangle((x + w / 2, y - h / 6, x + w / 2 + 8 * s, y + h / 6), fill=INK)
    d.rectangle((x - w / 2 + 6 * s, y - h / 2 + 6 * s, x - w / 2 + 6 * s + (w - 12 * s) * lvl, y + h / 2 - 6 * s), fill=RED)

def zoom(t, T):
    ps = grad(BW, BH, (40, 60, 110), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 84), "探す", 18, WHITE, anchor="mm")
    mapbg(ps, 110, 470)
    pin(ps, BW / 2, 260, 2.4)
    battery(ps, BW / 2, 400, 0.08, 1.3)
    d.ellipse((BW / 2 - 150, 130, BW / 2 + 150, 450), outline=RED, width=8)
    pill(ps, "電池切れ直前の場所が残る", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    txt(ps, (40, y + 27 if not sub else y + 20), label, 16, INK, bold=hi, anchor="lm")
    if sub: txt(ps, (40, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 13, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "探す", 18, WHITE, anchor="mm")
        mapbg(ps, 110, 420)
        txt(ps, (BW / 2, 210), "?", 90, (150, 150, 160), anchor="mm")
        rr(ps, (40, 300, BW - 40, 350), 14, (20, 20, 26))
        txt(ps, (BW / 2, 325), "位置情報が見つかりません", 17, (255, 160, 150), anchor="mm")
        pill(ps, "電池が切れると探しにくい", RED)
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "設定 ＞ 自分の名前", 18, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.7
        for i, lab in enumerate(["サインインとセキュリティ", "支払いと配送先", "iCloud", "探す", "ファミリー"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "探す" and hi))
        if not hi: d.ellipse((14, 296, BW - 14, 372), outline=RED, width=5)
        if a["b2"] + 0.4 <= t < a["b2"] + 0.8: finger(ps, BW / 2, 333)
        pill(ps, "「探す」→「iPhoneを探す」", (10, 132, 255))
        return ps
    on = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "iPhoneを探す", 18, WHITE, anchor="mm")
    row(ps, 120, "iPhoneを探す", on=True)
    row(ps, 182, "“探す”ネットワーク", on=True)
    row(ps, 244, "最後の位置情報を送信", on=on, hi=on, sub="バッテリー残量が少なくなると送信")
    if not on: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 60, 271)
    if on: pill(ps, "電池が少ない時に場所を送る！", (52, 199, 89))
    else: pill(ps, "「最後の位置情報を送信」", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.7), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.3, a["b2"] + 1.0, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
