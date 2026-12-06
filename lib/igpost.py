"""Instagram投稿（リール＋ストーリーズ）。
トークンはネットワークプロキシが graph.facebook.com 宛てに注入するので、ここでは持たない。
動画は公開リポジトリ shorts-bot ブランチの media/ に一時的に置き、raw URL を Instagram に取りに来させる。
使い方: python3 lib/igpost.py out/X.mp4 out/X.meta.json [reel|story|both]
"""
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request

IG_USER = "17841480304819881"
API = "https://graph.facebook.com/v23.0"
HDR = {"Authorization": "Bearer proxy-injected"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def call(method, path, data=None):
    url = f"{API}/{path}"
    body = None
    if data is not None and method == "GET":
        url += "?" + urllib.parse.urlencode(data)
    elif data is not None:
        body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, headers=HDR, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        raise SystemExit(f"IG API error {e.code}: {e.read().decode()[:500]}")


def git(*a):
    return subprocess.run(["git", "-C", ROOT, *a], check=True, capture_output=True, text=True).stdout.strip()


FOOT = ("\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>\n"
        "Claude-Session: https://claude.ai/code/session_013vq58VujjSiQxcWurW4yfT")


def caption(meta):
    title = re.sub(r"\s*#Shorts\b", "", meta["title"]).strip()
    desc = meta.get("description", "")
    desc = re.sub(r"#Shorts\s*", "", desc).strip()
    return f"{title}\n\n{desc}"[:2150]


def wait(cid):
    for _ in range(60):
        st = call("GET", cid, {"fields": "status_code,status"})
        if st.get("status_code") == "FINISHED":
            return
        if st.get("status_code") in ("ERROR", "EXPIRED"):
            raise SystemExit(f"container {cid} failed: {st}")
        time.sleep(10)
    raise SystemExit(f"container {cid} timeout")


def stage(files):
    rels = []
    os.makedirs(os.path.join(ROOT, "media"), exist_ok=True)
    for f in files:
        rel = "media/ig_" + os.path.basename(f)
        subprocess.run(["cp", f, os.path.join(ROOT, rel)], check=True)
        git("add", "-f", rel); rels.append(rel)
    git("commit", "-q", "-m", f"Stage {len(rels)} file(s) for Instagram" + FOOT)
    git("push", "-q", "origin", "shorts-bot")
    sha = git("rev-parse", "HEAD")
    return rels, [f"https://raw.githubusercontent.com/33rrr33/apps/{sha}/{r}" for r in rels]


def unstage(rels):
    git("rm", "-q", *rels)
    git("commit", "-q", "-m", f"Remove {len(rels)} staged Instagram file(s)" + FOOT)
    git("push", "-q", "origin", "shorts-bot")


def carousel(metap, images):
    """python3 lib/igpost.py carousel out/X.meta.json out/X_slide1.jpg ..."""
    meta = json.load(open(metap))
    rels, urls = stage(images)
    try:
        kids = [call("POST", f"{IG_USER}/media", {"image_url": u, "is_carousel_item": "true"})["id"] for u in urls]
        for k in kids: wait(k)
        c = call("POST", f"{IG_USER}/media", {"media_type": "CAROUSEL", "children": ",".join(kids),
                                              "caption": caption(meta)})["id"]
        wait(c)
        mid = call("POST", f"{IG_USER}/media_publish", {"creation_id": c})["id"]
    finally:
        unstage(rels)
    info = call("GET", mid, {"fields": "permalink,media_product_type,media_type"})
    print(json.dumps({"carousel": {"id": mid, **info}}, ensure_ascii=False))


def main():
    if sys.argv[1] == "carousel":
        return carousel(sys.argv[2], sys.argv[3:])
    mp4, metap = sys.argv[1], sys.argv[2]
    mode = sys.argv[3] if len(sys.argv) > 3 else "both"
    meta = json.load(open(metap))
    name = "ig_" + os.path.basename(mp4)
    rel = f"media/{name}"
    os.makedirs(os.path.join(ROOT, "media"), exist_ok=True)
    subprocess.run(["cp", mp4, os.path.join(ROOT, rel)], check=True)
    git("add", "-f", rel)
    git("commit", "-q", "-m", f"Stage {name} for Instagram" + FOOT)
    git("push", "-q", "origin", "shorts-bot")
    url = f"https://raw.githubusercontent.com/33rrr33/apps/{git('rev-parse', 'HEAD')}/{rel}"
    out = {}
    try:
        if mode in ("reel", "both"):
            c = call("POST", f"{IG_USER}/media", {"media_type": "REELS", "video_url": url,
                                                  "caption": caption(meta), "share_to_feed": "true"})["id"]
            wait(c)
            out["reel"] = call("POST", f"{IG_USER}/media_publish", {"creation_id": c})["id"]
        if mode in ("story", "both"):
            c = call("POST", f"{IG_USER}/media", {"media_type": "STORIES", "video_url": url})["id"]
            wait(c)
            out["story"] = call("POST", f"{IG_USER}/media_publish", {"creation_id": c})["id"]
    finally:
        git("rm", "-q", rel)
        git("commit", "-q", "-m", f"Remove staged {name}" + FOOT)
        git("push", "-q", "origin", "shorts-bot")
    for k, mid in out.items():
        info = call("GET", mid, {"fields": "permalink,media_product_type"})
        out[k] = {"id": mid, **info}
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
