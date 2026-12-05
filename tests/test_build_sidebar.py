import unittest

from scripts.build_sidebar import FURTHER, build_learn_items, sidebar_errors


def page(route: str, level: int = 1, prerequisites: tuple[str, ...] = ()) -> dict:
    return {"route": route, "area": route.split("/")[1], "title": route.split("/")[-1], "level": level, "prerequisites": list(prerequisites), "depth": len(prerequisites)}


def slugs(items: list[dict]) -> list[str]:
    return [s for x in items for s in (slugs(x["items"]) if "items" in x else [x["slug"]])]


PAGES = [
    page("topics/a/one", 0),
    page("topics/a/two", 1, ("topics/a/one",)),
    page("topics/a/deep", 4),
    page("topics/b/x", 1),
    page("topics/b/y", 2),
    page("topics/c/z", 1),
]
OVERVIEWS = {"a": "Area A", "b": "Area B", "c": "Area C"}
ORDER = ["a", "b", "c"]


class SidebarGroupsTests(unittest.TestCase):
    def test_without_table_one_group_per_area_with_further(self) -> None:
        items, errors = build_learn_items(PAGES, OVERVIEWS, {}, ORDER, [])
        self.assertEqual(errors, [])
        self.assertEqual([g["label"] for g in items], ["Area A", "Area B", "Area C"])
        self.assertEqual(slugs(items[0]["items"]), ["topics/a", "topics/a/one", "topics/a/two", "topics/a/deep"])
        self.assertEqual(items[0]["items"][-1]["label"], FURTHER)

    def test_overview_links_are_labeled_overview_not_the_group_name(self) -> None:
        table = {"order": ["a", "b", "c"], "groups": {"a": {"subgroups": [{"label": "Start", "overview": "topics/b", "routes": ["topics/a/one", "topics/a/two", "topics/a/deep"]}]}}}
        items, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        self.assertEqual(errors, [])
        self.assertEqual(items[0]["items"][0], {"label": "Overview", "slug": "topics/a"})
        self.assertEqual(items[0]["items"][1]["items"][0], {"label": "Overview", "slug": "topics/b"})
        self.assertEqual(items[2]["items"][0], {"label": "Overview", "slug": "topics/c"})

    def test_repository_sidebar_never_repeats_a_group_name_in_its_overview_link(self) -> None:
        import json
        from scripts.build_sidebar import SIDEBAR

        def walk(items: list[dict]) -> list[str]:
            out = []
            for g in items:
                if "items" in g:
                    first = g["items"][0] if g["items"] else {}
                    if first.get("label") == g["label"] and first.get("slug", "").startswith(("topics/", "docs/", "practice/")) and first["slug"] != "topics/graphs/trees":
                        out.append(g["label"])
                    out += walk(g["items"])
            return out

        self.assertEqual(walk(json.loads(SIDEBAR.read_text(encoding="utf-8"))), [])

    def test_table_moves_pages_and_falls_back_to_the_area(self) -> None:
        table = {
            "order": ["a", "special", "c"],
            "groups": {
                "a": {"subgroups": [{"label": "Start", "routes": ["topics/a/one", "topics/a/two"]}, {"label": "Late", "overview": "topics/b", "routes": ["topics/a/deep"]}]},
                "special": {"label": "Special", "further": False, "routes": ["topics/b/x", "topics/b/y"]},
            },
        }
        items, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        self.assertEqual(errors, [])
        self.assertEqual([g["label"] for g in items], ["Area A", "Special", "Area C"])
        start, late = items[0]["items"][1:]
        self.assertEqual((start["label"], slugs(start["items"])), ("Start", ["topics/a/one", "topics/a/two"]))
        self.assertEqual(slugs(late["items"]), ["topics/b", "topics/a/deep"])
        self.assertEqual(slugs(items[2]["items"]), ["topics/c", "topics/c/z"])  # not in the table: its route area

    def test_a_new_page_of_an_area_without_sub_groups_needs_no_entry(self) -> None:
        items, errors = build_learn_items(PAGES + [page("topics/c/new", 2)], OVERVIEWS, {"order": ["a", "b", "c"], "groups": {}}, ORDER, [])
        self.assertEqual(errors, [])
        self.assertIn("topics/c/new", slugs(items[2]["items"]))

    def test_errors_for_unplaced_repeated_and_unknown_routes(self) -> None:
        table = {
            "order": ["a", "b", "c"],
            "groups": {
                "a": {"subgroups": [{"label": "Start", "routes": ["topics/a/one", "topics/a/missing"]}]},
                "b": {"routes": ["topics/a/one"]},
            },
        }
        _, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        text = "\n".join(errors)
        self.assertIn("topics/a/missing is not a topic page", text)
        self.assertIn("topics/a/one is listed twice", text)
        self.assertIn("topics/a/two: not placed in a sub-group", text)

    def test_a_drained_area_needs_its_overview_placed(self) -> None:
        table = {"order": ["a", "x"], "groups": {"x": {"label": "X", "routes": ["topics/b/x", "topics/b/y"]}}}
        _, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        self.assertTrue(any("topics/b" in e and "no sidebar group" in e for e in errors), errors)

    def test_without_further_level_4_pages_close_their_sub_group(self) -> None:
        table = {"order": ["a"], "groups": {"a": {"further": False, "subgroups": [{"label": "All", "routes": ["topics/a/deep", "topics/a/two", "topics/a/one"]}]}}}
        items, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        self.assertEqual(errors, [])
        box = items[0]["items"][1]
        self.assertEqual(slugs(box["items"]), ["topics/a/one", "topics/a/two", "topics/a/deep"])
        self.assertNotIn(FURTHER, [x["label"] for x in box["items"]])

    def test_error_when_a_sub_group_comes_before_the_prerequisite(self) -> None:
        table = {"order": ["a"], "groups": {"a": {"subgroups": [{"label": "Late", "routes": ["topics/a/two", "topics/a/deep"]}, {"label": "Early", "routes": ["topics/a/one"]}]}}}
        _, errors = build_learn_items(PAGES, OVERVIEWS, table, ORDER, [])
        self.assertTrue(any("topics/a/two: its prerequisite topics/a/one comes later" in e for e in errors), errors)

    def test_repository_table_places_every_page_once(self) -> None:
        self.assertEqual(sidebar_errors(), [])


if __name__ == "__main__":
    unittest.main()
