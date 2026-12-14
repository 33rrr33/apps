# 12/17 06:00 13秒1ネタ（画面の表示／11/28 緑とオレンジの点 1,069 の続き）
# 根拠：Apple公式 support.apple.com/ja-jp/102515（2026-12-15取得）原文
#   「アプリで位置情報サービスがオンになっている場合は、黒または白の矢印アイコンが、ステータスバーまたはコントロールセンターに表示されます。」
#   「いつでも気が変わったら、「設定」>「プライバシーとセキュリティ」>「位置情報サービス」で設定を更新できます。」
#   「どのアプリやシステムサービスで位置情報サービスデータを利用できるようにするかは、個別に管理できます。」
#   言い過ぎない：矢印の位置は機種で違うので「右上」と言わず「画面の上」。電池への影響は言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261217_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=25)
TITLE = "画面の上に矢印が出てる人、位置情報が… #Shorts"
NUM, SLUG = 1, "location_arrow"
NEXT = "次も毎日の設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "画面の表示",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "画面の上の矢印＝\n{位置情報}を使用中！"
HOOK_SPOKEN = "画面の上の矢印、位置情報を使ってる印です！"
TELOPS = [("b1", "設定 →\n[プライバシーとセキュリティ]"), ("b2", "[位置情報サービス]"), ("b3", "アプリごとに\n{見直せる}")]
ACTIONS = [("b1", "b2", "設定アプリを開く"), ("b2", "b3", "いちばん上にある"), ("b3", "cta", "Apple公式に書いてある")]
BODY = [
    ("b1", "設定のプライバシーとセキュリティから、", 0.05),
    ("b2", "位置情報サービスを開くと、", 0.05),
    ("b3", "アプリごとに見直せます！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("矢印が出てた人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="出てた人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def arrow(ps, x, y, s=1.0, col=INK):
    d = ImageDraw.Draw(ps)
    pts = [(x + 30 * s, y - 30 * s), (x - 30 * s, y - 4 * s), (x - 2 * s, y + 2 * s), (x + 4 * s, y + 30 * s)]
    d.polygon(pts, fill=col)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 110, BW - 30, 440), 28, (245, 245, 250))
    # ステータスバー拡大
    txt(ps, (85, 190), "9:41", 44, INK, anchor="mm")
    arrow(ps, 225, 190, 1.0)
    d.ellipse((165, 130, 285, 250), outline=RED, width=8)
    txt(ps, (BW / 2, 320), "この矢印は…", 24, INK, anchor="mm")
    txt(ps, (BW / 2, 380), "位置情報を使用中", 30, RED, anchor="mm")
    pill(ps, "アプリが位置情報を使ってる印", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None, val=None):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    txt(ps, (40, y + 27 if not sub else y + 20), label, 16, INK, bold=hi, anchor="lm")
    if sub: txt(ps, (40, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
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
        for i, lab in enumerate(["スクリーンタイム", "一般", "プライバシーとセキュリティ", "バッテリー"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "プライバシーとセキュリティ" and hi))
        if not hi: d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        if a["b1"] + 0.35 <= t < a["b1"] + 0.75: finger(ps, BW / 2, 271)
        pill(ps, "「プライバシーとセキュリティ」", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "プライバシーとセキュリティ", 18, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.7
        for i, lab in enumerate(["位置情報サービス", "トラッキング", "連絡先", "カレンダー"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "位置情報サービス" and hi), val=("オン" if i == 0 else None))
        if not hi: d.ellipse((10, 108, BW - 10, 186), outline=RED, width=5)
        if a["b2"] + 0.35 <= t < a["b2"] + 0.75: finger(ps, BW / 2, 147)
        pill(ps, "「位置情報サービス」", (10, 132, 255))
        return ps
    txt(ps, (BW / 2, 84), "位置情報サービス", 18, WHITE, anchor="mm")
    row(ps, 120, "位置情報サービス", on=True)
    for i, lab in enumerate(["アプリA", "アプリB", "アプリC"]):
        row(ps, 196 + i * 62, lab, val="＞", hi=(t >= a["b3"] + 0.5 and i == 1))
    d.rectangle((24, 186, BW - 24, 188), fill=(120, 120, 140))
    if t >= a["b3"] + 0.5:
        rr(ps, (30, 384, BW - 30, 464), 20, (245, 245, 250))
        txt(ps, (BW / 2, 404), "Apple公式", 16, GRAY, anchor="mm")
        txt(ps, (BW / 2, 440), "アプリごとに個別に管理できる", 18, INK, anchor="mm")
        pill(ps, "使わないアプリは見直そう", (52, 199, 89))
    else:
        d.ellipse((10, 184, BW - 10, 392), outline=RED, width=5)
        pill(ps, "アプリごとに見直せる", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.7), ("click", a["b2"] + 0.7), ("pop", a["b3"] + 0.5), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.9, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
