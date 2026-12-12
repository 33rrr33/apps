# 12/15 06:00 13秒1ネタ（安全・緊急時／守り系HIT（最後の位置情報1,024・パスワード）の別切り口）
# ヘルスケア→自分の写真→メディカルID→編集→「緊急連絡先を追加」＋「ロック中に表示」をオン
# 根拠（12/13確認）：Apple公式 iph08022b192「メディカルIDを設定して確認する」（検索スニペット＋要約。直接取得は429）と
#   iPhone Mania等の解説で一致：「自分の写真をタップしてから「メディカルID」」「「編集」…「ロック中に表示」」「「緊急連絡先を追加」」
#   ロック画面「緊急」→「メディカルID」で見られる（救急隊員向け）。言い過ぎない：「拾った人が電話できる」とは言わない
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "倒れたとき、家族に連絡してもらえない人へ… #Shorts"
NUM, SLUG = 4, "medical_id"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "ロック中でも\n{家族の連絡先}が見られる！"
HOOK_SPOKEN = "ロック中でも、家族の連絡先が見られます！"
TELOPS = [("b1", "ヘルスケア → 自分の写真 →\n[メディカルID]"), ("b2", "編集 →\n[緊急連絡先を追加]"),
          ("b3", "[ロック中に表示]\nをオン")]
ACTIONS = [("b1", "b2", "ヘルスケアアプリを開く"), ("b2", "b3", "家族を登録"),
           ("b3", "cta", "ロック画面の「緊急」から見られる")]
BODY = [
    ("b1", "ヘルスケアアプリで、自分の写真からメディカルIDを開いて、", 0.1),
    ("b2", "編集から、緊急連絡先に家族を追加。", 0.1),
    ("b3", "ロック中に表示をオンにしておこう！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("設定した人は", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="設定した人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def star(ps, x, y, s=1.0, col=RED):
    import math
    d = ImageDraw.Draw(ps)
    L, w = 40 * s, 9 * s
    for ang in (90, 30, -30):
        a = math.radians(ang); dx, dy = math.cos(a) * L, math.sin(a) * L
        d.line((x - dx, y - dy, x + dx, y + dy), fill=col, width=int(w * 2))

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, BW - 40, 420), 28, (20, 20, 26))
    txt(ps, (BW / 2, 160), "メディカルID", 22, WHITE, anchor="mm")
    star(ps, 110, 250, 0.9)
    rr(ps, (160, 220, BW - 60, 280), 12, (245, 245, 250))
    txt(ps, (172, 240), "緊急連絡先", 13, GRAY, bold=False, anchor="lm")
    txt(ps, (172, 262), "家族（母）", 17, INK, anchor="lm")
    txt(ps, (BW / 2, 350), "ロック中でも見られる", 20, (255, 214, 10), anchor="mm")
    d.ellipse((140, 196, BW - 40, 304), outline=RED, width=8)
    pill(ps, "倒れた時、家族に連絡できる？", RED)
    return ps

def row(ps, y, label, on=None, hi=False, sub=None, plus=False):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    lx = 40
    if plus:
        d = ImageDraw.Draw(ps); d.ellipse((34, y + 14, 60, y + 40), fill=(48, 209, 88))
        txt(ps, (47, y + 27), "+", 20, WHITE, anchor="mm"); lx = 70
    txt(ps, (lx, y + 27 if not sub else y + 20), label, 16, (10, 132, 255) if plus else INK, bold=hi, anchor="lm")
    if sub: txt(ps, (lx, y + 40), sub, 11, GRAY, bold=False, anchor="lm")
    if on is not None: toggle(ps, BW - 84, y + 11, on)

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "ヘルスケア ＞ 自分の写真", 18, WHITE, anchor="mm")
        hi = t >= a["b1"] + 0.8
        for i, lab in enumerate(["ヘルスケアの詳細", "メディカルID", "デバイス", "プライバシー"]):
            row(ps, 120 + i * 62, lab, hi=(lab == "メディカルID" and hi))
        if not hi: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
        if a["b1"] + 0.4 <= t < a["b1"] + 0.85: finger(ps, BW / 2, 209)
        pill(ps, "「メディカルID」をタップ", (10, 132, 255))
        return ps
    if t < a["b3"]:
        added = t >= a["b2"] + 0.9
        txt(ps, (BW / 2, 84), "メディカルID（編集）", 18, WHITE, anchor="mm")
        txt(ps, (36, 128), "緊急連絡先", 14, (200, 200, 210), anchor="lm")
        if added:
            row(ps, 146, "母", sub="携帯電話", hi=True)
            row(ps, 208, "緊急連絡先を追加", plus=True)
        else:
            row(ps, 146, "緊急連絡先を追加", plus=True)
            d.ellipse((10, 134, BW - 10, 212), outline=RED, width=5)
            if a["b2"] + 0.4 <= t < a["b2"] + 0.85: finger(ps, 120, 173)
        pill(ps, "家族を追加" if not added else "家族を登録できた！", (10, 132, 255) if not added else (52, 199, 89))
        return ps
    on = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "メディカルID（編集）", 18, WHITE, anchor="mm")
    row(ps, 120, "母", sub="緊急連絡先")
    row(ps, 196, "ロック中に表示", on=on, hi=on)
    if not on: d.ellipse((10, 184, BW - 10, 262), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW - 60, 223)
    if on: pill(ps, "ロック画面の「緊急」から見られる", (52, 199, 89))
    else: pill(ps, "「ロック中に表示」をオン", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("click", a["b1"] + 0.8), ("pop", a["b2"] + 0.9), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
