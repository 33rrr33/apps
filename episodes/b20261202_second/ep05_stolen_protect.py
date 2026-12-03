# 12/06 12:00 13秒1ネタ（セキュリティ・盗難／セキュリティ最優先・plan z系の続き）
# パスコードを盗み見された上で盗まれると、パスコードだけでApple Accountのパスワードまで変えられる → 「盗難デバイスの保護」をオン
# 11/25ルール：指示語なし＋冒頭は主役（Apple Accountのパスワード変更画面＋パスコード入力）を超拡大＋赤丸
# 根拠：iOS 17.3以降。設定→Face IDとパスコード→「盗難デバイスの保護」。自宅など よく行く場所以外では、
#       一部の操作にFace ID/Touch IDが必要（パスコードで代用不可）、パスワード変更などは1時間の「セキュリティ遅延」
#       言い過ぎない：「完全に防ぐ」とは言わない。z4（不明な発信者）はiOS 26の表示名が確定できず見送り
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261202_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=15)
TITLE = "iPhoneを盗まれたらパスワードまで変えられる人へ… #Shorts"
NUM, SLUG = 5, "stolen_protect"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "盗まれたら\n{パスワード}まで変えられる？"
HOOK_SPOKEN = "iPhoneを盗まれたら、パスワードまで変えられるかも！"
TELOPS = [("b1", "パスコードを知られると\n{アカウントまで}乗っ取られる"), ("b2", "設定 →\n[Face IDとパスコード]"),
          ("b3", "[盗難デバイスの保護]\nをオンにするだけ")]
ACTIONS = [("b1", "b2", "パスコードの盗み見が入口"), ("b2", "b3", "設定アプリの中ほど"),
           ("b3", "cta", "外ではFace IDが必須に")]
BODY = [
    ("b1", "パスコードを知られると、アカウントまで変えられます。", 0.1),
    ("b2", "設定の、Face IDとパスコードで、", 0.1),
    ("b3", "盗難デバイスの保護を、オンにするだけ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オフだった人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="オフだった人はコメントで！",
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
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 96), "Apple Account", 24, INK, anchor="mm")
    rr(ps, (20, 136, BW - 20, 316), 18, WHITE)
    txt(ps, (BW / 2, 172), "パスワードを変更", 26, INK, anchor="mm")
    txt(ps, (BW / 2, 214), "iPhoneのパスコードを入力", 16, GRAY, bold=False, anchor="mm")
    for i in range(6):
        x = BW / 2 + (i - 2.5) * 34
        d.ellipse((x - 10, 252, x + 10, 272), fill=INK)
    d.ellipse((4, 120, BW - 4, 332), outline=RED, width=8)
    rr(ps, (30, 360, BW - 30, 416), 14, (20, 20, 26))
    txt(ps, (BW / 2, 388), "盗んだ人がパスコードで変更…", 18, WHITE, anchor="mm")
    pill(ps, "パスコードだけで乗っ取られる…", RED)
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    if t < a["b2"]:
        rr(ps, (20, 120, BW - 20, 430), 18, WHITE)
        steps = ["① パスコードを盗み見", "② iPhoneを盗む", "③ パスワードを変更", "④ 探す もオフに…"]
        for i, s in enumerate(steps):
            y = 160 + i * 66
            show = t >= a["b1"] + 0.4 * i
            if show: txt(ps, (44, y), s, 20, RED if i >= 2 else INK, anchor="lm")
        pill(ps, "パスコードを知られると危ない", RED)
        return ps
    if t < a["b3"]:
        txt(ps, (24, 124), "設定", 28, INK, anchor="lm")
        for i, lab in enumerate(["スクリーンタイム", "Face IDとパスコード", "緊急SOS", "プライバシーとセキュリティ"]):
            y = 150 + i * 56
            hi = i == 1 and t >= a["b2"] + 0.5
            rr(ps, (16, y, BW - 16, y + 50), 12, (255, 236, 150) if hi else WHITE)
            txt(ps, (34, y + 25), lab, 17, INK, bold=i == 1, anchor="lm")
            txt(ps, (BW - 34, y + 25), "›", 20, GRAY, bold=False, anchor="rm")
        if a["b2"] + 0.7 <= t < a["b2"] + 1.1: finger(ps, 200, 150 + 56 + 25)
        pill(ps, "設定 → Face IDとパスコード", (10, 132, 255))
        return ps
    on_at = a["b3"] + 1.0
    on = t >= on_at
    txt(ps, (24, 124), "‹ 設定", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), "Face IDとパスコード", 24, INK, anchor="lm")
    txt(ps, (30, 196), "盗難デバイスの保護", 14, GRAY, bold=False, anchor="lm")
    rr(ps, (16, 212, BW - 16, 266), 12, (255, 236, 150) if t >= a["b3"] else WHITE)
    txt(ps, (34, 239), "保護をオンにする" if not on else "保護をオフにする", 17, BLUE if not on else INK, anchor="lm")
    if not on: d.ellipse((10, 200, BW - 10, 278), outline=RED, width=5)
    if on_at - 0.35 <= t < on_at + 0.1: finger(ps, 120, 239)
    if on:
        rr(ps, (16, 284, BW - 16, 420), 12, WHITE)
        txt(ps, (34, 312), "よく行く場所以外では", 15, INK, anchor="lm")
        txt(ps, (34, 340), "・Face IDが必要（パスコード不可）", 14, INK, bold=False, anchor="lm")
        txt(ps, (34, 366), "・パスワード変更は1時間待ち", 14, INK, bold=False, anchor="lm")
        check(ps, BW - 70, 380, 28, GREEN, 5)
    if not on: pill(ps, "「盗難デバイスの保護」をオンに", (10, 132, 255))
    else: pill(ps, "パスコードだけでは変えられない！", GREEN)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.8), ("click", a["b3"] + 1.0), ("ding", a["b3"] + 1.2)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 1.4, a["b2"] + 0.9, a["b3"] + 0.4, a["b3"] + 1.5, a["cta"] + 0.6]
