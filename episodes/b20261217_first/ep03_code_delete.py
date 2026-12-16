# 12/19 06:00 13秒1ネタ（メッセージ／毎日使う）
# 根拠：Apple公式 iPhoneユーザガイド ipha6173c19f（iOS 27、2026-12-17取得）原文
#   「自動入力した確認コードは、自動的に削除することも、保持することもできます。」
#   「「一般」をタップしてから、「自動入力とパスワード」をタップします。」「「確認コード」の下で、「使用後に削除」のオン/オフを切り替えます。」
#   言い過ぎない：消えるのは「自動入力した確認コード」。全部のSMSが消えるとは言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261217_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=25)
TITLE = "認証コードのSMSが溜まってる人、自動で消せる… #Shorts"
NUM, SLUG = 3, "code_delete"
NEXT = "次も毎日の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "メッセージ",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "認証コードのSMS\n{自動で消せる}って知ってた？"
HOOK_SPOKEN = "認証コードのSMS、自動で消せるって知ってた？"
TELOPS = [("b1", "設定 → 一般 →\n[自動入力とパスワード]"), ("b2", "[確認コード]の下"), ("b3", "[使用後に削除]を\n{オン}")]
ACTIONS = [("b1", "b2", "設定アプリを開く"), ("b2", "b3", "下の方にある"), ("b3", "cta", "Apple公式に書いてある")]
BODY = [
    ("b1", "設定の一般から、自動入力とパスワードを開いて、", 0.05),
    ("b2", "確認コードの下の、", 0.05),
    ("b3", "使用後に削除をオン！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("溜まってた人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="溜まってた人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
GREEN = (52, 199, 89)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (245, 245, 250))
    for i in range(4):
        y = 130 + i * 62
        rr(ps, (50, y, BW - 50, y + 50), 14, (229, 229, 234))
        txt(ps, (66, y + 25), "確認コード：" + ["482913", "770215", "139084", "605321"][i], 16, INK, anchor="lm")
    d.rounded_rectangle((40, 120, BW - 40, 382), 22, outline=RED, width=7)
    txt(ps, (BW / 2, 412), "溜まってない？", 22, RED, anchor="mm")
    pill(ps, "使ったコード、自動で消せる", RED)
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
        txt(ps, (BW / 2, 84), "設定 ＞ 一般", 20, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.8
        for i, lab in enumerate(["情報", "ソフトウェアアップデート", "自動入力とパスワード", "日付と時刻"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "自動入力とパスワード" and hi), val="＞")
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b1"] + 0.4 <= t < a["b1"] + 0.85: finger(ps, BW / 2, 271)
        pill(ps, "「自動入力とパスワード」", (10, 132, 255))
        return ps
    on = t >= a["b3"] + 0.6
    txt(ps, (BW / 2, 84), "自動入力とパスワード", 18, WHITE, anchor="mm")
    row(ps, 120, "パスワードとパスキーを自動入力", on=True)
    txt(ps, (36, 206), "確認コード", 14, (200, 200, 210), bold=False, anchor="lm")
    row(ps, 224, "使用後に削除", on=on, hi=on)
    if not on: d.ellipse((10, 212, BW - 10, 290), outline=RED, width=5)
    if a["b3"] + 0.2 <= t < a["b3"] + 0.65: finger(ps, BW - 60, 251)
    if on:
        rr(ps, (30, 310, BW - 30, 430), 20, (245, 245, 250))
        txt(ps, (BW / 2, 340), "Apple公式", 16, GRAY, anchor="mm")
        txt(ps, (BW / 2, 376), "自動入力した確認コードを", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 406), "自動的に削除できる", 18, GREEN, anchor="mm")
        pill(ps, "もう溜まらない！", GREEN)
    elif t < a["b3"]:
        pill(ps, "「確認コード」の下", (10, 132, 255))
    else:
        pill(ps, "「使用後に削除」をオン", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.8), ("pop", a["b2"]), ("click", a["b3"] + 0.6), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.3, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
