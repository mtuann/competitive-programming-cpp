import tempfile
import unittest
from pathlib import Path

from scripts.lint_topics import before_start_errors, start_links

PAGE = """## Before You Start

- **Trees** ([Trees](../../graphs/trees/#rooted)): a node has
  one parent ([BFS And DFS](../../graphs/bfs-dfs/)).
- **Median** ([Selection](../../foundations/selection/)): optional, only for the last variant.
- Outside: [CSES](https://cses.fi/).

**Can you start?** See [STL](../../foundations/stl/).

## Next
"""


class BeforeYouStartTests(unittest.TestCase):
    def test_links_of_required_bullets_only(self) -> None:
        self.assertEqual(start_links(PAGE, "topics/dp/x"), [(3, "topics/graphs/trees"), (3, "topics/graphs/bfs-dfs")])

    def test_a_missing_prerequisite_is_reported_and_an_indirect_one_is_not(self) -> None:
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / "x.mdx"
            path.write_text(PAGE, encoding="utf-8")
            empty = Path(d) / "empty.mdx"
            empty.write_text("", encoding="utf-8")
            topics = {
                "topics/dp/x": {"prerequisites": ["topics/graphs/bfs-dfs"], "path": path},
                "topics/graphs/trees": {"prerequisites": [], "path": empty},
                "topics/graphs/bfs-dfs": {"prerequisites": ["topics/graphs/trees"], "path": empty},
            }
            self.assertEqual(before_start_errors(topics), [])
            topics["topics/graphs/bfs-dfs"]["prerequisites"] = []
            errors = before_start_errors(topics)
            self.assertEqual(len(errors), 1)
            self.assertIn("needs topics/graphs/trees", errors[0])


if __name__ == "__main__":
    unittest.main()
