#!/usr/bin/env python3
"""Saint Manifest studio: pull Instagram + ads data from the Graph API.
Usage: python3 sync.py <out_dir> [previous live.json]
Writes <out_dir>/live.json and <out_dir>/live.jpg (thumbnail sprite).
Auth is injected by the network proxy; no token is read or stored here."""
import json, sys, os, io, urllib.request, urllib.parse, datetime
G = "https://graph.facebook.com/v21.0"
IG = "17841410694415722"; ACT = "act_38299585"
TW, TH, COLS = 180, 240, 10

def get(path, **q):
    url = path if path.startswith("http") else G + "/" + path + ("?" + urllib.parse.urlencode(q) if q else "")
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.load(r)

def pages(path, **q):
    d = get(path, **q); out = list(d.get("data", []))
    while d.get("paging", {}).get("next"):
        d = get(d["paging"]["next"]); out += d.get("data", [])
    return out

def _ts(m): return datetime.datetime.fromisoformat(m["timestamp"].replace("+0000", "+00:00"))

def tryget(fn, *a, **k):
    try: return fn(*a, **k)
    except Exception as e: return {"error": str(e)[:200]}

out_dir = sys.argv[1]; prev = {}
if len(sys.argv) > 2 and os.path.exists(sys.argv[2]):
    prev = json.load(open(sys.argv[2]))
now = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()[:19] + "Z"
today = now[:10]

prof = get(IG, fields="username,name,biography,website,followers_count,follows_count,media_count")
hist = [h for h in prev.get("history", []) if h["d"] != today]
hist.append({"d": today, "followers": prof["followers_count"], "following": prof["follows_count"], "posts": prof["media_count"]})

media = pages(IG + "/media", fields="id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink,media_url,thumbnail_url,children{media_type,media_url,thumbnail_url}", limit=50)

# comments on the 40 newest posts that have any
comments = []
for m in media[:40]:
    if m.get("comments_count"):
        cs = tryget(pages, m["id"] + "/comments", fields="id,text,timestamp,like_count,replies{text,timestamp}", limit=50)
        if isinstance(cs, list):
            for c in cs:
                comments.append({"id": c["id"], "post": m["id"], "text": c.get("text", ""), "t": c.get("timestamp"),
                                 "likes": c.get("like_count", 0), "replies": len(c.get("replies", {}).get("data", []))})

# insights per post (needs instagram_manage_insights; recorded as locked if refused)
locked = []
ins = {}
probe = tryget(get, media[0]["id"] + "/insights", metric="reach,saved,shares,total_interactions")
if "error" in probe: locked.append("instagram_manage_insights")
else:
    for m in media[:60]:
        r = tryget(get, m["id"] + "/insights", metric="reach,saved,shares,total_interactions" + (",views" if m["media_type"] == "VIDEO" else ""))
        if "data" in r: ins[m["id"]] = {x["name"]: x["values"][0]["value"] for x in r["data"]}
# account: last 28 days, daily reach, follower make-up, when followers are online (Instagram reports hours in Pacific time)
acct = {}
if "instagram_manage_insights" not in locked:
    _u = int(datetime.datetime.now(datetime.timezone.utc).timestamp()); _s = _u - 28 * 86400
    r = tryget(get, IG + "/insights", metric="reach,profile_views,accounts_engaged,total_interactions,website_clicks", period="day", metric_type="total_value", since=_s, until=_u)
    acct["d28"] = {x["name"]: (x.get("total_value") or {}).get("value", 0) for x in r.get("data", [])} if isinstance(r, dict) else {}
    r = tryget(get, IG + "/insights", metric="reach", period="day", since=_s, until=_u)
    acct["reach"] = [{"d": v["end_time"][:10], "v": v["value"]} for v in (r.get("data") or [{}])[0].get("values", [])] if isinstance(r, dict) and r.get("data") else []
    acct["demo"] = {}
    for b in ("age", "gender", "city", "country"):
        r = tryget(get, IG + "/insights", metric="follower_demographics", period="lifetime", metric_type="total_value", breakdown=b)
        try:
            res = r["data"][0]["total_value"]["breakdowns"][0]["results"]
            acct["demo"][b] = sorted([[x["dimension_values"][0], x["value"]] for x in res], key=lambda t: -t[1])[:8]
        except Exception: pass
    r = tryget(get, IG + "/insights", metric="online_followers", period="lifetime")
    try:
        vals = [v["value"] for v in r["data"][0]["values"] if v.get("value")]
        acct["onlinePT"] = [round(sum(int(v.get(str(h), 0)) for v in vals) / len(vals)) for h in range(24)] if vals else []
    except Exception: pass
t = tryget(get, IG + "/tags", fields="id", limit=1)
if "error" in t: locked.append("instagram_manage_comments")

# ads
camps = tryget(pages, ACT + "/campaigns", fields="id,name,status,objective,created_time", limit=50)
ads = {"campaigns": []}
if isinstance(camps, list):
    for c in camps:
        r = tryget(get, c["id"] + "/insights", fields="spend,impressions,reach,clicks,ctr,cpc,actions", date_preset="maximum")
        row = (r.get("data") or [{}])[0] if isinstance(r, dict) else {}
        acts = {a["action_type"]: float(a["value"]) for a in row.get("actions", [])}
        ads["campaigns"].append({"id": c["id"], "name": c["name"], "status": c["status"], "objective": c.get("objective", ""),
            "created": c.get("created_time", "")[:10], "spend": float(row.get("spend", 0)), "impr": int(row.get("impressions", 0)),
            "reach": int(row.get("reach", 0)), "clicks": int(row.get("clicks", 0)), "lpv": acts.get("landing_page_view", 0),
            "atc": acts.get("add_to_cart", acts.get("offsite_conversion.fb_pixel_add_to_cart", 0)),
            "purch": acts.get("purchase", acts.get("offsite_conversion.fb_pixel_purchase", 0))})
    d = tryget(get, ACT + "/insights", fields="spend,clicks,impressions", time_increment=1, date_preset="last_30d")
    ads["daily"] = [{"d": x["date_start"], "spend": float(x.get("spend", 0)), "clicks": int(x.get("clicks", 0))} for x in d.get("data", [])] if isinstance(d, dict) else []

# thumbnail sprite
from PIL import Image
def src(m):
    if m["media_type"] == "VIDEO": return m.get("thumbnail_url")
    if m["media_type"] == "CAROUSEL_ALBUM":
        ch = m.get("children", {}).get("data", [{}])[0]
        return ch.get("thumbnail_url") if ch.get("media_type") == "VIDEO" else ch.get("media_url") or m.get("media_url")
    return m.get("media_url")
rows = (len(media) + COLS - 1) // COLS
sheet = Image.new("RGB", (COLS * TW, rows * TH), (240, 240, 240))
for i, m in enumerate(media):
    u = src(m)
    if not u: continue
    try:
        im = Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB")
        w, h = im.size; s = max(TW / w, TH / h)
        im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
        l, tp = (im.width - TW) // 2, (im.height - TH) // 2
        sheet.paste(im.crop((l, tp, l + TW, tp + TH)), ((i % COLS) * TW, (i // COLS) * TH))
    except Exception: pass
sheet.save(os.path.join(out_dir, "live.jpg"), quality=78, optimize=True, progressive=True)

# large images for the in-app viewer: every cover, plus all slides of carousels from the last 120 days
HW, HH, HC, HPER = 480, 600, 4, 16
cut = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=120)
hd_list, hd_of = [], {}
for m in media:
    urls = [src(m)]
    if m["media_type"] == "CAROUSEL_ALBUM" and _ts(m) > cut:
        urls = [c.get("thumbnail_url") if c.get("media_type") == "VIDEO" else c.get("media_url") for c in m.get("children", {}).get("data", [])] or urls
    hd_of[m["id"]] = []
    for u in urls:
        if u: hd_of[m["id"]].append(len(hd_list)); hd_list.append(u)
os.makedirs(os.path.join(out_dir, "hd"), exist_ok=True)
for k in range(0, len(hd_list), HPER):
    chunk = hd_list[k:k + HPER]; rows_ = (len(chunk) + HC - 1) // HC
    sh = Image.new("RGB", (HC * HW, rows_ * HH), (17, 17, 17))
    for j, u in enumerate(chunk):
        try:
            im = Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB")
            w, h = im.size; sc = max(HW / w, HH / h)
            im = im.resize((round(w * sc), round(h * sc)), Image.LANCZOS)
            l, tp = (im.width - HW) // 2, (im.height - HH) // 2
            sh.paste(im.crop((l, tp, l + HW, tp + HH)), ((j % HC) * HW, (j // HC) * HH))
        except Exception: pass
    sh.save(os.path.join(out_dir, "hd", "%d.jpg" % (k // HPER)), quality=74, optimize=True, progressive=True)

# shop: Prodigi print-on-demand orders, without names or addresses
shop = {"orders": [], "products": {}}
try:
    url = "https://api.prodigi.com/v4.0/orders?top=50"; po = []
    while url:
        d = json.load(urllib.request.urlopen(url, timeout=60)); po += d.get("orders", [])
        url = d.get("nextUrl") if d.get("hasMore") else None
    for o in po:
        if "test" in (o.get("recipient", {}).get("name") or "").lower(): continue
        cost = sum(float(c["totalCost"]["amount"]) for c in o.get("charges", []))
        skus = [i["sku"] for i in o.get("items", []) for _ in range(i.get("copies", 1))]
        shop["orders"].append({"d": o["created"][:10], "ref": o.get("merchantReference", ""), "stage": o["status"]["stage"],
            "country": o.get("recipient", {}).get("address", {}).get("countryCode", ""), "skus": skus, "cost": round(cost, 2),
            "ship": o.get("shippingMethod", "")})
        for sk in set(skus):
            if sk not in shop["products"]:
                pr = tryget(get, "https://api.prodigi.com/v4.0/products/" + sk)
                shop["products"][sk] = (pr.get("product") or {}).get("description", sk) if isinstance(pr, dict) else sk
except Exception as e:
    shop["error"] = str(e)[:200]


# trial reels: Instagram shows them to non-followers only and keeps them off the grid.
# The API does not flag them, so mark a reel as a trial when another post with the same caption went up within an hour and got more likes.
import re as _re
def _norm(c): return _re.sub(r"\W+", "", (c or "").lower())[:50]
def _ts(m): return datetime.datetime.fromisoformat(m["timestamp"].replace("+0000", "+00:00"))
trial = set()
for a in media:
    if a["media_type"] != "VIDEO": continue
    if "trial reel" in (a.get("caption") or "").lower(): trial.add(a["id"]); continue
    for b in media:
        if b is a or _norm(b.get("caption")) != _norm(a.get("caption")) or not _norm(a.get("caption")): continue
        if abs((_ts(a) - _ts(b)).total_seconds()) < 3600 and (a.get("like_count", 0), a["id"]) < (b.get("like_count", 0), b["id"]):
            trial.add(a["id"]); break
# reference accounts (other brands the team learns from), via Business Discovery
refs = {}
_rh = []
if len(sys.argv) > 3 and os.path.exists(sys.argv[3]):
    try: _rh = [str(h).strip().lstrip("@").lower() for h in json.load(open(sys.argv[3]))][:20]
    except Exception: _rh = []
_rh = [h for h in dict.fromkeys(_rh) if _re.fullmatch(r"[a-z0-9._]{1,30}", h)]
RW, RH, RC = 160, 200, 10
_rimgs = []
for h in _rh:
    try:
        bd = get(IG, fields="business_discovery.username(%s){username,name,followers_count,media_count,media.limit(30){caption,like_count,comments_count,media_type,permalink,timestamp,media_url,thumbnail_url}}" % h)["business_discovery"]
    except Exception as e:
        refs[h] = {"err": "Not found, or not a business or creator account"}; continue
    ms = []
    for m in bd.get("media", {}).get("data", []):
        u = m.get("thumbnail_url") if m.get("media_type") == "VIDEO" else m.get("media_url")
        ms.append({"t": m.get("timestamp"), "cap": (m.get("caption") or "")[:600], "likes": m.get("like_count", 0), "com": m.get("comments_count", 0),
                   "url": m.get("permalink", ""), "k": {"IMAGE": "post", "VIDEO": "reel", "CAROUSEL_ALBUM": "car"}.get(m.get("media_type"), "post"), "i": len(_rimgs)})
        _rimgs.append(u)
    refs[h] = {"name": bd.get("name") or "", "followers": bd.get("followers_count", 0), "posts": bd.get("media_count", 0), "media": ms}
if _rimgs:
    _rows = (len(_rimgs) + RC - 1) // RC
    _sh = Image.new("RGB", (RC * RW, _rows * RH), (235, 235, 235))
    for i, u in enumerate(_rimgs):
        if not u: continue
        try:
            im = Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB")
            w, hh = im.size; s = max(RW / w, RH / hh)
            im = im.resize((round(w * s), round(hh * s)), Image.LANCZOS)
            l, tp = (im.width - RW) // 2, (im.height - RH) // 2
            _sh.paste(im.crop((l, tp, l + RW, tp + RH)), ((i % RC) * RW, (i // RC) * RH))
        except Exception: pass
    _sh.save(os.path.join(out_dir, "refs.jpg"), quality=75, optimize=True, progressive=True)

kind = {"IMAGE": "post", "VIDEO": "reel", "CAROUSEL_ALBUM": "car"}
live = {"asOf": now, "profile": {k: prof.get(k) for k in ["username", "name", "biography", "website", "followers_count", "follows_count", "media_count"]},
    "history": hist[-400:], "locked": locked, "sprite": {"w": TW, "h": TH, "cols": COLS},
    "media": [{"id": m["id"], "i": i, "k": kind.get(m["media_type"], "post"), "t": m["timestamp"], "cap": (m.get("caption") or "")[:2200],
               "likes": m.get("like_count", 0), "com": m.get("comments_count", 0), "url": m.get("permalink", ""),
               "n": len(m.get("children", {}).get("data", [])) or 1, **({"trial": 1} if m["id"] in trial else {}), "hd": hd_of.get(m["id"], []), **({"ins": ins[m["id"]]} if m["id"] in ins else {})} for i, m in enumerate(media)],
    "comments": comments, "acct": acct, "refs": refs, "refsprite": {"w": RW, "h": RH, "cols": RC}, "ads": ads, "shop": shop, "hd": {"w": HW, "h": HH, "cols": HC, "per": HPER, "n": len(hd_list)}}
json.dump(live, open(os.path.join(out_dir, "live.json"), "w"), ensure_ascii=False, separators=(",", ":"))
print("ok", len(media), "posts", len(comments), "comments", len(ads["campaigns"]), "campaigns", "locked:", locked)
