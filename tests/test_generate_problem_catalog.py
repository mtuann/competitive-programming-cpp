import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest import mock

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
        # the real allowlist names files of the real repo, not of the fixture repo
        patcher = mock.patch.object(gpc, "SOLUTIONS_WITHOUT_NOTES", set())
        patcher.start()
        self.addCleanup(patcher.stop)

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
            f"- Solution file: [demo.cpp]({gpc.GITHUB_BLOB}solutions/foundations/cpp-language/demo.cpp)",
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
        write_text(self.root / "solutions" / "foundations" / "cpp-language" / "demo.cpp", "int main() {}\n")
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

    def test_generate_writes_routes_and_topic_catalog(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        gpc.generate_catalog_outputs()

        rows = json.loads(gpc.PROBLEM_JSON.read_text(encoding="utf-8"))
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["note_path"], "practice/ladders/foundations/cpp-language/demo")
        self.assertEqual(rows[0]["ladder_path"], "practice/ladders/foundations/cpp-language")
        self.assertEqual(rows[0]["tutorial_path"], "topics/foundations/cpp-language")
        self.assertEqual(rows[0]["secondary_topics"], ["Warm-up {easy}", "vector<int>"])
        self.assertEqual(rows[0]["title"], "Demo {Problem} < 2")

        topics = json.loads(gpc.TOPIC_CATALOG_JSON.read_text(encoding="utf-8"))
        card = topics["foundations/cpp-language"]
        self.assertEqual(card["title"], "Foundations -> C++ Language")
        self.assertEqual(card["summary"], "Fixture topic for the generator tests.")
        self.assertEqual(card["topic_path"], "topics/foundations/cpp-language")
        self.assertIn({"label": "Template library", "path": "template-library", "kind": "quick reference"}, card["companions"])
        self.assertEqual(card["repo_problems"], 1)
        self.assertTrue((gpc.DATA_DIR / "repo-problem-catalog.csv").exists())
        self.assertFalse((gpc.CONTENT_DIR / "docs" / "topic-maps").exists())

    def test_check_detects_untracked_generated_outputs(self) -> None:
        self.configure_repo()
        subprocess.run(["git", "init"], cwd=self.root, check=True, capture_output=True, text=True)
        write_text(gpc.PROBLEM_JSON, "[]\n")

        with self.assertRaises(gpc.ValidationError) as ctx:
            gpc.ensure_generated_outputs_are_in_sync()

        self.assertIn("untracked files", str(ctx.exception).lower())
        self.assertIn("data/problem-catalog.json", str(ctx.exception))

    def validation_message(self) -> str:
        with self.assertRaises(gpc.ValidationError) as ctx:
            gpc.validate_catalog_inputs()
        return str(ctx.exception)

    def edit_note(self, note_path: Path, old: str, new: str) -> None:
        text = note_path.read_text(encoding="utf-8")
        self.assertIn(old, text)
        note_path.write_text(text.replace(old, new), encoding="utf-8")

    def test_build_problem_rows_normalizes_difficulty(self) -> None:
        self.configure_repo()
        note_path = self.prepare_minimal_repo()
        self.edit_note(note_path, "- Difficulty: `easy`", "- Difficulty: `very hard`")
        self.assertEqual(gpc.build_problem_rows()[0]["difficulty"], "very-hard")
        # a bare rating follows the one rule in page-structure.json tierRule (Codeforces: > 1900 Hard)
        self.edit_note(note_path, "- Difficulty: `very hard`", "- Difficulty: `2200`")
        self.assertEqual(gpc.build_problem_rows()[0]["difficulty"], "hard")
        self.edit_note(note_path, "- Difficulty: `2200`", "- Difficulty: `1400`")
        self.assertEqual(gpc.build_problem_rows()[0]["difficulty"], "medium")

    def test_validate_rejects_unknown_difficulty_judge_and_status(self) -> None:
        self.configure_repo()
        note_path = self.prepare_minimal_repo()
        self.edit_note(note_path, "- Difficulty: `easy`", "- Difficulty: `very hard`")
        self.edit_note(note_path, "- Judge / source: `CSES`", "- Judge / source: `AtCoder ABC218 H`")
        self.edit_note(note_path, "- Status: `solved`", "- Status: `done`")
        message = self.validation_message()
        self.assertIn("Difficulty 'very hard' is not one of", message)
        self.assertIn("Judge / source 'AtCoder ABC218 H' is not one of", message)
        self.assertIn("Status 'done' is not one of", message)

    def test_validate_rejects_raw_pool_difficulty(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        pool_row = {
            "title": "Pool Problem",
            "url": "https://example.com/pool",
            "source": "Codeforces",
            "difficulty": "Medium",
            "tracks": [],
            "tags": [],
            "styles": [],
            "prerequisites": [],
            "bucket": "core",
            "why_fit": "Fixture.",
        }
        write_json(gpc.EXTERNAL_PROBLEM_POOLS, {"foundations/cpp-language": [pool_row]})
        self.assertIn("difficulty 'Medium' is not one of", self.validation_message())

    def test_validate_requires_solution_in_note_topic_folder(self) -> None:
        self.configure_repo()
        note_path = self.prepare_minimal_repo()
        moved = self.root / "solutions" / "dp" / "foundations" / "demo.cpp"
        write_text(moved, "int main() {}\n")
        (self.root / "solutions" / "foundations" / "cpp-language" / "demo.cpp").unlink()
        self.edit_note(note_path, "solutions/foundations/cpp-language/demo.cpp", "solutions/dp/foundations/demo.cpp")
        self.assertIn("is not in solutions/foundations/cpp-language/", self.validation_message())

        self.edit_note(note_path, "solutions/dp/foundations/demo.cpp", "solutions/foundations/cpp-language/missing.cpp")
        message = self.validation_message()
        self.assertIn("'solutions/foundations/cpp-language/missing.cpp' does not exist", message)
        self.assertIn("'solutions/dp/foundations/demo.cpp' has no problem note", message)

    def test_validate_requires_a_note_for_every_solution(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        orphan = self.root / "solutions" / "foundations" / "cpp-language" / "orphan.cpp"
        write_text(orphan, "int main() {}\n")
        # helpers and variants are not solutions
        write_text(orphan.with_name("demo.brute.cpp"), "int main() {}\n")
        write_text(orphan.parent / "variants" / "demo-old.cpp", "int main() {}\n")
        message = self.validation_message()
        self.assertIn("'solutions/foundations/cpp-language/orphan.cpp' has no problem note", message)
        self.assertNotIn("demo.brute.cpp", message)
        self.assertNotIn("demo-old.cpp", message)

    def test_solutions_without_notes_allowlist_must_stay_accurate(self) -> None:
        self.configure_repo()
        self.prepare_minimal_repo()
        write_text(self.root / "solutions" / "foundations" / "cpp-language" / "pending.cpp", "int main() {}\n")
        allow = {"solutions/foundations/cpp-language/pending.cpp"}
        with mock.patch.object(gpc, "SOLUTIONS_WITHOUT_NOTES", allow):
            gpc.validate_catalog_inputs()
        allow = {"solutions/foundations/cpp-language/demo.cpp", "solutions/foundations/cpp-language/gone.cpp"}
        with mock.patch.object(gpc, "SOLUTIONS_WITHOUT_NOTES", allow):
            message = self.validation_message()
        self.assertIn("demo.cpp' now has a note", message)
        self.assertIn("gone.cpp' is listed in SOLUTIONS_WITHOUT_NOTES but does not exist", message)
        self.assertIn("pending.cpp' has no problem note", message)

    def test_validate_rejects_duplicate_problem_urls(self) -> None:
        self.configure_repo()
        note_path = self.prepare_minimal_repo()
        twin = note_path.with_name("twin.mdx")
        twin.write_text(
            note_path.read_text(encoding="utf-8").replace("DEMO - ", "TWIN - ").replace("demo.cpp", "twin.cpp"),
            encoding="utf-8",
        )
        write_text(self.root / "solutions" / "foundations" / "cpp-language" / "twin.cpp", "int main() {}\n")
        self.assertIn("have the same Original URL", self.validation_message())

    def test_validate_reports_cses_name_mismatch(self) -> None:
        self.configure_repo()
        note_path = self.prepare_minimal_repo()
        write_json(gpc.CSES_TASKS, {"tasks": {"1068": {"name": "Weird Algorithm"}, "2111": {"name": "Apples and Bananas"}}})
        self.edit_note(note_path, "https://example.com/problem", "https://cses.fi/problemset/task/1068")
        self.assertIn("CSES task 1068 is 'Weird Algorithm'", self.validation_message())

        self.edit_note(note_path, "- Title: DEMO - Demo \\{Problem\\} &lt; 2", "- Title: DEMO - Weird Algorithm")
        gpc.validate_catalog_inputs()

        resources = self.minimal_topic_resources()
        resources["foundations/cpp-language"]["practice_sources"].append(
            {"label": "CSES Apples and Bananas", "url": "https://cses.fi/problemset/task/2112/", "kind": "problem"}
        )
        write_json(gpc.TOPIC_RESOURCES, resources)
        self.assertIn("CSES task 2112 is not in data/cses-tasks.json", self.validation_message())

    def test_check_reports_a_ladder_problem_without_summary(self) -> None:
        self.configure_repo()
        entry = "{ judge: 'POJ', name: 'Demo', url: 'http://poj.org/problem?id=%d'%s },"
        write_text(
            self.root / "web/src/content/docs/topics/foundations/demo.mdx",
            "## Practice Ladder\n\n<ProblemList title=\"Easy\" problems={[\n"
            + "\n".join([entry % (1, ""), entry % (2, ", summary: 'Short.'"), entry % (3, ""), entry % (4, "")])
            + "\n]} />\n",
        )
        write_json(self.root / "data/problem-summaries.json", {"summaries": {"https://poj.org/problem?id=1": {"en": "a", "vi": "b"}}})
        issues: list[str] = []
        gpc.check_ladder_summaries([{"judge_url": "http://poj.org/problem?id=3"}], issues)
        self.assertEqual(len(issues), 1)
        self.assertIn("problem?id=4", issues[0])

    def test_check_reports_two_names_for_one_problem(self) -> None:
        def row(title: str, url: str) -> dict:
            return {"title": title, "source": "CSES", "url": url}

        url = "https://cses.fi/problemset/task/1745"
        issues: list[str] = []
        gpc.check_pool_names({"a": [row("Money Sums", url)], "b": [row("Money Sums", url)]}, issues)
        self.assertEqual(issues, [])
        gpc.check_pool_names({"a": [row("Money Sums", url)], "b": [row("Money sums", url + "/")]}, issues)
        self.assertEqual(len(issues), 2)  # title and url


if __name__ == "__main__":
    unittest.main()
