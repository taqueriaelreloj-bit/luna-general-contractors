import importlib.util
import json
import re
import tempfile
import unittest
from pathlib import Path
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "build_projects", ROOT / "luna_engine" / "build_projects.py"
)
BUILDER = importlib.util.module_from_spec(SPEC)
assert SPEC and SPEC.loader
SPEC.loader.exec_module(BUILDER)


def project_fixture(**overrides):
    project = {
        "status": "published",
        "slug": "sample-project-dallas",
        "title": "Sample Project in Dallas",
        "city": "Dallas",
        "city_slug": "dallas",
        "service": "Bathroom Remodeling",
        "service_slug": "bathroom-remodeling",
        "summary": "A documented sample project.",
        "problem": "The existing space needed an update.",
        "solution": "The documented scope was completed.",
        "materials": ["Tile"],
        "duration": "Two weeks",
        "date_completed": "2024-05-10",
        "images": [],
    }
    project.update(overrides)
    return project


def json_ld(html):
    return [
        json.loads(match)
        for match in re.findall(
            r'<script[^>]*type="application/ld\+json"[^>]*>([\s\S]*?)</script>',
            html,
            flags=re.IGNORECASE,
        )
    ]


class BuildProjectsTests(unittest.TestCase):
    def test_default_run_preserves_existing_project_and_index_html(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "luna_engine").mkdir()
            project_path = root / "sample-project-dallas.html"
            index_path = root / "projects.html"
            project_path.write_text("existing project", encoding="utf-8")
            index_path.write_text("existing index", encoding="utf-8")
            with (
                mock.patch.object(BUILDER, "ROOT", root),
                mock.patch.object(BUILDER, "load_projects", return_value=[project_fixture()]),
                mock.patch.object(BUILDER, "update_sitemap"),
            ):
                BUILDER.main(force=False)
            self.assertEqual(project_path.read_text(encoding="utf-8"), "existing project")
            self.assertEqual(index_path.read_text(encoding="utf-8"), "existing index")

    def test_force_generates_complete_social_and_collection_metadata(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "luna_engine").mkdir()
            (root / "photo.webp").write_bytes(b"webp")
            project = project_fixture(
                images=[
                    {
                        "src": "photo.webp",
                        "alt": "Completed sample bathroom project",
                        "caption": "Completed work.",
                    }
                ]
            )
            with (
                mock.patch.object(BUILDER, "ROOT", root),
                mock.patch.object(BUILDER, "load_projects", return_value=[project]),
                mock.patch.object(BUILDER, "update_sitemap"),
            ):
                BUILDER.main(force=True)

            project_html = (root / "sample-project-dallas.html").read_text(encoding="utf-8")
            self.assertIn('<meta property="og:image"', project_html)
            self.assertIn('<meta name="twitter:title"', project_html)
            self.assertIn('<meta name="twitter:description"', project_html)
            schemas = json_ld(project_html)
            article = next(item for item in schemas if item["@type"] == "Article")
            self.assertEqual(article["dateModified"], "2024-05-10")
            self.assertEqual(article["image"][0], "https://lunageneralcontractors.com/photo.webp")
            self.assertTrue(any(item["@type"] == "ImageGallery" for item in schemas))

            index_html = (root / "projects.html").read_text(encoding="utf-8")
            collection = next(item for item in json_ld(index_html) if item["@type"] == "CollectionPage")
            self.assertEqual(collection["mainEntity"]["numberOfItems"], 1)
            self.assertEqual(len(collection["mainEntity"]["itemListElement"]), 1)

    def test_representative_concept_avoids_empty_article_image_and_empty_gallery(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            slug = "sample-project-dallas"
            concept = root / "assets" / "images" / "illustrations" / "page-owned" / slug
            concept.mkdir(parents=True)
            (concept / f"{slug}-scene-01.webp").write_bytes(b"webp")
            with mock.patch.object(BUILDER, "ROOT", root):
                output = BUILDER.render_project(project_fixture())
            schemas = json_ld(output)
            article = next(item for item in schemas if item["@type"] == "Article")
            self.assertEqual(len(article["image"]), 1)
            self.assertFalse(any(item["@type"] == "ImageGallery" for item in schemas))
            self.assertIn("Project photos are not published", output)

    def test_neutral_service_city_page_is_never_overwritten(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "luna_engine").mkdir()
            neutral = project_fixture(presentation_mode="neutral_service_city")
            path = root / "sample-project-dallas.html"
            path.write_text("protected neutral page", encoding="utf-8")
            with (
                mock.patch.object(BUILDER, "ROOT", root),
                mock.patch.object(BUILDER, "load_projects", return_value=[neutral]),
                mock.patch.object(BUILDER, "update_sitemap"),
            ):
                BUILDER.main(force=True)
            self.assertEqual(path.read_text(encoding="utf-8"), "protected neutral page")


if __name__ == "__main__":
    unittest.main()
