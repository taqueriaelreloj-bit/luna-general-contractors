from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET
import re
import sys

ROOT = Path.cwd()
URLS = {urlsplit(node.text).path for node in ET.parse("sitemap.xml").findall(".//{*}loc")}
FRONT = b"---\nlayout: city-directory\n---\n"

def src(path):
    return ROOT / (path.lstrip("/") or "index.html")

class Directory(HTMLParser):
    def __init__(self):
        super().__init__()
        self.directories = 0
        self.depth = 0
        self.links = []
        self.scripts = 0
        self.stylesheets = 0
        self.doc = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.doc += 1
        if tag == "script" and attrs.get("src") == "/city-service-directory.js":
            self.scripts += 1
        if tag == "link" and attrs.get("href") == "/city-service-directory.css":
            self.stylesheets += 1
        if tag == "details" and attrs.get("id") == "directorio-luna":
            self.directories += 1
            self.depth += 1
        elif self.depth:
            if tag == "details":
                self.depth += 1
            if tag == "a":
                self.links.append(attrs.get("href"))

    def handle_endtag(self, tag):
        if tag == "details" and self.depth:
            self.depth -= 1


from concurrent.futures import ThreadPoolExecutor
from gzip import decompress
from urllib.request import Request, urlopen
from time import sleep

def inspect_live(path):
    url = "https://lunageneralcontractors.com" + path
    for attempt in range(3):
        try:
            request = Request(url, headers={"User-Agent": "Luna-Site-Verification/1.0", "Accept-Encoding": "gzip"})
            with urlopen(request, timeout=25) as resp:
                if resp.status != 200 or resp.url != url:
                    raise ValueError(f"Unexpected final URL or status: {resp.status} {resp.url}")
                data = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip":
                    data = decompress(data)
            source = data.decode("utf-8-sig")
            check = Directory()
            check.feed(source)
            check.close()
            if (check.doc, check.directories, check.depth, check.scripts, check.stylesheets) != (1, 1, 0, 1, 1):
                raise ValueError(f"Unexpected directory or assets: {check.doc}, {check.directories}, {check.scripts}, {check.stylesheets}")
            if set(check.links) != URLS or len(check.links) != len(URLS):
                raise ValueError(f"Incorrect links ({len(check.links)} total, {len(set(check.links))} unique)")
            if "View all cities and services" not in source:
                raise ValueError("English directory label missing")
            return None
        except Exception as error:
            if attempt == 2:
                return (path, str(error))
            sleep(2 ** (attempt + 1))
with ThreadPoolExecutor(max_workers=5) as pool:
    failures = [res for res in pool.map(inspect_live, sorted(URLS)) if res]
for item in failures[:30]:
    print("Failed", item)
print(f"Public HTML verified: {len(URLS)-len(failures)}/{len(URLS)} canonical URLs, each with exactly {len(URLS)} unique directory links.")
if failures:
    raise SystemExit(1)
