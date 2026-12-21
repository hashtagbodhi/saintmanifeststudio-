#!/usr/bin/env python3
"""Saint Manifest studio: publish queued posts and comment replies to Instagram.
Usage: python3 -I igpub.py <jobs.json> <media_dir> <results.json> [--dry]
jobs.json: {"posts":[{"id","kind":"Reel|Carousel|Post","as":"feed|story","cap","slides":[name..],"cover":name|null}],
            "replies":[{"cid","text"}], "hides":[{"cid"}]}
media_dir holds <name>.jpg and, for moving slides and reels, <name>.mp4.
--dry builds and checks every Instagram container but publishes nothing.
Auth: the network proxy injects the system-user token for graph.facebook.com. The Page token is
fetched at run time, used only in memory, and never printed or written."""
import json, sys, os, time, uuid, subprocess, urllib.request, urllib.parse, urllib.error

G = "https://graph.facebook.com/v21.0"
IG = "17841410694415722"; PAGE = "108450861419210"
jobs_f, mdir, out_f = sys.argv[1], sys.argv[2], sys.argv[3]
DRY = "--dry" in sys.argv

class ApiError(Exception): pass

def call(method, path, data=None, headers=None, raw=None, url=None):
    u = url or (G + "/" + path)
    if method == "GET" and data: u += ("&" if "?" in u else "?") + urllib.parse.urlencode(data)
    body = raw if raw is not None else (urllib.parse.urlencode(data).encode() if (data and method != "GET") else None)
    r = urllib.request.Request(u, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(r, timeout=300) as x: return json.load(x)
    except urllib.error.HTTPError as e:
        try: err = json.loads(e.read() or b"{}").get("error", {})
        except Exception: err = {}
        raise ApiError("%s (code %s)" % (err.get("error_user_msg") or err.get("message") or "HTTP %d" % e.code, err.get("code", e.code)))

PT = None
def page_token():
    global PT
    if PT is None: PT = call("GET", PAGE, {"fields": "access_token"})["access_token"]
    return PT

def host_image(path):
    """Upload as a hidden, temporary Page photo; return its public CDN address for Instagram to fetch."""
    b = uuid.uuid4().hex; img = open(path, "rb").read()
    body = b"".join(('--%s\r\nContent-Disposition: form-data; name="%s"\r\n\r\n%s\r\n' % (b, k, v)).encode()
                    for k, v in {"published": "false", "temporary": "true", "access_token": page_token()}.items())
    body += ('--%s\r\nContent-Disposition: form-data; name="source"; filename="i.jpg"\r\nContent-Type: image/jpeg\r\n\r\n' % b).encode() + img + ("\r\n--%s--\r\n" % b).encode()
    pid = call("POST", PAGE + "/photos", raw=body, headers={"Content-Type": "multipart/form-data; boundary=" + b})["id"]
    ims = call("GET", pid, {"fields": "images", "access_token": page_token()}).get("images", [])
    if not ims: raise ApiError("Facebook did not return the hosted image")
    return max(ims, key=lambda i: i["width"])["source"]

def prep_video(src, w, h):
    """Instagram wants H.264 + AAC; add a silent track when the file has none, and fit to w x h."""
    dst = src[:-4] + ".ig.mp4"
    if not os.path.exists(dst):
        has_a = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", src],
                               capture_output=True, text=True).stdout.strip()
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", src] + ([] if has_a else ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest"]) + [
            "-vf", "scale=%d:%d:force_original_aspect_ratio=decrease:flags=lanczos,pad=%d:%d:(ow-iw)/2:(oh-ih)/2,format=yuv420p" % (w, h, w, h),
            "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-r", "30", "-g", "60",
            "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-movflags", "+faststart", dst]
        subprocess.run(cmd, check=True)
    return dst

def video_container(src, fields):
    c = call("POST", IG + "/media", dict(fields, upload_type="resumable", access_token=page_token()))
    data = open(src, "rb").read()
    up = call("POST", None, url=c["uri"], raw=data, headers={"Authorization": "OAuth " + page_token(), "offset": "0", "file_size": str(len(data))})
    if not up.get("success"): raise ApiError("Video upload was refused")
    return c["id"]

def image_container(path, fields):
    return call("POST", IG + "/media", dict(fields, image_url=host_image(path)))["id"]

def wait(cid, limit=600):
    t0 = time.time()
    while True:
        s = call("GET", cid, {"fields": "status_code,status"})
        if s.get("status_code") == "FINISHED": return
        if s.get("status_code") in ("ERROR", "EXPIRED"): raise ApiError("Instagram could not process the media: " + s.get("status", "")[:160])
        if time.time() - t0 > limit: raise ApiError("Instagram took too long to process the media")
        time.sleep(5)

def media(name, ext):
    p = os.path.join(mdir, name + ext)
    if not os.path.exists(p): raise ApiError("Missing file " + name + ext)
    return p
def is_video(name): return os.path.exists(os.path.join(mdir, name + ".mp4"))

def publish_post(j):
    kind, story, cap, slides = j.get("kind"), j.get("as") == "story", j.get("cap", ""), j.get("slides") or []
    if not slides: raise ApiError("This post has no slides")
    made = []
    if story:
        for s in slides[:10]:
            if is_video(s): cid = video_container(prep_video(media(s, ".mp4"), 1080, 1920), {"media_type": "STORIES"})
            else: cid = image_container(media(s, ".jpg"), {"media_type": "STORIES"})
            made.append(cid)
    elif kind == "Reel":
        f = {"media_type": "REELS", "caption": cap, "share_to_feed": "true"}
        if j.get("cover") and os.path.exists(os.path.join(mdir, j["cover"] + ".jpg")): f["cover_url"] = host_image(media(j["cover"], ".jpg"))
        cid = video_container(prep_video(media(slides[0], ".mp4"), 1080, 1920), f)
        made.append(cid)
    elif len(slides) > 1:
        kids = []
        for s in slides[:10]:
            if is_video(s): kids.append(video_container(prep_video(media(s, ".mp4"), 1080, 1350), {"media_type": "VIDEO", "is_carousel_item": "true"}))
            else: kids.append(image_container(media(s, ".jpg"), {"is_carousel_item": "true"}))
        for k in kids: wait(k)
        made.append(call("POST", IG + "/media", {"media_type": "CAROUSEL", "children": ",".join(kids), "caption": cap})["id"])
    else:
        s = slides[0]
        if is_video(s): made.append(video_container(prep_video(media(s, ".mp4"), 1080, 1350), {"media_type": "REELS", "caption": cap, "share_to_feed": "true"}))
        else: made.append(image_container(media(s, ".jpg"), {"caption": cap}))
    for c in made: wait(c)
    if DRY: return {"ok": True, "dry": True, "containers": len(made)}
    ids = [call("POST", IG + "/media_publish", {"creation_id": c})["id"] for c in made]
    link = ""
    try: link = call("GET", ids[0], {"fields": "permalink"}).get("permalink", "")
    except ApiError: pass
    return {"ok": True, "mediaId": ids[0], "url": link, "n": len(ids)}

jobs = json.load(open(jobs_f)); res = {"posts": {}, "replies": {}, "hides": {}}
q = call("GET", IG + "/content_publishing_limit", {"fields": "quota_usage,config"}).get("data", [{}])[0]
left = q.get("config", {}).get("quota_total", 100) - q.get("quota_usage", 0)
for j in jobs.get("posts", []):
    if left <= 0: res["posts"][j["id"]] = {"ok": False, "err": "Instagram's daily posting limit is used up. It will go out on the next run."}; continue
    try: res["posts"][j["id"]] = publish_post(j); left -= 1
    except (ApiError, subprocess.CalledProcessError) as e: res["posts"][j["id"]] = {"ok": False, "err": str(e)[:300]}
for r in jobs.get("replies", []):
    try:
        if DRY: res["replies"][r["cid"]] = {"ok": True, "dry": True}; continue
        res["replies"][r["cid"]] = {"ok": True, "id": call("POST", r["cid"] + "/replies", {"message": r["text"]})["id"]}
    except ApiError as e: res["replies"][r["cid"]] = {"ok": False, "err": str(e)[:300]}
for h in jobs.get("hides", []):
    try:
        if DRY: res["hides"][h["cid"]] = {"ok": True, "dry": True}; continue
        call("POST", h["cid"], {"hide": "true"}); res["hides"][h["cid"]] = {"ok": True}
    except ApiError as e: res["hides"][h["cid"]] = {"ok": False, "err": str(e)[:300]}
json.dump(res, open(out_f, "w"), indent=1)
print(json.dumps({k: {i: ("ok" if v.get("ok") else "FAILED") for i, v in d.items()} for k, d in res.items()}))
