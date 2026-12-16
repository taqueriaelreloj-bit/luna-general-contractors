from __future__ import annotations

import argparse
import html
import json
from datetime import date
from pathlib import Path
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "luna_engine" / "content" / "projects"
DOMAIN = "https://lunageneralcontractors.com"
PHONE = "(817) 784-5998"
TODAY = date.today().isoformat()


def esc(value: object) -> str:
    return html.escape(str(value), quote=True)


def load_projects() -> list[dict]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    projects: list[dict] = []
    for path in sorted(DATA_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("status", "published") != "published":
            continue
        required = ["slug", "title", "city", "city_slug", "service", "service_slug", "summary", "problem", "solution"]
        missing = [key for key in required if not data.get(key)]
        if missing:
            raise SystemExit(f"{path}: missing required fields: {', '.join(missing)}")
        projects.append(data)
    return projects


def schema(data: dict) -> str:
    return '<script type="application/ld+json">' + json.dumps(data, separators=(",", ":")) + "</script>"


def absolute_url(value: str) -> str:
    return value if value.startswith(("http://", "https://")) else f"{DOMAIN}/{value.lstrip('/')}"


def image_is_available(value: str) -> bool:
    return value.startswith(("http://", "https://")) or (ROOT / value.lstrip("/")).is_file()


def render_project(project: dict) -> str:
    slug = project["slug"]
    url = f"{DOMAIN}/{slug}.html"
    title = project["title"]
    meta_title = project.get("meta_title", f"{title} | Luna")
    description = project.get("meta_description", project["summary"])
    city_url = f"{project['city_slug']}.html"
    service_url = f"{project['city_slug']}-{project['service_slug']}.html"
    declared_images = project.get("images", [])
    images = [img for img in declared_images if image_is_available(img["src"])]
    materials = project.get("materials", [])
    duration = project.get("duration", "Project schedule varied by scope and site conditions")
    completed = project.get("date_completed", TODAY)
    modified = project.get("date_modified", completed)

    representative = project.get("social_image")
    if representative and not image_is_available(representative):
        raise SystemExit(f"{slug}: social_image does not exist: {representative}")
    representative_alt = project.get("social_image_alt")
    if not representative and images:
        representative = images[0]["src"]
        representative_alt = images[0].get("alt", title)
    if not representative:
        candidate = f"assets/images/illustrations/page-owned/{slug}/{slug}-scene-01.webp"
        if image_is_available(candidate):
            representative = candidate
            representative_alt = f"Representative design concept for {title}"
    if not representative:
        raise SystemExit(f"{slug}: add a valid image or social_image before publishing")

    representative_url = absolute_url(representative)
    representative_alt = representative_alt or title
    image_schema = [
        {"@type": "ImageObject", "contentUrl": absolute_url(img["src"]), "caption": img.get("alt", title)}
        for img in images
    ]
    article_images = list(dict.fromkeys([representative_url, *[item["contentUrl"] for item in image_schema]]))
    article_schema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": title,
        "description": description,
        "datePublished": completed,
        "dateModified": modified,
        "mainEntityOfPage": url,
        "author": {"@type": "Organization", "name": "Luna General Contractors"},
        "publisher": {"@type": "Organization", "name": "Luna General Contractors", "url": f"{DOMAIN}/"},
        "about": [{"@type": "Service", "name": project["service"]}, {"@type": "City", "name": f"{project['city']}, Texas"}],
        "image": article_images,
    }
    breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{DOMAIN}/"},
            {"@type": "ListItem", "position": 2, "name": "Projects", "item": f"{DOMAIN}/projects.html"},
            {"@type": "ListItem", "position": 3, "name": title, "item": url},
        ],
    }
    structured_data = schema(article_schema) + schema(breadcrumb)
    if image_schema:
        gallery_schema = {
            "@context": "https://schema.org",
            "@type": "ImageGallery",
            "name": f"{title} Gallery",
            "associatedMedia": image_schema,
        }
        structured_data += schema(gallery_schema)

    gallery = "".join(
        f'<figure><img src="{esc(img["src"])}" alt="{esc(img.get("alt", title))}" loading="lazy" width="1200" height="900"><figcaption>{esc(img.get("caption", ""))}</figcaption></figure>'
        for img in images
    ) or '<p>Project photos are not published on this page. The social preview uses a representative design concept.</p>'
    materials_html = "".join(f"<li>{esc(item)}</li>" for item in materials) or "<li>Materials selected for the actual project scope.</li>"
    social_meta = (
        f'<meta property="og:image" content="{esc(representative_url)}">'
        f'<meta property="og:image:alt" content="{esc(representative_alt)}">'
        f'<meta name="twitter:image" content="{esc(representative_url)}">'
        f'<meta name="twitter:image:alt" content="{esc(representative_alt)}">'
    )

    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>{esc(meta_title)}</title><meta name="description" content="{esc(description)}"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="{url}"><meta property="og:type" content="article"><meta property="og:site_name" content="Luna General Contractors"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:url" content="{url}">{social_meta}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(description)}">{structured_data}<link rel="stylesheet" href="/styles.css?v=20261215-verified-projects-1"></head><body><header class="site-header"><div class="container header-inner"><a class="brand" href="index.html">Luna General Contractors</a><nav class="main-nav"><a href="index.html">Home</a><a href="projects.html">Projects</a><a href="service-areas.html">Service Areas</a><a href="articles.html">Resources</a></nav><div class="header-call"><a href="tel:+18177845998">☎ {PHONE}</a></div></div></header><main><section class="local-hero"><div class="container"><nav class="breadcrumbs"><a href="index.html">Home</a> / <a href="projects.html">Projects</a> / {esc(title)}</nav><p class="eyebrow gold">Documented Project • {esc(project['city'])}, Texas</p><h1>{esc(title)}</h1><p>{esc(project['summary'])}</p><a class="btn btn-gold" href="tel:+18177845998">Call for a Free Estimate</a></div></section><section class="local-content"><div class="container"><div class="local-grid"><article><h2>Project Challenge</h2><p>{esc(project['problem'])}</p></article><article><h2>Our Solution</h2><p>{esc(project['solution'])}</p></article></div><h2>Materials and Work Included</h2><ul>{materials_html}</ul><p><strong>Project duration:</strong> {esc(duration)}</p><p><strong>Completed:</strong> {esc(completed)}</p><h2>Project Gallery</h2><div class="project-gallery">{gallery}</div><h2>Related Local Services</h2><p><a href="{city_url}">General contracting in {esc(project['city'])}</a> · <a href="{service_url}">{esc(project['service'])} in {esc(project['city'])}</a></p></div></section><section class="local-form" id="estimate-form"><div class="container"><h2>Request a Free Estimate</h2><form action="https://formspree.io/f/xzzvgpoy" method="POST" class="estimate-form"><input type="hidden" name="page" value="Project: {esc(title)}"><label>Full Name<input name="name" required></label><label>Phone Number<input name="phone" required></label><label>Email Address<input type="email" name="email" required></label><label>Project Details<textarea name="message" rows="5" required></textarea></label><button class="btn btn-gold" type="submit">Request Your Estimate</button></form></div></section></main></body></html>'''


def update_sitemap(names: list[str]) -> None:
    path = ROOT / "sitemap.xml"
    ns = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ET.register_namespace("", ns)
    tree = ET.parse(path)
    root = tree.getroot()
    existing = {node.text for node in root.findall(f"{{{ns}}}url/{{{ns}}}loc") if node.text}
    for name in ["projects.html", *names]:
        url = f"{DOMAIN}/{name}"
        if url not in existing:
            node = ET.SubElement(root, f"{{{ns}}}url")
            ET.SubElement(node, f"{{{ns}}}loc").text = url
            ET.SubElement(node, f"{{{ns}}}lastmod").text = TODAY
    tree.write(path, encoding="utf-8", xml_declaration=True)


def render_index(projects: list[dict]) -> str:
    cards = "".join(f'<article class="seo-city-card"><p class="eyebrow gold">{esc(p["service"])} • {esc(p["city"])}</p><h2><a href="{esc(p["slug"])}.html">{esc(p["title"])}</a></h2><p>{esc(p["summary"])}</p><a class="seo-text-link" href="{esc(p["slug"])}.html">View project →</a></article>' for p in projects)
    if not cards:
        cards = '<article class="seo-city-card"><h2>Documented project case studies are being organized</h2><p>Visit our service pages or call for examples related to your project.</p><a class="seo-text-link" href="service-areas.html">Explore local services →</a></article>'

    index_url = f"{DOMAIN}/projects.html"
    index_title = "Construction and Remodeling Projects | Luna"
    index_description = "Explore documented Luna General Contractors remodeling projects organized by service and Dallas–Fort Worth city."
    social_image = f"{DOMAIN}/assets/images/illustrations/page-owned/projects/projects-scene-01.webp"
    social_alt = "Representative Dallas–Fort Worth construction and remodeling design concepts"
    collection_schema = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": f"{index_url}#collection",
        "name": index_title,
        "description": index_description,
        "url": index_url,
        "mainEntity": {
            "@type": "ItemList",
            "numberOfItems": len(projects),
            "itemListElement": [
                {
                    "@type": "ListItem",
                    "position": position,
                    "item": {
                        "@type": "WebPage",
                        "@id": f"{DOMAIN}/{project['slug']}.html",
                        "name": project["title"],
                    },
                }
                for position, project in enumerate(projects, 1)
            ],
        },
    }
    return f'''<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>{esc(index_title)}</title><meta name="description" content="{esc(index_description)}"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="{index_url}"><meta property="og:type" content="website"><meta property="og:site_name" content="Luna General Contractors"><meta property="og:title" content="{esc(index_title)}"><meta property="og:description" content="{esc(index_description)}"><meta property="og:url" content="{index_url}"><meta property="og:image" content="{social_image}"><meta property="og:image:alt" content="{esc(social_alt)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{esc(index_title)}"><meta name="twitter:description" content="{esc(index_description)}"><meta name="twitter:image" content="{social_image}"><meta name="twitter:image:alt" content="{esc(social_alt)}">{schema(collection_schema)}<link rel="stylesheet" href="/styles.css?v=20261215-verified-projects-1"></head><body><header class="site-header"><div class="container header-inner"><a class="brand" href="index.html">Luna General Contractors</a><nav class="main-nav"><a href="index.html">Home</a><a href="projects.html">Projects</a><a href="service-areas.html">Service Areas</a><a href="articles.html">Resources</a></nav></div></header><main><section class="local-hero"><div class="container"><p class="eyebrow gold">Dallas–Fort Worth Portfolio</p><h1>Construction and Remodeling Projects</h1><p>Documented project case studies organized by city and service.</p></div></section><section class="seo-section"><div class="container"><div class="seo-city-grid">{cards}</div></div></section></main></body></html>'''


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build Luna project case-study pages.")
    parser.add_argument(
        "--force",
        action="store_true",
        help="Regenerate existing project HTML and projects.html. Existing neutral service-city pages remain protected.",
    )
    return parser.parse_args()


def main(force: bool = False) -> None:
    projects = load_projects()
    names: list[str] = []
    written = 0
    for project in projects:
        name = f"{project['slug']}.html"
        path = ROOT / name
        presentation_mode = project.get("presentation_mode", "project")
        if presentation_mode == "neutral_service_city":
            if not path.is_file():
                raise SystemExit(f"Missing preserved neutral page: {name}")
        elif presentation_mode == "project":
            if force or not path.is_file():
                path.write_text(render_project(project), encoding="utf-8")
                written += 1
        else:
            raise SystemExit(f"{name}: unknown presentation mode {presentation_mode!r}")
        names.append(name)

    index_path = ROOT / "projects.html"
    if force or not index_path.is_file():
        index_path.write_text(render_index(projects), encoding="utf-8")
        written += 1
    (ROOT / "luna_engine" / "project-manifest.txt").write_text("\n".join(names) + ("\n" if names else ""), encoding="utf-8")
    update_sitemap(names)
    print(f"Registered {len(names)} published project case studies; wrote {written} HTML files")


if __name__ == "__main__":
    main(parse_args().force)
