import json
import subprocess
import tempfile
import unittest
from pathlib import Path

import scripts.generate_problem_catalog as gpc


def write_json(path: Path, payload) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")


def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


class GenerateProblemCatalogTests(unittest.TestCase):
    def setUp(self) -> None:
        self.original_root = gpc.ROOT
        self.tempdir = tempfile.TemporaryDirectory()
        self.root = Path(self.tempdir.name)
        self.addCleanup(self.tempdir.cleanup)
        self.addCleanup(gpc.configure_repo_root, self.original_root)

    def configure_repo(self) -> None:
        gpc.configure_repo_root(self.root)

    def minimal_topic_resources(self) -> dict:
        return {
            "foundations/cpp-language": {
                "title": "Foundations -> C++ Language",
                "summary": "Fixture topic for the generator tests.",
                "topic_path": "topics/foundations/cpp-language",
                "ladder_path": "practice/ladders/foundations/cpp-language",
                "microtopics": ["fast-io"],
                "learning_sources": [{"label": "Docs", "url": "https://example.com/docs", "kind": "official docs"}],
                "practice_sources": [{"label": "Set", "url": "https://example.com/set", "kind": "problem set"}],
                "repo_companions": [
                    {"label": "Template library", "path": "template-library", "kind": "quick reference"},
                ],
            }
        }

    def minimal_note_text(self, *, include_main_topic: bool = False) -> str:
        lines = [
            "---",
            'title: "Demo Problem"',
            'description: "Tiny fixture note."',
            "---",
            "",
            "- Title: DEMO - Demo \\{Problem\\} &lt; 2",
            "- Judge / source: `CSES`",
            "- Original URL: [https://example.com/problem](https://example.com/problem)",
            "- Secondary topics: Warm-up \\{easy\\}, `vector<int>`",
            "- Difficulty: `easy`",
            "- Status: `solved`",
            "- Solution file: [demo.cpp](https://example.com/demo.cpp)",
        ]
        if include_main_topic:
            lines.append("- Main topic: `Manual Value`")
        lines += [
            "",
            "## Why Practice This",
            "",
            "Tiny fixture note.",
        ]
        return "\n".join(lines) + "\n"

    def prepare_minimal_repo(self, *, include_main_topic: bool = False) -> Path:
        content = self.root / "web" / "src" / "content" / "docs"
        ladder = content / "practice" / "ladders" / "foundations"
        note_path = ladder / "cpp-language" / "demo.mdx"
        write_text(note_path, self.minimal_note_text(include_main_topic=include_main_topic))
        # index pages: not problem notes
        write_text(ladder / "cpp-language.mdx", '---\ntitle: "Ladder"\n---\n\n- Title: `NOT A NOTE`\n')
        write_text(ladder.with_suffix(".mdx"), '---\ntitle: "Foundations ladders"\n---\n')
        write_text(content / "topics" / "foundations" / "cpp-language.mdx", '---\ntitle: "Topic"\n---\n')
        write_text(content / "template-library.mdx", '---\ntitle: "Templates"\n---\n')
        write_text(content / "docs" / "problem-finder.mdx", '---\ntitle: "Finder"\n---\n')
        write_json(self.root / "data" / "topic-resources.json", self.minimal_topic_resources())
        write_json(self.root / "data" / "problem-overrides.json", {"DEMO": {"topic_tags": [], "patterns": [], "tracks": []}})
        write_json(self.root / "data" / "external-problem-pools.json", {"foundations/cpp-language": []})
        return note_path

    def test_parse_metadata_stops_at_first_section_heading(self) -> None:
        path = self.root / "note.mdx"
        write_text(
            path,
            "\n".join(
                [
                    "- Title: `DEMO - Demo`",
                    "- Judge / source: `CSES`",
                    "## Why Practice This",
                    "- Difficulty: `should not be read`",
                ]
            )
            + "\n",
        )

        meta = gpc.parse_metadata(path)
        self.assertEqual(meta["Title"], "DEMO - Demo")
        self.assertEqual(meta["Judge / source"], "CSES")
        self.assertNotIn("Difficulty", meta)

    def test_collect_note_records_rejects_deprecated_main_topic_field(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo(include_main_topic=True)

        topic_resources = gpc.load_json(gpc.TOPIC_RESOURCES)
        issues: list[str] = []
        records = gpc.collect_note_records(topic_resources, issues)

        self.assertEqual(len(records), 1)
        self.assertTrue(any("deprecated metadata field 'Main topic'" in issue for issue in issues))

    def test_build_problem_rows_uses_canonical_topic_title(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo(include_main_topic=False)

        rows = gpc.build_problem_rows()

        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["code"], "DEMO")
        self.assertEqual(rows[0]["primary_slug"], "foundations/cpp-language")
        self.assertEqual(rows[0]["main_topic"], "Foundations -> C++ Language")

    def test_parse_metadata_skips_front_matter_and_unescapes_mdx(self) -> None:
        path = self.root / "note.mdx"
        write_text(
            path,
            "---\ntitle: \"X\"\nitems:\n- Title: wrong\n---\n\n"
            "- Title: DEMO - Set \\{a, b\\} &lt; c\n"
            "- Subtype: \\{x\\} and `\\{kept\\}` {/* note */}\n",
        )

        meta = gpc.parse_metadata(path)
        self.assertEqual(meta["Title"], "DEMO - Set {a, b} < c")
        self.assertEqual(meta["Subtype"], "{x} and \\{kept\\}")

    def test_validate_catalog_inputs_accepts_routes_and_rejects_md_paths(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        gpc.validate_catalog_inputs()

        resources = self.minimal_topic_resources()
        resources["foundations/cpp-language"]["topic_path"] = "topics/foundations/cpp-language/README.md"
        resources["foundations/cpp-language"]["ladder_path"] = "practice/ladders/foundations/missing"
        write_json(gpc.TOPIC_RESOURCES, resources)
        with self.assertRaises(gpc.ValidationError) as ctx:
            gpc.validate_catalog_inputs()
        message = str(ctx.exception)
        self.assertIn("must be a site route", message)
        self.assertIn("missing page 'practice/ladders/foundations/missing'", message)

    def test_generate_writes_routes_and_mdx_pages(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        gpc.generate_catalog_outputs()

        rows = json.loads(gpc.PROBLEM_JSON.read_text(encoding="utf-8"))
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["note_path"], "practice/ladders/foundations/cpp-language/demo")
        self.assertEqual(rows[0]["ladder_path"], "practice/ladders/foundations/cpp-language")
        self.assertEqual(rows[0]["tutorial_path"], "topics/foundations/cpp-language")
        self.assertEqual(rows[0]["secondary_topics"], ["Warm-up {easy}", "vector<int>"])

        index = gpc.OUTPUT_MD.read_text(encoding="utf-8")
        self.assertTrue(index.startswith('---\ntitle: "Repo Problem Index"\ndescription: "This page lists'))
        self.assertIn("[Note](../../practice/ladders/foundations/cpp-language/demo/)", index)
        self.assertIn("[Map](../topic-maps/foundations/cpp-language/)", index)
        self.assertIn("[Problem Finder](../problem-finder/)", index)

        topic_map = (gpc.TOPIC_MAPS_DIR / "foundations" / "cpp-language.mdx").read_text(encoding="utf-8")
        self.assertIn('title: "Foundations -> C++ Language"', topic_map)
        self.assertIn('description: "Fixture topic for the generator tests."', topic_map)
        self.assertIn("[Open tutorial](../../../../topics/foundations/cpp-language/)", topic_map)
        self.assertIn("[Template library](../../../../template-library/)", topic_map)
        self.assertEqual(rows[0]["title"], "Demo {Problem} < 2")
        self.assertIn("| `DEMO` | Demo \\{Problem\\} &lt; 2 |", index)
        self.assertIn("| `DEMO` | Demo \\{Problem\\} &lt; 2 |", topic_map)
        self.assertIn("[Open](foundations/cpp-language/)", gpc.TOPIC_MAPS_INDEX.read_text(encoding="utf-8"))
        self.assertTrue((gpc.DATA_DIR / "repo-problem-catalog.csv").exists())

    def test_check_detects_untracked_generated_outputs(self) -> None:
        self.configure_repo()
        subprocess.run(["git", "init"], cwd=self.root, check=True, capture_output=True, text=True)
        write_text(gpc.PROBLEM_JSON, "[]\n")

        with self.assertRaises(gpc.ValidationError) as ctx:
            gpc.ensure_generated_outputs_are_in_sync()

        self.assertIn("untracked files", str(ctx.exception).lower())
        self.assertIn("data/problem-catalog.json", str(ctx.exception))


if __name__ == "__main__":
    unittest.main()
