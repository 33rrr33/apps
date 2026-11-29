# 12/02 12:00 13秒1ネタ（外出時の守り・plan x1）一度つないだフリーWi-Fiに外で勝手に再接続→「自動接続」をオフ（画面録画風・損失回避）
# 11/25ルール：指示語なし（「フリーWi-Fiに勝手につながる」と具体的に）＋冒頭は主役（駅のフリーWi-Fiに接続中のWi-Fi一覧）を超拡大＋赤丸
# 根拠：iOS 設定→Wi-Fi→ネットワーク名の(i)→「自動接続」オフで、そのネットワークに自動で再接続しない。
#       暗号化されていない公衆Wi-Fiは「セキュリティ保護されていないネットワーク」と表示される（iOSの表示）
from PIL import Image, ImageDraw
from shortlib import *

SERIES = dict(key="b20261202_second", title="iPhone隠し神機能", spoken="iPhone隠し、かみ機能",
              hook_split=("iPhone", "隠し神機能"), total=5, offset=15)
TITLE = "外でフリーWi-Fiに勝手につながる人へ… #Shorts"
NUM, SLUG = 1, "wifi_autojoin"
NEXT = "次も守る設定"
SCREEN_CROP = (0, 40, 400, 760)
DURATION, END_CARD = 14.5, False
TAGS = {"length": "13秒1ネタ", "layout": "画面録画風", "hook_type": "即効型", "title_type": "…止め", "topic_kind": "危険設定",
        "first_frame": "超拡大＋赤丸"}
LAYOUT, FOCUS_Y, CAPTION_Y = "rec", 400, 1260
HOOK = "外で{フリーWi-Fi}に\n勝手につながってない？"
HOOK_SPOKEN = "外で、フリーWi-Fiに勝手につながってる人！"
TELOPS = [("b1", "一度つないだWi-Fiは\n{また自動でつながる}"), ("b2", "Wi-Fi → 名前の横の\n[ i ]をタップ"),
          ("b3", "[自動接続]を\nオフにするだけ")]
ACTIONS = [("b1", "b2", "鍵のないWi-Fiは要注意"), ("b2", "b3", "設定 → Wi-Fi"),
           ("b3", "cta", "使う時だけ自分でつなぐ")]
BODY = [
    ("b1", "一度つないだフリーWi-Fiは、次からも勝手につながります。", 0.1),
    ("b2", "Wi-Fiの、名前の横のiを押して、", 0.1),
    ("b3", "自動接続をオフにするだけ！", 0.0),
]
BODY_HOLD = 0.4
CTA = dict(lines=[("つながってた人は", WHITE, 96), ("コメントで教えて！", YEL, 100)], spoken="つながってた人はコメントで！",
           chip="家族のiPhoneにも")

BW, BH = 400, 860
NET = "Station_Free_WiFi"

def finger(ps, x, y):
    fade(ps, 1.0, lambda l: ImageDraw.Draw(l).ellipse((x - 30, y - 30, x + 30, y + 30), fill=(255, 255, 255, 150), outline=(80, 80, 90, 200), width=3))

def pill(ps, text, col):
    rra(ps, (40, 640, BW - 40, 696), 28, col + (235,))
    txt(ps, (BW / 2, 668), text, 17, WHITE, anchor="mm")

def wifi_icon(ps, cx, cy, s, col):
    d = ImageDraw.Draw(ps)
    for k, r in enumerate((s, s * 0.66, s * 0.33)):
        d.arc((cx - r, cy - r, cx + r, cy + r), 225, 315, fill=col, width=max(3, int(s * 0.14)))
    d.ellipse((cx - s * 0.1, cy - s * 0.1, cx + s * 0.1, cy + s * 0.1), fill=col)

def zoom(t, T):
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (BW / 2, 100), "Wi-Fi", 28, INK, anchor="mm")
    rr(ps, (14, 150, BW - 14, 260), 18, WHITE)
    check(ps, 28, 186, 30, BLUE, 5)
    txt(ps, (70, 190), NET, 22, INK, anchor="lm")
    txt(ps, (70, 226), "セキュリティ保護されていないネットワーク", 13, (255, 59, 48), bold=False, anchor="lm")
    wifi_icon(ps, BW - 50, 214, 26, INK)
    d.ellipse((6, 132, BW - 6, 278), outline=(255, 59, 48), width=7)
    rr(ps, (30, 300, BW - 30, 356), 14, (20, 20, 26))
    txt(ps, (BW / 2, 328), "駅で勝手に接続中…", 20, WHITE, anchor="mm")
    pill(ps, "鍵のないWi-Fiに自動でつながってる…", (255, 59, 48))
    return ps

def SCREEN(t, T):
    a = T.at
    if t < a["b1"]: return zoom(t, T)
    ps = Image.new("RGBA", (BW, BH), (242, 242, 247, 255))
    d = ImageDraw.Draw(ps)
    txt(ps, (56, 84), "9:41", 24, INK, anchor="lm")
    if t < a["b2"] + 0.8:
        txt(ps, (24, 124), "‹ 設定", 18, BLUE, bold=False, anchor="lm")
        txt(ps, (24, 162), "Wi-Fi", 28, INK, anchor="lm")
        rr(ps, (16, 186, BW - 16, 246), 14, WHITE)
        txt(ps, (34, 216), "Wi-Fi", 18, INK, anchor="lm")
        toggle(ps, BW - 86, 196, True)
        rr(ps, (16, 258, BW - 16, 318), 14, (255, 236, 150) if t >= a["b2"] else WHITE)
        check(ps, 28, 276, 22, BLUE, 4)
        txt(ps, (60, 288), NET, 16, INK, anchor="lm")
        d.ellipse((BW - 56, 274, BW - 28, 302), outline=BLUE, width=3)
        txt(ps, (BW - 42, 288), "i", 16, BLUE, anchor="mm")
        if a["b2"] + 0.3 <= t < a["b2"] + 0.7: finger(ps, BW - 42, 288)
        rr(ps, (16, 330, BW - 16, 380), 14, WHITE)
        txt(ps, (34, 355), "自宅のWi-Fi", 16, INK, bold=False, anchor="lm")
        if t < a["b2"]: pill(ps, "一度つなぐと次も自動で接続", (255, 59, 48))
        else: pill(ps, "名前の横の「i」をタップ", (10, 132, 255))
        return ps
    off_at = a["b3"] + 0.8
    txt(ps, (24, 124), "‹ Wi-Fi", 18, BLUE, bold=False, anchor="lm")
    txt(ps, (24, 162), NET, 22, INK, anchor="lm")
    rr(ps, (16, 190, BW - 16, 246), 14, WHITE)
    txt(ps, (34, 218), "このネットワーク設定を削除", 16, BLUE, bold=False, anchor="lm")
    rr(ps, (16, 262, BW - 16, 322), 14, (255, 236, 150) if t >= off_at - 0.3 else WHITE)
    txt(ps, (34, 292), "自動接続", 18, INK, anchor="lm")
    on = t < off_at
    toggle(ps, BW - 86, 272, on)
    if on: d.ellipse((BW - 112, 256, BW - 8, 328), outline=(255, 59, 48), width=5)
    if off_at - 0.35 <= t < off_at + 0.1: finger(ps, BW - 60, 292)
    if on: pill(ps, "「自動接続」をオフに", (10, 132, 255))
    else: pill(ps, "もう勝手につながらない！", (52, 199, 89))
    return ps

def draw_body(c, t, T): pass

def draw_hook_art(ly, t): pass

def sfx(T):
    a = T.at
    return [("ding", 0.3), ("pop", a["b1"]), ("click", a["b2"] + 0.5), ("click", a["b3"] + 0.8), ("ding", a["b3"] + 1.0)]

def stills(T):
    a = T.at
    return [0.05, 1.0, a["b1"] + 0.6, a["b2"] + 0.5, a["b3"] + 0.4, a["b3"] + 1.2, a["cta"] + 0.6]
