"""Viewer comments -> replies (the text is written by Claude each run, following PLAYBOOK 「コメント自動返信」).
    python3 lib/comment_reply.py list            -> JSON list of viewer comments not answered yet (last 21 days of our videos)
    python3 lib/comment_reply.py reply ID "text" -> post a reply to top-level comment ID, record it in state.json v2.replied
    python3 lib/comment_reply.py skip ID "why"   -> never answer this one (spam, rude, personal info...), record it
"""
import json, os, sys, datetime as dt, urllib.parse as up
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ytupload as Y
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SP = os.path.join(ROOT, "state.json")
CH = "UCo_b16FnAtnMZLoVAI3Q7Yg"
MAX_LEN = 60


def load():
    st = json.load(open(SP))
    st.setdefault("v2", {}).setdefault("replied", {})
    return st


def save(st):
    json.dump(st, open(SP, "w"), ensure_ascii=False, indent=1)


def videos(st, days=21):
    now = dt.datetime.now(dt.timezone.utc)
    out = []
    for k, v in st["v2"].get("slots", {}).items():
        if not v.get("id"):
            continue
        t = dt.datetime.fromisoformat(v.get("publish_at") or (k + ":00+09:00"))
        if now - dt.timedelta(days=days) <= t <= now:
            out.append((v["id"], v.get("title", "")))
    return out


def cmd_list():
    st = load(); H = Y.auth(Y.token()); done = st["v2"]["replied"]; res = []
    for vid, title in videos(st):
        q = dict(part="snippet,replies", videoId=vid, maxResults=100, order="time")
        s, _, j = Y.http("GET", f"{Y.API}/commentThreads?" + up.urlencode(q), None, H)
        for t in (j or {}).get("items", []):
            top = t["snippet"]["topLevelComment"]; c = top["snippet"]
            if c.get("authorChannelId", {}).get("value") == CH or top["id"] in done:
                continue
            reps = t.get("replies", {}).get("comments", [])
            if any(r["snippet"].get("authorChannelId", {}).get("value") == CH for r in reps):
                continue  # already answered (by hand or by us)
            res.append({"id": top["id"], "video": vid, "video_title": title,
                        "at": c["publishedAt"], "text": c["textOriginal"]})
    print(json.dumps(res, ensure_ascii=False, indent=1))


def cmd_reply(cid, text):
    text = text.strip()
    if not text or len(text) > MAX_LEN or "http" in text or "www." in text:
        raise SystemExit(f"返信文がルール外（空・{MAX_LEN}字超・URL入り）: {text!r}")
    st = load()
    if cid in st["v2"]["replied"]:
        raise SystemExit("この コメントには返信済み")
    s, _, r = Y.http("POST", f"{Y.API}/comments?part=snippet",
                     {"snippet": {"parentId": cid, "textOriginal": text}}, Y.auth(Y.token()))
    st["v2"]["replied"][cid] = {"reply_id": r["id"], "text": text,
                                "at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="minutes")}
    save(st)
    print(json.dumps({"ok": True, "reply_id": r["id"]}, ensure_ascii=False))


def cmd_skip(cid, why):
    st = load(); st["v2"]["replied"][cid] = {"skipped": why}; save(st)
    print(json.dumps({"ok": True, "skipped": cid}))


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0] == "list": cmd_list()
    elif a[0] == "reply": cmd_reply(a[1], a[2])
    elif a[0] == "skip": cmd_skip(a[1], a[2] if len(a) > 2 else "")
