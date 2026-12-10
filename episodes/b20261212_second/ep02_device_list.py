# 12/13 06:00 13秒1ネタ（セキュリティ・乗っ取り／plan y3。守り系HIT（パスコード1,025・電話1,115）の続き）
# 設定→自分の名前→下にスクロール→デバイスのリスト。知らない端末はタップ→「アカウントから削除」
# 根拠（Apple公式 HT205064/102649 12/11確認）：「[ユーザー名]」をタップし、下にスクロールしてデバイスのリストを表示／「アカウントから削除」
#   言い過ぎない：「乗っ取られている」と断定しない。リストに出るのはそのApple Accountでサインイン中のデバイス
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261212_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=20)
TITLE = "知らないスマホがログインしてないか、確認したことない人へ… #Shorts"
NUM, SLUG = 2, "device_list"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "知らない端末が\n{ログイン}してない？"
HOOK_SPOKEN = "知らない端末が、ログインしてないか、すぐ確認！"
TELOPS = [("b1", "設定 → 自分の名前 →\n[下にスクロール]"), ("b2", "サインイン中の\n{デバイス一覧}"),
          ("b3", "知らない端末は\n[アカウントから削除]")]
ACTIONS = [("b1", "b2", "いちばん下まで見る"), ("b2", "b3", "自分のものか確認"),
           ("b3", "cta", "タップして削除できる")]
BODY = [
    ("b1", "設定の自分の名前を開いて、下にスクロール。", 0.1),
    ("b2", "今サインインしている端末が全部出ます。", 0.1),
    ("b3", "知らない端末は、アカウントから削除！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("何台あったか", WHITE, 100), ("コメントで教えて！", YEL, 100)], spoken="何台あったかコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
RED = (255, 59, 48)

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def dev(ps, x, y, kind, s=1.0, col=(90, 90, 100)):
    d = ImageDraw.Draw(ps)
    if kind == "phone":
        d.rounded_rectangle((x - 13 * s, y - 22 * s, x + 13 * s, y + 22 * s), int(5 * s), outline=col, width=int(3 * s))
    elif kind == "pad":
        d.rounded_rectangle((x - 18 * s, y - 22 * s, x + 18 * s, y + 22 * s), int(5 * s), outline=col, width=int(3 * s))
    else:
        d.rounded_rectangle((x - 24 * s, y - 16 * s, x + 24 * s, y + 12 * s), int(3 * s), outline=col, width=int(3 * s))
        d.rectangle((x - 30 * s, y + 14 * s, x + 30 * s, y + 18 * s), fill=col)

def zoom(t, T):
    ps = grad(BW, BH, (110, 30, 40), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    rr(ps, (40, 120, BW - 40, 420), 28, (245, 245, 250))
    dev(ps, 120, 185, "phone", 1.5)
    dev(ps, 280, 185, "pad", 1.5)
    dev(ps, BW / 2, 330, "pc", 2.0, RED)
    txt(ps, (BW / 2, 262), "これ、誰の？", 24, RED, anchor="mm")
    d.ellipse((BW / 2 - 100, 280, BW / 2 + 100, 400), outline=RED, width=8)
    pill(ps, "知らない端末がログイン中？", RED)
    return ps

def row(ps, y, label, hi=False, sub=None, kind=None, warn_=False, btn=False):
    rr(ps, (24, y, BW - 24, y + 54), 12, (255, 236, 150) if hi else (245, 245, 250))
    lx = 40
    if kind:
        dev(ps, 46, y + 27, kind, 0.7, RED if warn_ else (90, 90, 100)); lx = 74
    col = RED if btn else INK
    txt(ps, (lx if not btn else BW / 2, y + 27 if not sub else y + 20), label, 16, col, bold=hi or btn, anchor="lm" if not btn else "mm")
    if sub: txt(ps, (lx, y + 40), sub, 11, GRAY, bold=False, anchor="lm")

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = grad(BW, BH, (40, 44, 70), (14, 14, 24))
    d = ImageDraw.Draw(ps)
    if t < a["b2"]:
        txt(ps, (BW / 2, 84), "設定 ＞ 自分の名前", 18, WHITE, anchor="mm")
        off = int(min(1.0, max(0.0, (t - a["b1"] - 0.3) / 0.8)) * 120)
        labs = ["サインインとセキュリティ", "支払いと配送先", "iCloud", "ファミリー", "探す", "メディアと購入"]
        for i, lab in enumerate(labs):
            y = 120 + i * 62 - off
            if 104 <= y <= 420: row(ps, y, lab)
        if off > 60:
            txt(ps, (40, 470 - off + 60), "デバイス ↓", 15, (200, 200, 210), anchor="lm")
        if t < a["b1"] + 1.0: finger(ps, BW / 2, 420 - off)
        pill(ps, "下にスクロール", (10, 132, 255))
        return ps
    if t < a["b3"]:
        txt(ps, (BW / 2, 84), "デバイス", 18, WHITE, anchor="mm")
        items = [("自分のiPhone", "このiPhone", "phone", False), ("自分のiPad", "iPad", "pad", False),
                 ("DESKTOP-XXXX", "Windows", "pc", True)]
        for i, (lab, sub, k, w) in enumerate(items):
            row(ps, 120 + i * 62, lab, sub=sub, kind=k, warn_=w, hi=(w and t >= a["b2"] + 0.8))
        d.ellipse((10, 232, BW - 10, 310), outline=RED, width=5)
        pill(ps, "知らない端末はない？", RED)
        return ps
    done = t >= a["b3"] + 0.7
    txt(ps, (BW / 2, 84), "DESKTOP-XXXX", 18, WHITE, anchor="mm")
    row(ps, 120, "モデル", sub="Windows")
    row(ps, 182, "アカウントから削除", btn=True, hi=done)
    if not done: d.ellipse((10, 170, BW - 10, 248), outline=RED, width=5)
    if a["b3"] + 0.3 <= t < a["b3"] + 0.75: finger(ps, BW / 2, 209)
    if done: pill(ps, "リモートでサインアウト！", (52, 199, 89))
    else: pill(ps, "「アカウントから削除」", (10, 132, 255))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b2"]), ("click", a["b3"] + 0.7), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.3, a["b1"] + 1.0, a["b2"] + 0.5, a["b3"] + 0.2, a["b3"] + 1.0, a["cta"] + 0.6]
