from __future__ import annotations

from pathlib import Path
import csv
import json
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://lunageneralcontractors.com"
INDEX_PAGES = {"service-areas.html", "services-by-city.html", "articles.html"}
ARTICLE_PAGES = {
    "commercial-construction-planning-dallas.html",
    "drywall-repair-after-water-damage-grand-prairie.html",
    "fence-replacement-cost-cedar-hill.html",
    "flooring-options-mansfield.html",
    "roofing-insurance-claim-fort-worth.html",
}
PRIMARY_SERVICE_PAGES = {
    "roofing.html",
    "mitigation.html",
    "insurance-claims.html",
    "kitchens.html",
    "bathrooms.html",
    "flooring.html",
    "painting.html",
    "drywall.html",
    "siding.html",
    "carpentry.html",
    "fencing.html",
    "commercial.html",
}
PRIMARY_PAGES = {"index.html", "es.html", "projects.html"} | PRIMARY_SERVICE_PAGES
CLASSIFICATIONS = ROOT / "seo" / "sitemap-exclusions.csv"
HELD_CLASSIFICATIONS = {"hold-low-content", "hold-template-family"}


def held_pages() -> set[str]:
    with CLASSIFICATIONS.open(newline="", encoding="utf-8") as handle:
        return {
            row["path"].strip()
            for row in csv.DictReader(handle)
            if row["classification"].strip() in HELD_CLASSIFICATIONS
        }


def common_errors(path: Path, expected_canonical: str) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="replace")
    errors: list[str] = []
    for marker in (
        "<title>",
        'name="description"',
        'name="robots"',
        'rel="canonical"',
        "<h1",
        "application/ld+json",
    ):
        if marker not in text:
            errors.append(f"missing {marker}")
    if text.count("<h1") != 1:
        errors.append(f"expected one H1, found {text.count('<h1')}")
    canonical = re.search(r'rel="canonical" href="([^"]+)"', text)
    if canonical and canonical.group(1) != expected_canonical:
        errors.append(f"canonical mismatch: {canonical.group(1)}")
    return errors


def parsed_schema_types(text: str) -> tuple[set[str], list[str]]:
    types: set[str] = set()
    errors: list[str] = []
    blocks = re.findall(
        r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',
        text,
        re.I | re.S,
    )

    def collect(value: object) -> None:
        if isinstance(value, dict):
            schema_type = value.get("@type")
            if isinstance(schema_type, str):
                types.add(schema_type)
            elif isinstance(schema_type, list):
                types.update(item for item in schema_type if isinstance(item, str))
            for child in value.values():
                collect(child)
        elif isinstance(value, list):
            for child in value:
                collect(child)

    for number, block in enumerate(blocks, start=1):
        try:
            collect(json.loads(block))
        except json.JSONDecodeError as exc:
            errors.append(f"invalid JSON-LD block {number}: {exc.msg}")
    return types, errors


def validate_generated(path: Path, allow_noindex: bool = False) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="replace")
    errors = common_errors(path, f"{DOMAIN}/{path.name}")
    if 'tel:+18177845998' not in text:
        errors.append("missing telephone link")
    if path.name not in INDEX_PAGES:
        for schema in ("BreadcrumbList", "LocalBusiness", "GeneralContractor"):
            if schema not in text:
                errors.append(f"missing {schema} schema")
    if path.name not in INDEX_PAGES | ARTICLE_PAGES and "FAQPage" not in text:
        errors.append("missing FAQPage schema")
    if "noindex" in text.lower() and not allow_noindex:
        errors.append("unexpected noindex")
    _, schema_errors = parsed_schema_types(text)
    return errors + schema_errors


def validate_primary(path: Path) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="replace")
    canonical = DOMAIN + "/" if path.name == "index.html" else f"{DOMAIN}/{path.name}"
    errors = common_errors(path, canonical)
    for marker in ('property="og:image"', 'name="twitter:card"'):
        if marker not in text:
            errors.append(f"missing {marker}")
    types, schema_errors = parsed_schema_types(text)
    errors.extend(schema_errors)
    if path.name in PRIMARY_SERVICE_PAGES:
        for schema_type in ("Service", "BreadcrumbList"):
            if schema_type not in types:
                errors.append(f"missing {schema_type} schema")
    elif path.name == "projects.html" and "ImageGallery" not in types:
        errors.append("missing ImageGallery schema")
    elif path.name == "index.html":
        for schema_type in ("LocalBusiness", "GeneralContractor", "WebPage", "FAQPage"):
            if schema_type not in types:
                errors.append(f"missing {schema_type} schema")
    elif path.name == "es.html":
        for schema_type in ("LocalBusiness", "GeneralContractor", "WebPage"):
            if schema_type not in types:
                errors.append(f"missing {schema_type} schema")
    return errors


def validate_robots(path: Path) -> list[str]:
    if not path.exists():
        return ["file not found"]
    text = path.read_text(encoding="utf-8", errors="replace").replace("\r\n", "\n")
    errors: list[str] = []
    if f"Sitemap: {DOMAIN}/sitemap.xml" not in text:
        errors.append("missing sitemap declaration")
    if re.search(r"(?im)^Disallow:\s*/\s*$", text):
        errors.append("blocks the entire site")
    for agent in ("OAI-SearchBot", "ChatGPT-User"):
        if f"User-agent: {agent}\nAllow: /" not in text:
            errors.append(f"missing explicit allow rule for {agent}")
    return errors


def validate_page_copy(urls: list[str]) -> list[str]:
    """Check editorial copy independently of titles, contact blocks and city names."""
    from collections import Counter
    from html import escape, unescape

    names = {url.removeprefix(DOMAIN + "/") or "index.html" for url in urls}
    answers = json.loads((ROOT / "_data/project_questions.json").read_text(encoding="utf-8"))
    openings = json.loads((ROOT / "_data/page_openings.json").read_text(encoding="utf-8"))
    scopes = json.loads((ROOT / "_data/project_scope.json").read_text(encoding="utf-8"))
    cities = {p.removesuffix("-roofing.html") for p in names if p.endswith("-roofing.html")}
    cities.update({"addison", "aledo", "benbrook", "denton", "flower-mound", "highland-village", "weatherford"})
    pattern = "|".join(city.replace("-", "[ -]") for city in sorted(cities, key=len, reverse=True))
    city_re = re.compile(r"\b(?:" + pattern + r")\b", re.I)
    exclude = re.compile(
        r"<!-- page-lead-layout:start -->.*?<!-- page-lead-layout:end -->"
        r"|<(nav|form|script|style|svg|noscript)\b[^>]*>.*?</\1>", re.S | re.I
    )

    def normalize(text: str) -> str:
        text = unescape(re.sub(r"<[^>]*>", " ", text)).lower()
        return re.sub(r"[^a-z0-9]+", " ", city_re.sub("city", text)).strip()

    errors = []
    layout = (ROOT / "_layouts/city-directory.html").read_text(encoding="utf-8")
    if "site.data.project_questions" not in layout or "tip.answer" not in layout:
        errors.append("City layout does not render project questions")
    if "site.data.page_openings" not in layout or "data-luna-opening" not in layout:
        errors.append("City layout does not render the individual openings")
    if "site.data.project_scope" not in layout or "scope.plan" not in layout or "scope.request" not in layout:
        errors.append("City layout does not render the project planning and estimate copy")
    for name in sorted((openings.keys() | answers.keys() | scopes.keys()) - names):
        errors.append(f"{name}: editorial copy has no sitemap URL")
    prefixes = tuple(city + "-" for city in cities)
    local = {name for name in names if name.removesuffix(".html") in cities or name.startswith(prefixes)}
    for name in sorted(local - scopes.keys()):
        errors.append(f"{name}: missing planning detail or estimate prompt")
    for name in sorted(local - answers.keys()):
        errors.append(f"{name}: missing local project question")
    for name in sorted(openings.keys() - local):
        errors.append(f"{name}: unexpected local introduction")
    introductions = {}
    for field in ("question", "answer"):
        copy = [normalize(item[field]) for item in answers.values()]
        if len(copy) != len(set(copy)) or "" in copy:
            errors.append(f"Empty or duplicate project {field}")
    planning = set()
    for name, scope in scopes.items():
        for field in ("plan", "request"):
            value = normalize(scope.get(field, ""))
            if len(value.split()) < 12 or value in planning:
                errors.append(f"{name}: short or repeated {field} copy")
            planning.add(value)
    passages = {}
    counts = Counter()
    for name in sorted(names):
        path = ROOT / name
        if path.parent != ROOT or not path.is_file():
            errors.append(f"{name}: missing source file")
            continue
        source = path.read_text(encoding="utf-8")
        match = re.search(r"<main\b[^>]*>(.*?)</main>", source, re.S | re.I)
        if not match:
            errors.append(f"{name}: no main content")
            continue
        body = exclude.sub("", match.group(1))
        if name in local:
            # Match the first paragraph under the heading, including the older Addison layout.
            tag = '<p class="hero-intro">' if name == "addison.html" else "<p>"
            hero = body.rpartition("</h1>")[2].partition("</section>")[0]
            _, found, tail = hero.partition(tag)
            current, end, _ = tail.partition("</p>")
            if not found or not end or not current.strip():
                errors.append(f"{name}: could not locate introduction")
                continue
            if name in openings:
                original = tag + current + "</p>"
                if source.count(original) != 1:
                    errors.append(f"{name}: ambiguous introduction match")
                current = escape(openings[name])
                body = body.replace(original, tag + current + "</p>", 1)
            lead = normalize(current)
            if len(lead.split()) < 12 or lead in introductions:
                errors.append(f"{name}: short introduction or duplicate of {introductions.get(lead)}")
            introductions[lead] = name
        if name in scopes:
            if "layout: city-directory" not in source[:80] or 'id="site-contact-heading"' not in body:
                errors.append(f"{name}: missing layout or final estimate section for project details")
            # The layout replaces these shared lines, which must not count as original copy.
            for standard in (
                "Scheduling, access, protection, materials, trade coordination, cleanup and any hidden conditions are reviewed before work begins.",
                "Tell us about your property and the work you have in mind. We can discuss the scope, access, material selections and next steps.",
                "Cuéntenos qué quiere cambiar en su propiedad. Revisaremos con usted el alcance del trabajo, el acceso y los materiales.",
            ):
                body = body.replace("<p>" + standard + "</p>", "")
        items = {normalize(m[2]) for m in re.finditer(r"<(p|li|h[23]|summary)\b[^>]*>(.*?)</\1>", body, re.S | re.I)}
        if name in answers:
            if "layout: city-directory" not in source[:80]:
                errors.append(f"{name}: missing layout for project answer")
            items.add(normalize(answers[name]["answer"]))
        if name in scopes:
            items.update(normalize(scopes[name][field]) for field in ("plan", "request"))
        passages[name] = {s for s in items if len(s.split()) >= 12}
        counts.update(passages[name])
    for name, items in passages.items():
        if sum(counts[item] == 1 for item in items) < 4:
            errors.append(f"{name}: needs four distinct passages of at least 12 words beyond city substitutions")
    # Report shared phrases separately: necessary product names can legitimately recur.
    phrases = Counter()
    for lead in introductions:
        words = lead.split()
        phrases.update({tuple(words[i:i+7]) for i in range(len(words) - 6)})
    print(f"Seven-word sequences shared across local introductions: {sum(n > 1 for n in phrases.values())}.")
    if not errors:
        print(f"Verified {len(planning)} distinct planning details and estimate prompts.")
        print(f"Four or more distinct passages verified on {len(passages)} URLs, "
              f"with {len(introductions)} distinct local introductions and {len(names & answers.keys())} project answers.")
    return errors


def main() -> int:
    manifest = ROOT / "seo-generated-manifest.txt"
    if not manifest.exists():
        print("SEO validation failed:\n- missing seo-generated-manifest.txt")
        return 1
    generated = [
        line.strip()
        for line in manifest.read_text(encoding="utf-8").splitlines()
        if line.strip().endswith(".html")
    ]
    held = held_pages()
    failures: list[str] = []
    for filename in generated:
        path = ROOT / filename
        if not path.exists():
            failures.append(f"{filename}: file not found")
            continue
        errors = validate_generated(path, allow_noindex=filename in held)
        if errors:
            failures.append(f"{filename}: " + "; ".join(errors))
    for filename in sorted(PRIMARY_PAGES):
        path = ROOT / filename
        if not path.exists():
            failures.append(f"{filename}: file not found")
            continue
        errors = validate_primary(path)
        if errors:
            failures.append(f"{filename}: " + "; ".join(errors))
    for error in validate_robots(ROOT / "robots.txt"):
        failures.append(f"robots.txt: {error}")
    try:
        tree = ET.parse(ROOT / "sitemap.xml")
        locs = [
            node.text
            for node in tree.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')
            if node.text
        ]
        failures.extend(validate_page_copy(locs))
        if len(locs) != len(set(locs)):
            failures.append("sitemap.xml: duplicate URLs found")
        for filename in generated:
            if filename in held:
                continue
            if f"{DOMAIN}/{filename}" not in locs:
                failures.append(f"{filename}: missing from sitemap.xml")
        for filename in PRIMARY_PAGES:
            url = DOMAIN + "/" if filename == "index.html" else f"{DOMAIN}/{filename}"
            if url not in locs:
                failures.append(f"{filename}: missing from sitemap.xml")
    except Exception as exc:
        failures.append(f"sitemap.xml: {exc}")
    if failures:
        print("SEO validation failed:")
        for failure in failures:
            print("-", failure)
        print(
            f"Checked {len(generated)} generated local SEO pages and "
            f"{len(PRIMARY_PAGES)} primary pages."
        )
        return 1
    print(
        f"SEO validation passed for {len(generated)} generated local SEO pages and "
        f"{len(PRIMARY_PAGES)} primary pages."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
