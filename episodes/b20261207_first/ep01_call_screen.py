# 12/07 06:00 13秒1ネタ（セキュリティ・迷惑電話／plan z4・詐欺SMS回の伸びを受けて「知らない相手」系を優先）
# 知らない番号の電話にiPhoneが代わりに出て、名前と用件を聞いてくれる → 「不明な発信者をスクリーニング」を「通話の理由を尋ねる」に
# 11/25ルール：指示語なし＋冒頭は主役（知らない番号からの着信画面）を超拡大＋赤丸
# 根拠（iOS 26・mynavi／drbuho／note 等で一致）：設定→アプリ→電話→「不明な発信者をスクリーニング」→ しない／通話の理由を尋ねる／消音
#       「通話の理由を尋ねる」：鳴る前にiPhoneが相手に名前と用件を尋ね、文字で表示。言い過ぎない（詐欺を完全に防ぐとは言わない）
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261207_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=20)
TITLE = "知らない番号から電話が来る人、iPhoneが代わりに出てくれる… #Shorts"
NUM, SLUG = 1, "call_screen"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "煽り型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "知らない番号の電話\n{まだ自分で}出てる？"
HOOK_SPOKEN = "知らない番号の電話、まだ自分で出てる人！"
TELOPS = [("b1", "設定 → アプリ →\n[電話]"), ("b2", "[不明な発信者を\nスクリーニング]"),
          ("b3", "[通話の理由を尋ねる]\nにするだけ")]
ACTIONS = [("b1", "b2", "iOS 26の新機能"), ("b2", "b3", "下の方にある項目"),
           ("b3", "cta", "名前と用件が文字で出る")]
BODY = [
    ("b1", "設定の、アプリから、電話を開いて、", 0.1),
    ("b2", "不明な発信者をスクリーニングを、", 0.1),
    ("b3", "通話の理由を尋ねるにするだけ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("知らなかった人は", WHITE, 96), ("コメントで教えて！", YEL, 100)], spoken="知らなかった人はコメントで！",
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
    ps = grad(BW, BH, (40, 46, 70), (14, 14, 22))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 96), "着信", 18, (200, 200, 215), bold=False, anchor="mm")
    txt(ps, (BW / 2, 160), "050-XXXX-XXXX", 36, WHITE, anchor="mm")
    txt(ps, (BW / 2, 206), "不明な発信者", 18, (255, 160, 150), anchor="mm")
    d.ellipse((10, 110, BW - 10, 240), outline=RED, width=8)
    for cx, col in ((110, RED), (290, GREEN)):
        d.ellipse((cx - 40, 300, cx + 40, 380), fill=col)
    txt(ps, (110, 404), "拒否", 15, WHITE, bold=False, anchor="mm")
    txt(ps, (290, 404), "応答", 15, WHITE, bold=False, anchor="mm")
    pill(ps, "出たら詐欺や営業かも…", RED)
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    if t < a["b2"]:
        txt(ps, (24, 124), "‹ 設定", 18, BLUE, bold=False, anchor="lm")
        txt(ps, (24, 162), "アプリ", 28, INK, anchor="lm")
        for i, lab in enumerate(["カレンダー", "カメラ", "電話", "時計"]):
            y = 190 + i * 56
            hi = i == 2 and t >= a["b1"] + 0.6
            rr(ps, (16, y, BW - 16, y + 50), 12, (255, 236, 150) if hi else WHITE)
            if i == 2: rr(ps, (28, y + 10, 58, y + 40), 7, GREEN)
            txt(ps, (70, y + 25), lab, 17, INK, bold=i == 2, anchor="lm")
            txt(ps, (BW - 34, y + 25), "›", 20, GRAY, bold=False, anchor="rm")
        if a["b1"] + 0.8 <= t < a["b1"] + 1.2: finger(ps, 200, 190 + 2 * 56 + 25)
        pill(ps, "設定 → アプリ → 電話", (10, 132, 255))
        return ps
    txt(ps, (24, 124), "‹ 電話", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), "不明な発信者をスクリーニング", 20, INK, anchor="lm")
    pick = a["b3"] + 0.9
    sel = 1 if t >= pick else 0
    rr(ps, (16, 190, BW - 16, 370), 14, WHITE)
    for i, lab in enumerate(["しない", "通話の理由を尋ねる", "消音"]):
        y = 190 + i * 60
        if i == 1 and t >= a["b3"]: rr(ps, (16, y, BW - 16, y + 60), 14, (255, 236, 150))
        txt(ps, (34, y + 30), lab, 18, INK, bold=i == 1, anchor="lm")
        if i == sel: check(ps, BW - 60, y + 18, 24, BLUE, 4)
        if i < 2: d.line((34, y + 60, BW - 16, y + 60), fill=(225, 225, 230), width=1)
    if a["b3"] <= t < pick: d.ellipse((6, 236, BW - 6, 314), outline=RED, width=5)
    if pick - 0.35 <= t < pick + 0.1: finger(ps, 200, 280)
    if t >= pick + 0.3:
        rr(ps, (16, 390, BW - 16, 456), 14, (20, 20, 26))
        txt(ps, (34, 412), "発信者：○○運送の田中です", 15, WHITE, anchor="lm")
        txt(ps, (34, 436), "用件：荷物の配達について", 15, WHITE, bold=False, anchor="lm")
    if t < a["b3"]: pill(ps, "今は「しない」になってる", RED)
    elif t < pick: pill(ps, "「通話の理由を尋ねる」を選ぶ", (10, 132, 255))
    else: pill(ps, "名前と用件を見てから出られる！", GREEN)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b1"] + 1.0), ("pop", a["b2"]), ("click", a["b3"] + 0.9), ("ding", a["b3"] + 1.2)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.4, a["b3"] + 1.5, a["cta"] + 0.6]
