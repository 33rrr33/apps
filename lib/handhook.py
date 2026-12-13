"""Real hand-held iPhone for the hook (2026-12-13).
A free Coverr clip of a hand holding an iPhone with a green screen; the episode's SCREEN at the hook time is
perspective-warped into the green area (chroma key, so fingers over the screen stay in front).
Episode: HOOK_STYLE = "hand" (with LAYOUT = "rec"). Used only while t < T.body; the steps stay full-screen."""
import os, cv2, numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLIP = os.path.join(ROOT, "assets", "stock", "hand_green_6732.mp4")
W, H = 1080, 1920
CROP_X0, CROP_W = 660, 780          # source 1920x1080 -> 780x1080 window around the phone
_cache = {}

def _frames(n_max=120):
    if "f" in _cache: return _cache["f"]
    cap = cv2.VideoCapture(CLIP); fps = cap.get(cv2.CAP_PROP_FPS) or 30
    out = []
    while len(out) < n_max:
        ok, f = cap.read()
        if not ok: break
        f = f[:, CROP_X0:CROP_X0 + CROP_W]
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV)
        m = cv2.inRange(hsv, (38, 50, 30), (88, 255, 255))
        cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        c = max(cs, key=cv2.contourArea)
        hull = cv2.convexHull(c)
        ap = cv2.approxPolyDP(hull, 0.02 * cv2.arcLength(hull, True), True).reshape(-1, 2).astype(np.float32)
        if len(ap) != 4:
            r = cv2.minAreaRect(c); ap = cv2.boxPoints(r).astype(np.float32)
        s, d = ap.sum(1), np.diff(ap, axis=1).ravel()
        quad = np.array([ap[np.argmin(s)], ap[np.argmin(d)], ap[np.argmax(s)], ap[np.argmax(d)]], np.float32)  # TL TR BR BL
        # the whole screen (hull of the green area, tracking crosses included) is replaced; no finger crosses the screen in this clip
        alpha = np.zeros(m.shape, np.uint8); cv2.fillConvexPoly(alpha, hull.astype(np.int32), 255)
        alpha = cv2.dilate(alpha, np.ones((3, 3), np.uint8))
        alpha = cv2.GaussianBlur(alpha, (5, 5), 0)
        out.append((f, quad, alpha))
    _cache["f"] = out; _cache["fps"] = fps
    return out

def hand_screen(screen_rgba, t):
    """Return a 1080x1920 RGBA frame: the hand clip with screen_rgba shown on the phone."""
    fr = _frames(); fps = _cache["fps"]
    f, quad, alpha = fr[min(len(fr) - 1, int(t * fps))]
    h, w = f.shape[:2]
    scr = np.array(screen_rgba.convert("RGB"))[:, :, ::-1]
    sh, sw = scr.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [sw, 0], [sw, sh], [0, sh]]), quad)
    warped = cv2.warpPerspective(scr, M, (w, h), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE)
    a = (alpha.astype(np.float32) / 255.0)[:, :, None]
    comp = (warped * a + f * (1 - a)).astype(np.uint8)
    im = Image.fromarray(comp[:, :, ::-1])
    k = W / w; fg = im.resize((W, int(h * k)), Image.LANCZOS)
    bg = im.resize((int(w * H / h), H), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, 0, (bg.width - W) // 2 + W, H)).filter(ImageFilter.GaussianBlur(30))
    canvas = bg.convert("RGBA")
    canvas.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 90)))
    canvas.alpha_composite(fg.convert("RGBA"), (0, (H - fg.height) // 2))
    return canvas
