import asyncio, base64, collections, gzip, html, json, os, re, sys, time
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit, unquote
from xml.etree import ElementTree
from datetime import datetime, timezone
import aiohttp
from playwright.async_api import async_playwright
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

SITE = "https://lunageneralcontractors.com"
SCRIPTS = Path("tools/site-click-audit")
ACTIVATE = (SCRIPTS / "activate.js").read_text()
gate = asyncio.Semaphore(6)
cache = {}
responses, targets, pages, rows = {}, {}, {}, {}
started = datetime.now(timezone.utc).isoformat()
def log(*a):
    print(*a, flush=True)

def clean(url):
    return url.split("#", 1)[0]

async def get(session, address, render=False):
    u = clean(address)
    if u not in cache:
        cache[u] = asyncio.create_task(download(session, u, render))
    return await cache[u]

async def download(session, url, render):
    inside = urlsplit(url).hostname in ("lunageneralcontractors.com","www.lunageneralcontractors.com")
    body = b""
    info = {}
    for attempt in range(3 if inside else 2):
        try:
            async with gate:
                async with session.get(url, allow_redirects=True, timeout=aiohttp.ClientTimeout(total=25), headers={"User-Agent":"Mozilla/5.0 (compatible; LunaLinkAudit/1.0)"}) as resp:
                    typ = resp.headers.get("Content-Type","").split(";")[0]
                    if render or (inside and typ.startswith(("text/","application/javascript","application/json"))):
                        body = await resp.read()
                    else:
                        body = await resp.content.read(131072)
                    info = {"code":resp.status, "final":str(resp.url), "type":typ, "history":[[p.status,str(p.url)] for p in resp.history]}
                    if "html" in typ:
                        title = re.search(rb'<title\b[^>]*>(.*?)</title>',body,re.I|re.S)
                        if title: info["title"]=html.unescape(title[1].decode("utf-8","replace").strip())[:230]
                    if resp.status not in (429,500,502,503,504): break
        except Exception as e:
            info={"code":0,"final":url,"error":type(e).__name__+": "+str(e)[:180]}
        if attempt==0: await asyncio.sleep(1.5)
    responses[url]=info
    return info, body

async def audit():
    async with aiohttp.ClientSession(cookie_jar=aiohttp.DummyCookieJar(),connector=aiohttp.TCPConnector(limit=14),trust_env=True) as session:
        _,xml=await get(session,SITE+"/sitemap.xml",True)
        urls=[n.text.strip() for n in ElementTree.fromstring(xml).findall(".//{*}loc")]
        assert len(urls)==1009 and len(set(urls))==1009
        public=set(urls)
        async with async_playwright() as pw:
            browser=await pw.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True, args=["--no-sandbox","--disable-dev-shm-usage","--disable-ipc-flooding-protection"])
            context=await browser.new_context(viewport={"width":1366,"height":900},accept_downloads=False,service_workers="block")
            async def route(request_route):
                req=request_route.request
                if req.method!="GET" or urlsplit(req.url).hostname!="lunageneralcontractors.com" or req.resource_type not in ("document","script","stylesheet","xhr","fetch"):
                    return await request_route.abort()
                info,body=await get(session,req.url,True)
                if not info.get("code"): return await request_route.abort()
                await request_route.fulfill(status=info["code"],content_type=info.get("type") or "text/plain",body=body)
            await context.route("**/*",route)
            async def one(u):
                for attempt in range(3):
                    p = await context.new_page()
                    try:
                        res=await p.goto(u,wait_until="load",timeout=60000)
                        if not res or res.status!=200: raise ValueError("Source HTTP "+str(res.status if res else None))
                        if u.endswith("/gallery.html"):
                            await p.wait_for_selector('[data-general-gallery-open]',state="attached",timeout=30000)
                        d=await p.evaluate(ACTIVATE)
                        data=d.pop("links")
                        counts=collections.Counter(x[5] for x in data)
                        directory=[e for e in data if e[0]=="Directorio"]
                        if len(directory)!=len(public) or {e[3] for e in directory}!=public:
                            d["errors"].append(f"Directorio distinto al sitemap: {len(directory)} enlaces")
                        if len(directory) and sum(e[5]=="navegacion" for e in directory)<len(directory)*.95:
                            raise ValueError("Capture rate insufficient: "+str(counts))
                        sequence=[]
                        for entry in data:
                            k=tuple(entry)
                            if k not in rows: rows[k]=len(rows)
                            sequence.append(rows[k])
                        d["rows"]=sequence
                        pages[u]=d
                        break
                    except Exception as e:
                        if attempt==2: pages[u]={"error":str(e)[:400],"rows":[],"ids":[],"errors":[]}
                    finally: await p.close()
                if len(pages)%100==0: log("Pages audited",len(pages),"of",len(urls))
            # Fail early if the browser cannot observe default navigation.
            await one(urls[0])
            if "error" in pages[urls[0]]: raise RuntimeError(pages[urls[0]]["error"])
            log("Initial activation check",len(pages[urls[0]]["rows"]),"links")
            q=asyncio.Queue()
            for u in urls[1:]: q.put_nowait(u)
            async def worker():
                while not q.empty():
                    try: u=q.get_nowait()
                    except asyncio.QueueEmpty: return
                    await one(u)
            await asyncio.gather(*(worker() for _ in range(4)))
            await browser.close()
        wanted={clean(e[4] or e[3]) for e in rows if (e[4] or e[3]).startswith(("http://","https://"))}
        # Cache source documents and perform one fresh GET per remaining distinct target.
        await asyncio.gather(*(get(session,u) for u in sorted(wanted)))
        for u in wanted:
            meta=dict(responses[u])
            if u.startswith(SITE+"/") and u not in pages and "html" in meta.get("type",""):
                _,body=await get(session,u)
                meta["ids"]=[html.unescape(x.decode("utf-8","replace")) for x in re.findall(rb'\b(?:id|name)=["\x27]([^"\x27]+)["\x27]',body,re.I)]
            targets[u]=meta
        totals=collections.Counter()
        for p in pages.values(): totals["clicks"]+=len(p["rows"])
        log("Pages",len(pages),"attempts",totals["clicks"],"unique web resources",len(targets),"source errors",sum("error" in p for p in pages.values()))
        raw=json.dumps({"started":started,"finished":datetime.now(timezone.utc).isoformat(),"sitemap":urls,"pages":pages,"rows":list(rows),"targets":targets},ensure_ascii=False,separators=(",",":")).encode()
        key=AESGCM.generate_key(bit_length=256)
        pub=serialization.load_pem_public_key((SCRIPTS/"public.pem").read_bytes())
        wrap=pub.encrypt(key,padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None))
        nonce=os.urandom(12)
        sealed=wrap+nonce+AESGCM(key).encrypt(nonce,gzip.compress(raw,6),None)
        out=Path("audit-output");out.mkdir(exist_ok=True)
        (out/"result.enc").write_bytes(sealed)
        log("Encrypted output bytes",len(sealed))
asyncio.run(audit())
