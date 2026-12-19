# 12/22 12:00 テーマ比較テスト（AI枠①）：長いお知らせをAIに3行で要約
# 根拠：特定のサービスの機能・料金には触れない一般的な使い方（文章を貼って「3行でまとめて」と頼む）。
#   言い過ぎない：「〇分短縮」と言わない。個人情報・仕事の秘密は貼らない注意を必ず入れる。
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261222_ai", title="AIで時短", spoken="AIで時短", hook_split=("AIで", "時短"), total=3, offset=0)
TITLE = "長いお知らせを全部読んでる人、AIなら3行で… #Shorts"
NUM, SLUG = 1, "mail_summary"
NEXT = "次もAIの時短ワザ"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 12.0, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "AI",
        "theme_test": "AI", "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "長いお知らせ、\n{3行}にできるって知ってた？"
HOOK_SPOKEN = "長いお知らせ、3行にできるって知ってた？"
TELOPS = [("b1", "文章をコピーして\n{AIに貼る}"), ("b2", "[3行でまとめて]\nと頼むだけ"), ("b3", "大事なところだけ\n{一瞬で分かる}")]
ACTIONS = [("b1", "b2", "長押し→コピー→貼り付け"), ("b2", "b3", "AIアプリならどれでもOK"), ("b3", "cta", "個人情報は貼らないでね")]
BODY = [
    ("b1", "コピーしてAIに貼って、", 0.05),
    ("b2", "3行でまとめて、と頼むだけ。", 0.05),
    ("b3", "要点が一瞬で分かる！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("長い文章あるある", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="長い文章あるある、コメントで教えて！",
           chip="家族にも送って")

BW, BH = 400, 860
RED_ = (255, 59, 48)
AI_BG = (52, 120, 246)
LONG = ["保護者の皆さまへ", "年末の大掃除について", "日頃より本校の活動にご理解と", "ご協力をいただきありがとう", "ございます。さて、今年も年末の",
        "大掃除を下記のとおり行います", "ので、お知らせいたします。当日", "は9時に体育館へお集まり…", "持ち物は軍手と雑巾です。なお", "雨天の場合は中止とし、前日の",
        "夕方までにメールで…", "駐車場はございませんので…", "ご不明な点は担任まで…"]
SUM = ["・12/26 9時に体育館集合", "・軍手と雑巾を持っていく", "・雨なら中止（前日に連絡）"]

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def letter(ps, y0, n, size=15):
    for i, s in enumerate(LONG[:n]):
        txt(ps, (52, y0 + i * 26), s, size, INK if i > 1 else (10, 10, 14), bold=i < 2)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (30, 100, BW - 30, 470), 24, (250, 250, 252))
    letter(ps, 120, 13)
    d.rounded_rectangle((BW - 46, 120, BW - 40, 450), 3, fill=(200, 200, 206))
    d.rounded_rectangle((BW - 46, 120, BW - 40, 170), 3, fill=(120, 120, 128))
    d.ellipse((BW - 74, 96, BW - 12, 196), outline=RED_, width=7)
    pill(ps, "スクロールしても終わらない…", RED_)
    return ps

def chat_head(ps):
    d = ImageDraw.Draw(ps)
    d.rectangle((0, 0, BW, 126), fill=(246, 246, 248))
    d.ellipse((BW / 2 - 18, 56, BW / 2 + 18, 92), fill=AI_BG)
    txt(ps, (BW / 2, 74), "AI", 15, WHITE, anchor="mm")
    txt(ps, (BW / 2, 110), "AIアシスタント", 13, GRAY, anchor="mm")

def ububble(ps, y, lines, size=14):
    h = 18 + len(lines) * (size + 8)
    rr(ps, (110, y, BW - 20, y + h), 18, AI_BG)
    for i, s in enumerate(lines):
        txt(ps, (126, y + 12 + i * (size + 8)), s, size, WHITE)
    return y + h

def abubble(ps, y, lines, size=17, k=1.0):
    n = max(1, int(round(len(lines) * k)))
    h = 22 + n * (size + 14)
    rr(ps, (20, y, BW - 40, y + h), 18, (236, 236, 240))
    for i, s in enumerate(lines[:n]):
        txt(ps, (36, y + 14 + i * (size + 14)), s, size, INK)
    return y + h

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (255, 255, 255, 255))
    chat_head(ps)
    d = ImageDraw.Draw(ps)
    rr(ps, (16, 600, BW - 16, 640), 20, (240, 240, 244))
    if t < a["b2"]:
        txt(ps, (34, 620), "メッセージ", 14, GRAY, anchor="lm")
        p = clamp((t - a["b1"]) / 0.6)
        if p > 0.3:
            ububble(ps, 142, ["保護者の皆さまへ 年末の大掃除に", "ついて 日頃より本校の活動に", "ご理解とご協力をいただき…", "（長い文章を貼り付け）"])
        else:
            rr(ps, (100, 200, 300, 250), 14, (40, 40, 46))
            txt(ps, (200, 225), "ペースト", 16, WHITE, anchor="mm")
            finger(ps, 200, 225)
        pill(ps, "お知らせの文章を貼る", (10, 132, 255))
        return ps
    y = ububble(ps, 142, ["保護者の皆さまへ 年末の大掃除に", "ついて 日頃より本校の活動に", "ご理解とご協力をいただき…", "（長い文章を貼り付け）"])
    y = ububble(ps, y + 14, ["3行でまとめて"], size=20)
    if t < a["b3"]:
        d.ellipse((96, y - 50, BW - 6, y + 12), outline=RED_, width=5)
        pill(ps, "「3行でまとめて」と送る", (10, 132, 255))
        return ps
    k = clamp((t - a["b3"]) / 0.9)
    yb = abubble(ps, y + 18, SUM, k=k)
    if k >= 1:
        d.rounded_rectangle((16, y + 12, BW - 34, yb + 6), 20, outline=GREEN, width=5)
        pill(ps, "個人情報・仕事の秘密は貼らない", (90, 90, 100))
    else:
        pill(ps, "AIがまとめてくれる", GREEN)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"] + 0.2), ("click", a["b2"]), ("pop", a["b3"] + 0.2), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.1, a["b1"] + 0.8, a["b2"] + 0.5, a["b3"] + 0.4, a["b3"] + 1.2, a["cta"] + 0.6]
