# 12/10 12:00 13秒1ネタ（セキュリティ・詐欺／12/7『知らない番号から電話』HIT（13hで977回）の別の切り口＝詐欺）
# Safariに出る「ウイルスに感染しました」は偽の警告 → 押さずに閉じる＋設定→アプリ→Safariで「詐欺Webサイトの警告」「ポップアップをブロック」がオンか確認
# 11/25ルール：指示語なし＋冒頭は主役（偽の感染警告のボタン）を超拡大＋赤丸
# 根拠：設定→アプリ→Safari→［詐欺Webサイトの警告］［ポップアップをブロック］（マイナビ・docomo記事で確認 12/8。通常はオン＝「確認」と言う）
#       言い過ぎない：「オフだと感染する」とは言わない。「オンか確認」。iPhoneが本当にウイルス感染したとは言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261207_first", title="iPhone爆速神操作", spoken="iPhone爆速、かみ操作",
              hook_split=("iPhone", "爆速神操作"), total=5, offset=20)
TITLE = "「ウイルスに感染しました」と出た人、押してない？… #Shorts"
NUM, SLUG = 4, "fake_virus"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "疑問型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "ウイルス感染の表示\n{押して}ない？"
HOOK_SPOKEN = "ウイルスに感染しましたの表示、押してない？"
TELOPS = [("b1", "Safariに出るのは\n{偽の警告}"), ("b2", "設定 → アプリ →\n[Safari]"),
          ("b3", "[詐欺Webサイトの警告]\nがオンか確認")]
ACTIONS = [("b1", "b2", "押さずに閉じるだけ"), ("b2", "b3", "設定アプリを開く"),
           ("b3", "cta", "ポップアップもブロック")]
BODY = [
    ("b1", "Safariに出るのは偽の警告。押さずに閉じて。", 0.1),
    ("b2", "設定のアプリからSafariを開いて、", 0.1),
    ("b3", "詐欺Webサイトの警告がオンか確認！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("出たことある人は", WHITE, 92), ("コメントで教えて！", YEL, 100)], spoken="出たことある人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)
SBLUE = (10, 132, 255)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def fake_popup(ps, y0=120, big=False):
    d = ImageDraw.Draw(ps)
    rr(ps, (30, y0, BW - 30, y0 + 300), 22, (250, 250, 252))
    d.polygon([(BW / 2, y0 + 30), (BW / 2 - 34, y0 + 90), (BW / 2 + 34, y0 + 90)], fill=RED)
    txt(ps, (BW / 2, y0 + 70), "!", 30, WHITE, anchor="mm")
    txt(ps, (BW / 2, y0 + 125), "ウイルスに感染しました！", 22, RED, anchor="mm")
    txt(ps, (BW / 2, y0 + 162), "今すぐ駆除してください", 16, INK, bold=False, anchor="mm")
    txt(ps, (BW / 2, y0 + 188), "残り 00:59", 16, INK, bold=False, anchor="mm")
    rr(ps, (70, y0 + 222, BW - 70, y0 + 276), 26, RED)
    txt(ps, (BW / 2, y0 + 249), "今すぐ駆除する", 19, WHITE, anchor="mm")

def safari_bar(ps):
    rr(ps, (20, 60, BW - 20, 100), 14, (60, 64, 80))
    txt(ps, (BW / 2, 80), "free-cleaner-xx.top", 15, (220, 220, 230), bold=False, anchor="mm")

def zoom(t, T):
    ps = grad(BW, BH, (60, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    safari_bar(ps)
    fake_popup(ps, 130)
    d.ellipse((40, 330, BW - 40, 430), outline=RED, width=8)
    finger(ps, BW / 2 + 60, 395)
    pill(ps, "押すと詐欺サイトへ…", RED)
    return ps

def row(ps, y, label, col, on=None, hi=False):
    rr(ps, (24, y, BW - 24, y + 50), 12, (255, 236, 150) if hi else (245, 245, 250))
    if col: rr(ps, (36, y + 11, 64, y + 39), 7, col)
    txt(ps, (76 if col else 40, y + 25), label, 16, INK, bold=hi, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        safari_bar(ps)
        fake_popup(ps, 130)
        d.line((60, 150, BW - 60, 410), fill=RED, width=10)
        d.line((BW - 60, 150, 60, 410), fill=RED, width=10)
        rr(ps, (90, 252, BW - 90, 308), 28, RED)
        txt(ps, (BW / 2, 280), "偽の警告", 26, WHITE, anchor="mm")
        pill(ps, "押さずにタブを閉じる", RED)
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "設定 ＞ アプリ", 18, WHITE, anchor="mm")
        hi = t >= a["b2"] + 0.7
        for i, (lab, col) in enumerate([("写真", (255, 149, 0)), ("電話", (52, 199, 89)), ("Safari", SBLUE), ("メッセージ", (52, 199, 89)), ("メモ", (255, 204, 0))]):
            row(ps, 120 + i * 58, lab, col, hi=(lab == "Safari" and hi))
        if not hi: d.ellipse((14, 226, BW - 14, 298), outline=RED, width=5)
        if a["b2"] + 0.4 <= t < a["b2"] + 0.8: finger(ps, BW / 2, 261)
        pill(ps, "「Safari」をタップ", SBLUE)
        return ps
    on = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "Safari", 18, WHITE, anchor="mm")
    txt(ps, (32, 116), "プライバシーとセキュリティ", 13, (200, 200, 215), bold=False, anchor="lm")
    row(ps, 132, "詐欺Webサイトの警告", None, on=True if on else False, hi=on)
    row(ps, 190, "ポップアップをブロック", None, on=True if on else False, hi=on)
    row(ps, 248, "サイト越えトラッキングを防ぐ", None, on=True)
    if not on: d.ellipse((10, 118, BW - 10, 256), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 70, 157)
    if on: pill(ps, "偽サイトで警告が出る！", (52, 199, 89))
    else: pill(ps, "2つともオンか確認", SBLUE)
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.7), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.3, a["b2"] + 1.0, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
