# 12/05 06:00 13秒1ネタ（セキュリティ・盗難／plan z3・11/30ユーザー指摘でセキュリティ最優先）
# 数字6桁のパスコードは盗み見で覚えられやすい → 英数字コードに変更
# 11/25ルール：指示語なし＋冒頭は主役（数字キーパッドで入力中のパスコード）を超拡大＋赤丸
# 根拠：設定→Face IDとパスコード→パスコードを変更→（新しいパスコード入力画面の）「パスコードオプション」→「カスタムの英数字コード」
#       言い過ぎない：「一発でバレる」とは言わず「覚えられやすい」。盗難デバイスの保護等は扱わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261202_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=15)
TITLE = "パスコードが数字だけの人、盗み見されたら危ない… #Shorts"
NUM, SLUG = 4, "passcode"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "パスコード\n{数字だけ}は危ない！"
HOOK_SPOKEN = "パスコードが数字だけの人、危ないです！"
TELOPS = [("b1", "数字だけだと\n{指の動きで}覚えられる"), ("b2", "パスコードを変更 →\n[パスコードオプション]"),
          ("b3", "[カスタムの英数字コード]\nにするだけ")]
ACTIONS = [("b1", "b2", "電車やお店で入力すると…"), ("b2", "b3", "設定 → Face IDとパスコード"),
           ("b3", "cta", "文字も混ぜると見抜かれにくい")]
BODY = [
    ("b1", "数字だけだと、指の動きで覚えられやすいです。", 0.1),
    ("b2", "パスコードを変更の、パスコードオプションで、", 0.1),
    ("b3", "カスタムの英数字コードにするだけ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("数字だけだった人は", WHITE, 92), ("コメントで教えて！", YEL, 100)], spoken="数字だけだった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def keypad(ps, y0, size, hi=None):
    d = ImageDraw.Draw(ps)
    keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", ""]
    gap = size * 1.25
    for i, k in enumerate(keys):
        if not k: continue
        r, c = divmod(i, 3)
        cx, cy = BW / 2 + (c - 1) * gap, y0 + r * gap
        fill = (255, 255, 255, 120) if k == hi else (255, 255, 255, 45)
        rra(ps, (cx - size / 2, cy - size / 2, cx + size / 2, cy + size / 2), int(size / 2), fill)
        txt(ps, (cx, cy), k, int(size * 0.45), WHITE, bold=False, anchor="mm")
    return gap

def dots(ps, y, n, filled):
    d = ImageDraw.Draw(ps)
    for i in range(n):
        x = BW / 2 + (i - (n - 1) / 2) * 30
        if i < filled: d.ellipse((x - 8, y - 8, x + 8, y + 8), fill=WHITE)
        else: d.ellipse((x - 8, y - 8, x + 8, y + 8), outline=WHITE, width=2)

def zoom(t, T):
    ps = grad(BW, BH, (30, 40, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 84), "パスコードを入力", 18, WHITE, anchor="mm")
    dots(ps, 120, 6, 4)
    gap = keypad(ps, 200, 76, hi="5")
    # 指の軌跡（盗み見）
    pts = [(BW / 2 - gap, 200), (BW / 2, 200 + gap), (BW / 2 + gap, 200 + 2 * gap), (BW / 2, 200 + 3 * gap)]
    d.line(pts, fill=RED, width=6)
    for p in pts: d.ellipse((p[0] - 9, p[1] - 9, p[0] + 9, p[1] + 9), fill=RED)
    d.ellipse((BW / 2 - 175, 140, BW / 2 + 175, 200 + 3 * gap + 60), outline=RED, width=8)
    pill(ps, "指の動きで覚えられる…", RED)
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    if t < a["b2"]:
        ps = grad(BW, BH, (30, 40, 70), (14, 14, 24))
        d = ImageDraw.Draw(ps)
        txt(ps, (BW / 2, 96), "電車で入力すると…", 20, WHITE, anchor="mm")
        rr(ps, (60, 140, BW - 60, 330), 30, (60, 64, 90))
        txt(ps, (BW / 2, 200), "1 9 5 0 ? ?", 40, WHITE, anchor="mm")
        txt(ps, (BW / 2, 270), "隣から見えてしまう", 18, (255, 160, 150), anchor="mm")
        rr(ps, (30, 380, BW - 30, 436), 14, (20, 20, 26))
        txt(ps, (BW / 2, 408), "盗まれたら中身を見られる", 18, WHITE, anchor="mm")
        pill(ps, "数字6桁は覚えられやすい", RED)
        return ps
    ps = grad(BW, BH, (30, 40, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b3"]:
        txt(ps, (BW / 2, 96), "新しいパスコードを入力", 18, WHITE, anchor="mm")
        dots(ps, 140, 6, 0)
        opt_hi = t >= a["b2"] + 0.6
        rr(ps, (BW / 2 - 110, 200, BW / 2 + 110, 244), 22, (255, 236, 150) if opt_hi else (60, 64, 90))
        txt(ps, (BW / 2, 222), "パスコードオプション", 16, INK if opt_hi else WHITE, anchor="mm")
        if not opt_hi: d.ellipse((BW / 2 - 130, 188, BW / 2 + 130, 256), outline=RED, width=5)
        if a["b2"] + 0.4 <= t < a["b2"] + 0.8: finger(ps, BW / 2, 222)
        txt(ps, (BW / 2, 300), "設定 → Face IDとパスコード", 15, (200, 200, 215), bold=False, anchor="mm")
        txt(ps, (BW / 2, 326), "→ パスコードを変更", 15, (200, 200, 215), bold=False, anchor="mm")
        pill(ps, "「パスコードオプション」をタップ", (10, 132, 255))
        return ps
    pick = a["b3"] + 0.9
    txt(ps, (BW / 2, 96), "新しいパスコードを入力", 18, WHITE, anchor="mm")
    rows = ["カスタムの英数字コード", "カスタムの数字コード", "4桁の数字コード", "キャンセル"]
    for i, lab in enumerate(rows):
        y = 150 + i * 60
        hi = i == 0 and t >= pick - 0.3
        rr(ps, (30, y, BW - 30, y + 52), 14, (255, 236, 150) if hi else (245, 245, 250))
        txt(ps, (BW / 2, y + 26), lab, 17, INK if i < 3 else BLUE, bold=i == 0, anchor="mm")
    if t < pick: d.ellipse((14, 136, BW - 14, 216), outline=RED, width=5)
    if pick - 0.35 <= t < pick + 0.1: finger(ps, BW / 2, 176)
    if t >= pick + 0.3:
        rr(ps, (30, 410, BW - 30, 460), 14, (245, 245, 250))
        txt(ps, (50, 435), "Mac•••••", 20, INK, anchor="lm")
    if t < pick: pill(ps, "「英数字コード」を選ぶ", (10, 132, 255))
    else: pill(ps, "文字も混ぜて見抜かれにくく！", (52, 199, 89))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.6), ("click", a["b3"] + 0.9), ("ding", a["b3"] + 1.2)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.3, a["b2"] + 1.0, a["b3"] + 0.4, a["b3"] + 1.4, a["cta"] + 0.6]
