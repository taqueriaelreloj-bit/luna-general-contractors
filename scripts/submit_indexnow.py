"""Send only changed public URLs from a successful GitHub Pages deployment."""
from collections import Counter
from html import unescape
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


class PublishedCopy:
    """Check the actual HTML in the Pages archive without fetching the site again."""

    def __init__(self, listed):
        areas = {"addison", "aledo", "benbrook", "denton", "flower-mound", "highland-village", "weatherford"}
        areas.update(url.rsplit("/", 1)[-1].removesuffix("-roofing.html")
                     for url in listed if url and url.endswith("-roofing.html"))
        pattern = "|".join(re.escape(city).replace(r"\-", "[ -]") for city in sorted(areas, key=len, reverse=True))
        self.city = re.compile(r"\b(?:" + pattern + r")\b", re.I)
        self.exclude = re.compile(
            r"<!-- page-lead-layout:start -->.*?<!-- page-lead-layout:end -->"
            r"|<(nav|form|script|style|svg|noscript)\b[^>]*>.*?</\1>", re.S | re.I)
        self.counts = Counter()
        self.pages = {}
        self.references = set()
        self.plans = self.requests = 0

    def add(self, path, data):
        body = data.partition(b"<main")[2].partition(b"</main>")[0].decode("utf-8", errors="replace")
        self.plans += "<p data-luna-plan>" in body
        self.requests += "<p data-luna-request>" in body
        self.references.update(re.findall(r'href="/?([a-z0-9-]+\.html)(?=[?#"])', body))
        passages = set()
        for _, value in re.findall(r"<(p|li|h[23]|summary)\b[^>]*>(.*?)</\1>", self.exclude.sub("", body), re.S | re.I):
            text = unescape(re.sub(r"<[^>]*>", " ", value)).lower()
            normalized = re.sub(r"[^a-z0-9]+", " ", self.city.sub("city", text)).strip()
            if len(normalized.split()) >= 12:
                passages.add(normalized)
        self.pages[path] = passages
        self.counts.update(passages)

    def report(self):
        totals = {path: sum(self.counts[p] == 1 for p in items) for path, items in self.pages.items()}
        low = [path for path, count in totals.items() if count < 4]
        missing = sorted(self.references - self.pages.keys())
        print(f"Rendered planning details: {self.plans}. Estimate prompts: {self.requests}.")
        print(f"Published copy: {len(totals) - len(low)}/{len(totals)} pages with four distinct passages or more.")
        print(f"Internal HTML destinations in main: {len(self.references)}. Missing from inventory: {len(missing)}.")
        if low or missing:
            print(f"Review copy: {low[:10]}. Review links: {missing[:10]}.")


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
        audit = PublishedCopy(listed)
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
                audit.add(path, data)
                openings += b"<p data-luna-opening" in data
                answers += b'class="luna-answer"' in data
                cover = re.search(br'<a class="luna-cover"[^>]*>\s*<img [^>]*?src="([^"]+)"', data)
                if cover:
                    covers.append(cover[1])
    if HOME not in pages:
        raise ValueError("Missing canonical homepage in the published artifact")
    audit.report()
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
