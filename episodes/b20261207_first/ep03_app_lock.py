# 12/09 06:00 13秒1ネタ（セキュリティ・盗み見／12/5パスコード回HIT・12/6週次 plan y1）
# 人にiPhoneを渡すとLINEを開かれる → アイコン長押し→「Face IDを必要にする」
# 11/25ルール：指示語なし＋冒頭は主役（LINEのアイコン）を超拡大＋赤丸
# 根拠：iOS 18以降。ホーム画面でアイコン長押し→「Face IDを必要にする」→確認画面でも「Face IDを必要にする」（allabout・impress・Appleユーザガイドで確認 12/7）
#       言い過ぎない：「絶対見られない」とは言わない。非表示のほうは扱わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261207_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=20)
TITLE = "iPhoneを人に渡すとき、LINEを開かれたくない人へ… #Shorts"
NUM, SLUG = 3, "app_lock"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "iPhoneを渡すと\n{LINE}を開かれる！"
HOOK_SPOKEN = "iPhoneを人に渡すと、LINEを開かれます！"
TELOPS = [("b1", "写真を見せただけで\n{トーク}まで見られる"), ("b2", "アイコンを長押し →\n[Face IDを必要にする]"),
          ("b3", "開くたびに\n[Face IDが必要]になる")]
ACTIONS = [("b1", "b2", "写真を見せるだけのつもりが…"), ("b2", "b3", "iOS 18以降"),
           ("b3", "cta", "自分の顔でだけ開く")]
BODY = [
    ("b1", "写真を見せただけで、トークまで見られます。", 0.1),
    ("b2", "アイコンを長押しして、Face IDを必要にする。", 0.1),
    ("b3", "これで開くたびに顔認証！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("やってなかった人は", WHITE, 92), ("コメントで教えて！", YEL, 100)], spoken="やってなかった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
LGREEN = (6, 199, 85)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def icon(ps, cx, cy, s, col, label, sub=None):
    rr(ps, (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2), int(s * 0.23), col)
    txt(ps, (cx, cy), label, int(s * 0.26), WHITE, anchor="mm")
    if sub: txt(ps, (cx, cy + s / 2 + 16), sub, 13, WHITE, bold=False, anchor="mm")

def home(ps, dim=False):
    cols = [(255, 149, 0), (88, 86, 214), LGREEN, (255, 45, 85), (52, 170, 220), (142, 142, 147), (255, 204, 0), (90, 200, 250)]
    labs = ["写真", "カメラ", "LINE", "ミュージック", "メール", "設定", "メモ", "天気"]
    for i, (c, l) in enumerate(zip(cols, labs)):
        r, k = divmod(i, 4)
        x, y = 62 + k * 92, 150 + r * 112
        icon(ps, x, y, 66, c, "" if l != "LINE" else "LINE", l)

def zoom(t, T):
    ps = grad(BW, BH, (40, 60, 110), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 84), "人に渡したiPhone", 18, WHITE, anchor="mm")
    icon(ps, BW / 2, 280, 220, LGREEN, "LINE")
    d.ellipse((BW / 2 - 160, 120, BW / 2 + 160, 440), outline=RED, width=8)
    finger(ps, BW / 2 + 70, 360)
    pill(ps, "勝手に開かれる…", RED)
    return ps

def chat(ps):
    rr(ps, (20, 70, BW - 20, 110), 12, (36, 40, 56))
    txt(ps, (BW / 2, 90), "トーク", 17, WHITE, anchor="mm")
    msgs = [(False, "今日の件、内緒ね"), (True, "わかった！"), (False, "あの人には言わないで"), (True, "OK！")]
    for i, (me, m) in enumerate(msgs):
        y = 140 + i * 66
        w = 40 + len(m) * 17
        x0 = BW - 30 - w if me else 30
        rr(ps, (x0, y, x0 + w, y + 48), 22, LGREEN if me else (235, 235, 240))
        txt(ps, (x0 + w / 2, y + 24), m, 16, WHITE if me else INK, anchor="mm")

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 60, 110), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        chat(ps)
        d.rectangle((24, 136, BW - 24, 410), outline=RED, width=5)
        rr(ps, (30, 425, BW - 30, 465), 14, (20, 20, 26))
        txt(ps, (BW / 2, 445), "トークの中身が丸見え", 17, (255, 160, 150), anchor="mm")
        pill(ps, "写真を見せただけなのに…", RED)
        return ps
    if t < a["b3"]:
        home(ps)
        ov = Image.new("RGBA", (BW, BH), (0, 0, 0, 120)); ps.alpha_composite(ov)
        icon(ps, 62 + 2 * 92, 150, 66, LGREEN, "LINE")
        menu_hi = t >= a["b2"] + 0.7
        items = ["アプリを共有", "Face IDを必要にする", "ホーム画面を編集", "アプリを削除"]
        for i, lab in enumerate(items):
            y = 210 + i * 50
            hi = i == 1 and menu_hi
            rr(ps, (60, y, BW - 60, y + 46), 12, (255, 236, 150) if hi else (245, 245, 250))
            txt(ps, (80, y + 23), lab, 16, RED if i == 3 else INK, bold=i == 1, anchor="lm")
        if not menu_hi: d.ellipse((44, 248, BW - 44, 316), outline=RED, width=5)
        if a["b2"] + 0.4 <= t < a["b2"] + 0.8: finger(ps, BW / 2, 283)
        pill(ps, "長押し →「Face IDを必要にする」", (10, 132, 255))
        return ps
    lock = t >= a["b3"] + 0.5
    home(ps)
    if lock:
        ov = Image.new("RGBA", (BW, BH), (0, 0, 0, 170)); ps.alpha_composite(ov)
        rr(ps, (50, 180, BW - 50, 420), 26, (245, 245, 250))
        d.rounded_rectangle((BW / 2 - 26, 230, BW / 2 + 26, 274), 8, fill=INK)
        d.arc((BW / 2 - 18, 206, BW / 2 + 18, 246), 180, 360, fill=INK, width=7)
        txt(ps, (BW / 2, 310), "LINEを開くには", 18, INK, anchor="mm")
        txt(ps, (BW / 2, 342), "Face IDが必要です", 20, INK, anchor="mm")
        txt(ps, (BW / 2, 385), "持ち主の顔でだけ開く", 14, GRAY, bold=False, anchor="mm")
        pill(ps, "トークを見られにくく！", (52, 199, 89))
    else:
        d.ellipse((62 + 2 * 92 - 50, 100, 62 + 2 * 92 + 50, 200), outline=RED, width=5)
        finger(ps, 62 + 2 * 92, 150)
        pill(ps, "人がLINEを開こうとすると…", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.7), ("click", a["b3"] + 0.5), ("ding", a["b3"] + 0.9)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.3, a["b2"] + 1.0, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
