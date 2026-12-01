# 12/04 12:00 13秒1ネタ（セキュリティ・詐欺SMS／plan z2・11/30ユーザー指摘でセキュリティ最優先）
# 知らない番号からの詐欺SMSが受信箱と通知に混ざる → 「不明な差出人をスクリーニング」をオン
# 11/25ルール：指示語なし＋冒頭は主役（宅配を装ったSMS通知）を超拡大＋赤丸
# 根拠（iOS 26・Apple サポート 125068／lifehacker 2026）：設定→アプリ→メッセージ→「不明な差出人をスクリーニング」。初期設定はオフ。
#       オンにすると連絡先にない相手のメッセージは「不明な差出人」に分けられ、通知も来ない（確認コード等の緊急なものは例外）
#       言い過ぎない：詐欺を完全に防ぐとは言わない（「別の場所に分けられる」）
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261202_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=15)
TITLE = "知らない番号から詐欺SMSが届く人、設定1つで分けられる… #Shorts"
NUM, SLUG = 3, "sms_screen"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "知らない番号から\n{詐欺SMS}来てない？"
HOOK_SPOKEN = "知らない番号から、詐欺のSMSが届く人！"
TELOPS = [("b1", "設定 → アプリ →\n[メッセージ]"), ("b2", "[不明な差出人を\nスクリーニング]をオン"),
          ("b3", "知らない番号は{別の場所}\nに分けられる")]
ACTIONS = [("b1", "b2", "初期設定はオフ"), ("b2", "b3", "メッセージフィルタの中"),
           ("b3", "cta", "通知も鳴らなくなる")]
BODY = [
    ("b1", "設定の、アプリから、メッセージを開いて、", 0.1),
    ("b2", "不明な差出人をスクリーニングを、オン。", 0.1),
    ("b3", "知らない番号のSMSは、別の場所に分けられます！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("オフだった人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="オフだった人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
GREEN = (52, 199, 89)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def bubble_icon(ps, x, y, s):
    rr(ps, (x, y, x + s, y + s), int(s * 0.22), GREEN)
    ImageDraw.Draw(ps).ellipse((x + s * 0.18, y + s * 0.22, x + s * 0.82, y + s * 0.72), fill=WHITE)

def zoom(t, T):
    ps = grad(BW, BH, (40, 50, 80), (18, 18, 30))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 96), "9:41", 44, WHITE, anchor="mm")
    rra(ps, (14, 150, BW - 14, 330), 24, (245, 245, 250, 240))
    bubble_icon(ps, 30, 168, 40)
    txt(ps, (82, 180), "メッセージ", 15, GRAY, bold=False, anchor="lm")
    txt(ps, (82, 206), "+81 90-XXXX-XXXX", 17, INK, anchor="lm")
    txt(ps, (30, 244), "【宅配】お荷物をお届けできま", 17, INK, bold=False, anchor="lm")
    txt(ps, (30, 270), "せんでした。確認はこちら", 17, INK, bold=False, anchor="lm")
    txt(ps, (30, 300), "http://xxxx-delivery.top", 16, BLUE, bold=False, anchor="lm")
    d.ellipse((2, 130, BW - 2, 350), outline=(255, 59, 48), width=8)
    rr(ps, (30, 380, BW - 30, 436), 14, (20, 20, 26))
    txt(ps, (BW / 2, 408), "知らない番号から毎日…", 20, WHITE, anchor="mm")
    pill(ps, "押したら危ない詐欺SMS", (255, 59, 48))
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    if t < a["b2"]:
        txt(ps, (24, 124), "‹ アプリ", 18, BLUE, bold=False, anchor="lm")
        txt(ps, (24, 162), "アプリ", 28, INK, anchor="lm")
        for i, lab in enumerate(["マップ", "メール", "メッセージ", "メモ"]):
            y = 190 + i * 56
            hi = i == 2 and t >= a["b1"] + 0.6
            rr(ps, (16, y, BW - 16, y + 50), 12, (255, 236, 150) if hi else WHITE)
            if i == 2: bubble_icon(ps, 28, y + 10, 30)
            txt(ps, (70, y + 25), lab, 17, INK, bold=i == 2, anchor="lm")
            txt(ps, (BW - 34, y + 25), "›", 20, GRAY, bold=False, anchor="rm")
        if a["b1"] + 0.8 <= t < a["b1"] + 1.2: finger(ps, 200, 190 + 2 * 56 + 25)
        pill(ps, "設定 → アプリ → メッセージ", (10, 132, 255))
        return ps
    on_at = a["b2"] + 1.0
    on = t >= on_at
    txt(ps, (24, 124), "‹ アプリ", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), "メッセージ", 26, INK, anchor="lm")
    txt(ps, (30, 196), "メッセージフィルタ", 14, GRAY, bold=False, anchor="lm")
    rr(ps, (16, 212, BW - 16, 290), 12, (255, 236, 150) if t >= a["b2"] else WHITE)
    txt(ps, (34, 238), "不明な差出人を", 17, INK, anchor="lm")
    txt(ps, (34, 264), "スクリーニング", 17, INK, anchor="lm")
    toggle(ps, BW - 86, 232, on)
    if not on: d.ellipse((BW - 112, 216, BW - 8, 288), outline=(255, 59, 48), width=5)
    if on_at - 0.35 <= t < on_at + 0.1: finger(ps, BW - 60, 252)
    if t >= a["b3"]:
        rr(ps, (16, 310, BW - 16, 450), 12, WHITE)
        txt(ps, (34, 336), "不明な差出人", 15, GRAY, anchor="lm")
        for k in range(2):
            y = 362 + k * 44
            txt(ps, (34, y), "+81 90-XXXX-XXXX", 15, INK, anchor="lm")
            txt(ps, (34, y + 20), "【宅配】お荷物をお届け…", 13, GRAY, bold=False, anchor="lm")
    if not on: pill(ps, "初期設定はオフ → オンに", (10, 132, 255))
    elif t < a["b3"]: pill(ps, "オンにした！", GREEN)
    else: pill(ps, "知らない番号は別の場所へ！", GREEN)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b1"] + 1.0), ("click", a["b2"] + 1.0), ("ding", a["b3"])]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b1"] + 1.1, a["b2"] + 0.5, a["b2"] + 1.3, a["b3"] + 0.6, a["cta"] + 0.6]
