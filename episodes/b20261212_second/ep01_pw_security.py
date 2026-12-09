# 12/12 12:00 13秒1ネタ（セキュリティ・パスワード／plan y4。守り系HIT（12/5パスコード1,025・12/7電話1,115）の続き）
# パスワードApp →「セキュリティ」で、危ないパスワード（漏洩データに出た・使い回し・推測されやすい）を教えてくれる
# 根拠（Apple公式 iPhoneユーザガイド iphd5d8daf4f 12/10確認）：
#   「パスワード」App →「セキュリティ」をタップ／設定 →「アプリ」→「パスワード」→「漏洩の危険があるパスワードを検出」
#   警告の種類の表示名は公式で確定できないので画面に文言は出さない（「!」のみ）。言い過ぎない：「乗っ取られている」とは言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "漏れたパスワード、そのまま使ってない？… #Shorts"
NUM, SLUG = 1, "pw_security"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "そのパスワード\n{漏れてる}かも？"
HOOK_SPOKEN = "そのパスワード、漏れてるかも？"
TELOPS = [("b1", "[パスワード]アプリ →\n[セキュリティ]"), ("b2", "危ないパスワードを\n{教えてくれる}"),
          ("b3", "設定 → アプリ → パスワード\n[漏洩の危険がある…を検出]")]
ACTIONS = [("b1", "b2", "「セキュリティ」をタップ"), ("b2", "b3", "出てきたら早めに変更"),
           ("b3", "cta", "検出をオンにしておく")]
BODY = [
    ("b1", "パスワードアプリのセキュリティを開くと、", 0.1),
    ("b2", "漏れたり使い回したパスワードを教えてくれる。", 0.1),
    ("b3", "設定で、検出をオンにしておこう！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("出てきた人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="出てきた人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def key(ps, x, y, s=1.0, col=(255, 214, 10)):
    d = ImageDraw.Draw(ps)
    r = 22 * s
    d.ellipse((x - r, y - r, x + r, y + r), outline=col, width=int(8 * s))
    d.rectangle((x + r - 2, y - 5 * s, x + r + 60 * s, y + 5 * s), fill=col)
    d.rectangle((x + r + 38 * s, y, x + r + 46 * s, y + 18 * s), fill=col)
    d.rectangle((x + r + 52 * s, y, x + r + 60 * s, y + 14 * s), fill=col)

def warn(ps, x, y, s=1.0):
    d = ImageDraw.Draw(ps)
    r = 14 * s
    d.ellipse((x - r, y - r, x + r, y + r), fill=RED)
    txt(ps, (x, y), "!", int(20 * s), WHITE, anchor="mm")

def tile(ps, box, label, n, col, hi=False):
    rr(ps, box, 16, (255, 236, 150) if hi else (245, 245, 250))
    x0, y0 = box[0], box[1]
    d = ImageDraw.Draw(ps)
    d.ellipse((x0 + 14, y0 + 12, x0 + 46, y0 + 44), fill=col)
    txt(ps, (box[2] - 16, y0 + 28), str(n), 20, INK, anchor="rm")
    txt(ps, (x0 + 16, y0 + 64), label, 16, INK, anchor="lm")

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, BW - 40, 400), 28, (245, 245, 250))
    key(ps, 130, 220, 1.6, (90, 90, 100))
    txt(ps, (BW / 2, 330), "●●●●●●●●", 30, INK, anchor="mm")
    warn(ps, BW - 90, 170, 2.2)
    d.ellipse((BW - 160, 100, BW - 20, 240), outline=RED, width=8)
    pill(ps, "そのパスワード、漏れてるかも", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None, w=False):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    lx = 72 if w else 40
    if w: warn(ps, 46, y + 27, 0.9)
    txt(ps, (lx, y + 27 if not sub else y + 20), label, 16, INK, bold=hi, anchor="lm")
    if sub: txt(ps, (lx, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "パスワード", 18, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.8
        tiles = [("すべて", 84, (10, 132, 255)), ("パスキー", 3, (48, 209, 88)), ("コード", 2, (142, 142, 147)),
                 ("Wi-Fi", 6, (90, 200, 250)), ("セキュリティ", 5, RED), ("削除済み", 0, (255, 159, 10))]
        for i, (lab, n, col) in enumerate(tiles):
            x0 = 24 + (i % 2) * 182
            y0 = 120 + (i // 2) * 104
            tile(ps, (x0, y0, x0 + 170, y0 + 90), lab, n, col, hi=(lab == "セキュリティ" and hi))
        if not hi: d.ellipse((10, 318, 210, 444), outline=RED, width=5)
        if a["b1"] + 0.4 <= t < a["b1"] + 0.85: finger(ps, 110, 380)
        pill(ps, "「セキュリティ」をタップ", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "セキュリティ", 18, WHITE, anchor="mm")
        for i, lab in enumerate(["shop-example.jp", "mail-example.com", "game-example.net", "bank-example.jp"]):
            row(ps, 120 + i * 62, lab, sub="パスワードを変更", w=True, hi=(i == 0 and t >= a["b2"] + 0.8))
        if t < a["b2"] + 0.8: d.ellipse((10, 108, BW - 10, 186), outline=RED, width=5)
        pill(ps, "漏洩・使い回しを教えてくれる", RED)
        return ps
    on = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "設定 ＞ アプリ ＞ パスワード", 18, WHITE, anchor="mm")
    row(ps, 120, "パスワードとパスキーを自動入力", on=True)
    row(ps, 182, "漏洩の危険があるパスワードを検出", on=on, hi=on)
    if not on: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 60, 209)
    if on: pill(ps, "オンで漏洩をチェック！", (52, 199, 89))
    else: pill(ps, "「漏洩の危険があるパスワードを検出」", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.8), ("pop", a["b2"]), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
