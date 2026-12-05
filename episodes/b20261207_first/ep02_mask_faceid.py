# 12/08 12:00 13秒1ネタ（セキュリティ・盗み見／12/5パスコード回HIT（24hで1,021回）の別の切り口）
# マスクでFace IDが効かず人前でパスコードを打つ → 盗み見の原因 → 「マスク着用時Face ID」をオン
# 11/25ルール：指示語なし＋冒頭は主役（マスク姿で「Face IDを認識できません」→パスコード入力）を超拡大＋赤丸
# 根拠：iOS 15.4以降・iPhone 12以降。設定→Face IDとパスコード→「マスク着用時Face ID」。言い過ぎない（「必ず盗まれる」とは言わない）
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261207_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=20)
TITLE = "マスクのたびにパスコードを打ってる人、盗み見に注意… #Shorts"
NUM, SLUG = 2, "mask_faceid"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "マスクのたびに\n{パスコード}打ってない？"
HOOK_SPOKEN = "マスクのたびに、パスコードを打ってない？"
TELOPS = [("b1", "人前で打つほど\n{盗み見}されやすい"), ("b2", "設定 →\n[Face IDとパスコード]"),
          ("b3", "[マスク着用時Face ID]\nをオンにするだけ")]
ACTIONS = [("b1", "b2", "電車・レジで要注意"), ("b2", "b3", "iPhone 12以降"),
           ("b3", "cta", "マスクのままロック解除")]
BODY = [
    ("b1", "人前で打つほど、盗み見されやすくなります。", 0.1),
    ("b2", "設定の、Face IDとパスコードで、", 0.1),
    ("b3", "マスク着用時Face IDを、オンにするだけ！", 0.0),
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

def face(ps, cx, cy, r, mask=True):
    d = ImageDraw.Draw(ps)
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 220, 190))
    d.ellipse((cx - r * 0.4, cy - r * 0.3, cx - r * 0.2, cy - r * 0.1), fill=INK)
    d.ellipse((cx + r * 0.2, cy - r * 0.3, cx + r * 0.4, cy - r * 0.1), fill=INK)
    if mask:
        d.rounded_rectangle((cx - r * 0.75, cy + r * 0.05, cx + r * 0.75, cy + r * 0.75), int(r * 0.2), fill=(235, 240, 250))
        d.line((cx - r * 0.75, cy + r * 0.2, cx - r, cy - r * 0.1), fill=(200, 205, 215), width=3)
        d.line((cx + r * 0.75, cy + r * 0.2, cx + r, cy - r * 0.1), fill=(200, 205, 215), width=3)

def zoom(t, T):
    ps = grad(BW, BH, (30, 40, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    face(ps, BW / 2, 170, 80)
    rr(ps, (30, 280, BW - 30, 336), 14, (20, 20, 26))
    txt(ps, (BW / 2, 308), "Face IDを認識できません", 18, WHITE, anchor="mm")
    txt(ps, (BW / 2, 372), "パスコードを入力", 18, WHITE, anchor="mm")
    for i in range(6):
        x = BW / 2 + (i - 2.5) * 30
        d.ellipse((x - 8, 400, x + 8, 416), fill=WHITE if i < 3 else None, outline=WHITE, width=2)
    d.ellipse((20, 260, BW - 20, 440), outline=RED, width=8)
    pill(ps, "人前で毎回パスコード…", RED)
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    if t < a["b2"]:
        ps = grad(BW, BH, (30, 40, 70), (14, 14, 24))
        d = ImageDraw.Draw(ps)
        txt(ps, (BW / 2, 96), "電車の中で…", 20, WHITE, anchor="mm")
        face(ps, 130, 220, 55)
        face(ps, 290, 210, 45, mask=False)
        d.line((300, 230, 170, 320), fill=RED, width=4)
        rr(ps, (110, 290, 210, 390), 14, (60, 64, 90))
        txt(ps, (160, 340), "●●●", 20, WHITE, anchor="mm")
        txt(ps, (BW / 2, 425), "後ろから見えてしまう", 18, (255, 160, 150), anchor="mm")
        pill(ps, "打つ回数が多いほど危ない", RED)
        return ps
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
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
    rows = [("iPhoneのロック解除", True), ("マスク着用時Face ID", on), ("iTunes StoreとApp Store", True)]
    for i, (lab, st) in enumerate(rows):
        y = 196 + i * 58
        hi = i == 1 and t >= a["b3"]
        rr(ps, (16, y, BW - 16, y + 52), 12, (255, 236, 150) if hi else WHITE)
        txt(ps, (34, y + 26), lab, 16, INK, bold=i == 1, anchor="lm")
        toggle(ps, BW - 86, y + 6, st)
    if not on: d.ellipse((BW - 112, 196 + 58 - 10, BW - 8, 196 + 58 + 62), outline=RED, width=5)
    if on_at - 0.35 <= t < on_at + 0.1: finger(ps, BW - 60, 196 + 58 + 26)
    if not on: pill(ps, "「マスク着用時Face ID」をオンに", (10, 132, 255))
    else: pill(ps, "マスクのままロック解除できる！", GREEN)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.8), ("click", a["b3"] + 1.0), ("ding", a["b3"] + 1.2)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.9, a["b3"] + 0.4, a["b3"] + 1.5, a["cta"] + 0.6]
