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

if sys.argv[1] == "prepare":
    for url in sorted(URLS):
        path = src(url)
        data = path.read_bytes()
        if data.startswith(FRONT):
            continue
        if data.startswith(b"---") or len(re.findall(b"</head>", data)) != 1 or len(re.findall(b"</footer>", data)) != 1:
            raise ValueError(f"Inspect existing layout or markup in {path.name}: head={data.count(b'</head>')}, footer={data.count(b'</footer>')}")
        # Protect existing documentation or scripts containing Liquid delimiters.
        if b"{{" in data or b"{%" in data:
            if b"{% endraw %}" in data:
                raise ValueError(f"Inspect Liquid in {path.name}")
            data = b"{% raw %}" + data + b"{% endraw %}"
        path.write_bytes(FRONT + data)
    print(f"Prepared {len(URLS)} sitemap pages.")
else:
    for url in sorted(URLS):
        path = ROOT / "_site" / (url.lstrip("/") or "index.html")
        page = Directory()
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        if (page.doc, page.directories, page.depth, page.scripts, page.stylesheets) != (1, 1, 0, 1, 1) or set(page.links) != URLS or len(page.links) != len(URLS):
            raise ValueError(f"{path}: html={page.doc}, directories={page.directories}, links={len(page.links)}, scripts={page.scripts}, CSS={page.stylesheets}")
    print(f"Verified {len(URLS)} built HTML pages, each with {len(URLS)} unique sitemap links, one directory, one script and one stylesheet.")
