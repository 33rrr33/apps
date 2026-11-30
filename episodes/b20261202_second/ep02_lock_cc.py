# 12/03 06:00 13秒1ネタ（セキュリティ・盗難／plan z1・11/30ユーザー指摘でセキュリティ最優先）
# ロック中にコントロールセンターを開けると、盗んだ人がロックを解かずに機内モードにできる → ロック中のコントロールセンターをオフ
# 11/25ルール：指示語なし＋冒頭は主役（ロック画面上のコントロールセンター・機内モードボタン）を超拡大＋赤丸
# 根拠：設定→Face IDとパスコード→「ロック中にアクセスを許可」→「コントロールセンター」をオフ（ロック解除しないと開けなくなる）
#       機内モードにされると通信が切れ、位置の確認がしにくくなる（言い過ぎない：『探す』が完全に止まるとは言わない）
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261202_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=15)
TITLE = "ロック画面から機内モードにできる人、盗まれたら危ない… #Shorts"
NUM, SLUG = 2, "lock_cc"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "ロックしたまま\n{機内モード}にできる？"
HOOK_SPOKEN = "ロック画面のまま、機内モードにできる人、危ないです！"
TELOPS = [("b1", "盗んだ人が{電波を切って}\n場所を追いにくくできる"), ("b2", "Face IDとパスコード →\n[ロック中にアクセスを許可]"),
          ("b3", "[コントロールセンター]を\nオフにするだけ")]
ACTIONS = [("b1", "b2", "ロック解除なしで操作できる"), ("b2", "b3", "下の方にある項目"),
           ("b3", "cta", "自分は解除すれば普通に使える")]
BODY = [
    ("b1", "盗んだ人に、ロックを解かずに電波を切られます。", 0.1),
    ("b2", "Face IDとパスコードの、ロック中にアクセスを許可で、", 0.1),
    ("b3", "コントロールセンターをオフにするだけ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オンだった人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="オンだった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
ORANGE = (255, 149, 0)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def plane(ps, cx, cy, s, col):
    d = ImageDraw.Draw(ps)
    d.polygon([(cx, cy - s), (cx + s * 0.15, cy - s * 0.2), (cx + s, cy + s * 0.25), (cx + s, cy + s * 0.4),
               (cx + s * 0.15, cy + s * 0.15), (cx + s * 0.12, cy + s * 0.7), (cx + s * 0.4, cy + s * 0.9),
               (cx + s * 0.4, cy + s), (cx, cy + s * 0.88), (cx - s * 0.4, cy + s), (cx - s * 0.4, cy + s * 0.9),
               (cx - s * 0.12, cy + s * 0.7), (cx - s * 0.15, cy + s * 0.15), (cx - s, cy + s * 0.4),
               (cx - s, cy + s * 0.25), (cx - s * 0.15, cy - s * 0.2)], fill=col)

def zoom(t, T):
    ps = grad(BW, BH, (30, 30, 46), (16, 16, 26))
    d = ImageDraw.Draw(ps)
    d.rounded_rectangle((BW / 2 - 18, 70, BW / 2 + 18, 102), 6, outline=WHITE, width=3)
    d.arc((BW / 2 - 12, 52, BW / 2 + 12, 80), 180, 360, fill=WHITE, width=3)
    txt(ps, (BW / 2, 124), "ロック中", 16, (200, 200, 210), bold=False, anchor="mm")
    rr(ps, (BW / 2 - 90, 160, BW / 2 + 90, 340), 40, ORANGE)
    plane(ps, BW / 2, 245, 56, WHITE)
    d.ellipse((BW / 2 - 128, 122, BW / 2 + 128, 378), outline=(255, 59, 48), width=8)
    rr(ps, (30, 396, BW - 30, 446), 14, (20, 20, 26))
    txt(ps, (BW / 2, 421), "ロックしたまま機内モードON…", 18, WHITE, anchor="mm")
    pill(ps, "盗んだ人に電波を切られる…", (255, 59, 48))
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    if t < a["b2"]:
        ps = grad(BW, BH, (40, 44, 70), (18, 18, 30))
        d = ImageDraw.Draw(ps)
        txt(ps, (BW / 2, 110), "ロック中のコントロールセンター", 17, WHITE, anchor="mm")
        for i, (col, on) in enumerate([(ORANGE, True), ((70, 70, 82), False), ((70, 70, 82), False), ((70, 70, 82), False)]):
            r, k = divmod(i, 2)
            x, y = 70 + k * 140, 150 + r * 140
            rr(ps, (x, y, x + 120, y + 120), 28, col)
        plane(ps, 130, 210, 30, WHITE)
        txt(ps, (BW / 2, 440), "電波オフ → 位置が追いにくい", 16, (255, 120, 110), anchor="mm")
        pill(ps, "ロックを解かずに操作できてしまう", (255, 59, 48))
        return ps
    off_at = a["b3"] + 0.9
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    txt(ps, (24, 124), "‹ 設定", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), "Face IDとパスコード", 24, INK, anchor="lm")
    txt(ps, (30, 196), "ロック中にアクセスを許可", 14, GRAY, bold=False, anchor="lm")
    rows = ["今日の表示と検索", "通知センター", "コントロールセンター", "ウォレット"]
    for i, lab in enumerate(rows):
        y = 212 + i * 58
        hi = i == 2 and t >= a["b3"]
        rr(ps, (16, y, BW - 16, y + 52), 12, (255, 236, 150) if hi else WHITE)
        txt(ps, (34, y + 26), lab, 17, INK, bold=i == 2, anchor="lm")
        on = not (i == 2 and t >= off_at)
        toggle(ps, BW - 86, y + 6, on)
        if i == 2 and on and t >= a["b3"]: d.ellipse((BW - 112, y - 10, BW - 8, y + 62), outline=(255, 59, 48), width=5)
    if off_at - 0.35 <= t < off_at + 0.1: finger(ps, BW - 60, 212 + 2 * 58 + 26)
    if t < a["b3"]: pill(ps, "設定 → Face IDとパスコード", (10, 132, 255))
    elif t < off_at: pill(ps, "コントロールセンターをオフ", (10, 132, 255))
    else: pill(ps, "ロック中は開けなくなった！", (52, 199, 89))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("pop", a["b2"]), ("click", a["b3"] + 0.9), ("ding", a["b3"] + 1.1)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.6, a["b3"] + 0.5, a["b3"] + 1.3, a["cta"] + 0.6]
