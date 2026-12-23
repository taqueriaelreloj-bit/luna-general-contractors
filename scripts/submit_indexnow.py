"""Send only changed public URLs from a successful GitHub Pages deployment."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tarfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen
from xml.etree import ElementTree

from reconcile_sitemap import DOMAIN, Metadata, NS

HOST = DOMAIN.removeprefix("https://")
KEY_PATH = "indexnow-key.txt"
ENDPOINT = "https://www.bing.com/indexnow"
HOME = DOMAIN + "/"


def inventory(archive):
    pages = {}
    openings = answers = 0
    covers = []
    with tarfile.open(archive, "r:") as site:
        files = {item.name.removeprefix("./"): item for item in site if item.isfile()}
        key = site.extractfile(files[KEY_PATH]).read().decode().strip()
        if not re.fullmatch(r"[a-zA-Z0-9-]{8,128}", key):
            raise ValueError("Invalid deployed IndexNow verification file")
        sitemap = ElementTree.parse(site.extractfile(files["sitemap.xml"]))
        listed = {node.text for node in sitemap.findall(f"{{{NS}}}url/{{{NS}}}loc")}
        for path, member in files.items():
            if not path.lower().endswith(".html") or path.startswith(("/", ".")):
                continue
            route = path.removesuffix("index.html") if path.split("/")[-1] == "index.html" else path
            url = HOME + quote(route, safe="/-._~")
            data = site.extractfile(member).read()
            head = re.split(br"</head\s*>", data, maxsplit=1, flags=re.I)[0]
            meta = Metadata(head.decode("utf-8", errors="replace"))
            directives = set(re.split(r"[,\s]+", ",".join(meta.robots).lower()))
            if directives & {"noindex", "none"}:
                continue
            if meta.canonicals == [url] or (not meta.canonicals and url in listed):
                pages[url] = hashlib.sha256(data).hexdigest()
                openings += b"<p data-luna-opening" in data
                answers += b'class="luna-answer"' in data
                cover = re.search(br'<a class="luna-cover"[^>]*>\s*<img [^>]*?src="([^"]+)"', data)
                if cover:
                    covers.append(cover[1])
    if HOME not in pages:
        raise ValueError("Missing canonical homepage in the published artifact")
    print(f"Published HTML: {openings} custom openings and {answers} project answers.", flush=True)
    print(f"Local covers: {len(covers)} pages, {len(set(covers))} distinct image paths.", flush=True)
    return key, pages


def request(request_or_url, verify_key=False):
    for attempt in range(5):
        delay = 5 * (2 ** attempt)
        try:
            with urlopen(request_or_url, timeout=30) as response:
                return response.status, response.read()
        except HTTPError as error:
            transient = error.code in {408, 429, 500, 502, 503, 504} or (verify_key and error.code == 404)
            if not transient or attempt == 4:
                raise
            retry_after = error.headers.get("Retry-After", "")
            if retry_after.isdigit():
                delay = max(delay, int(retry_after))
            if delay > 120:
                raise
        except (URLError, TimeoutError):
            if attempt == 4:
                raise
        time.sleep(delay)


def submit(urls, key):
    key_url = HOME + KEY_PATH
    _, body = request(key_url, verify_key=True)
    if body.decode().strip() != key:
        raise ValueError("The live verification file does not match the deployed key")
    for start in range(0, len(urls), 10000):
        batch = urls[start:start + 10000]
        payload = {"host": HOST, "key": key, "keyLocation": key_url, "urlList": batch}
        message = Request(ENDPOINT, data=json.dumps(payload).encode(),
                          headers={"Content-Type": "application/json; charset=utf-8"})
        status, _ = request(message)
        if status not in {200, 202}:
            raise RuntimeError(f"Unexpected IndexNow response: HTTP {status}")
        print(f"Bing IndexNow: HTTP {status} for {len(batch)} URL(s).", flush=True)
        if len(batch) <= 20:
            for url in batch:
                print(url)


def main():
    archive, state_path = map(Path, sys.argv[1:])
    state = json.loads(state_path.read_text())
    deployment = [os.environ["DEPLOYED_AT"], int(os.environ["PAGES_RUN_ID"])]
    if state["deployment"] and deployment <= state["deployment"]:
        print("This deployment has already been processed or was superseded.")
        return

    key, current = inventory(archive)
    previous = state["pages"]
    if state["deployment"] is None:
        # The sitemap already covers existing pages. Verify setup with the updated homepage.
        changed = [HOME]
    else:
        changed = sorted(url for url in previous.keys() | current.keys()
                         if previous.get(url) != current.get(url))
    print(f"Published inventory: {len(current)} pages. Changed URLs: {len(changed)}.", flush=True)
    if changed:
        submit(changed, key)
    state_path.write_text(json.dumps({"deployment": deployment, "pages": current},
                                     indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
