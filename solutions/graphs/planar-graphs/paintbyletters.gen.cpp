// Test generator for USACO "Paint by Letters" (1 <= N, M <= 1000, 1 <= Q <= 1000, letters 'A'..'Z';
// queries have 1 <= x1 <= x2 <= N, 1 <= y1 <= y2 <= M).
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  N, M <= 7 with 1 to 3 letters, sometimes nested frames; Q <= 12 (every third query is the whole canvas)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = Q = 1000; canvas by seed % 4: 0 random letters, 1 random with 2 letters, 2 nested frames (long
//          borders), 3 one letter with isolated dots (many components strictly inside); large random rectangles
// Edge cases:
//   1. the official sample (6 3 2 1 4 1 3 2 2)
//   2. 1 x 1 canvas (1)
//   3. one letter everywhere: no border at all inside (1)
//   4. a checkerboard: every cell is its own region, no free component
//   5. the 3 x 3 canvas of the statement (4)
//   6. an island: a component strictly inside (2), then cut by the rectangle's side (1, 2)
//   7. two nested islands: two components strictly inside
//   8. an island whose first corner is inside the rectangle but which reaches the border
//   9. one row and one column rectangles
//  10. islands that touch at a corner: one component, three regions
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Rect {
    int x1, y1, x2, y2;
};

void print(const vector<string>& a, const vector<Rect>& qs) {
    cout << a.size() << ' ' << a[0].size() << ' ' << qs.size() << '\n';
    for (auto& s : a) cout << s << '\n';
    for (auto q : qs) cout << q.x1 << ' ' << q.y1 << ' ' << q.x2 << ' ' << q.y2 << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1:
            print({"ABBAAAAA", "ABAAAABA", "CAADABBA", "AAAAAAAA"},
                  {{1, 1, 4, 8}, {3, 5, 3, 8}, {1, 3, 2, 4}, {1, 4, 2, 5}, {1, 1, 3, 3}, {4, 4, 4, 4}, {2, 6, 4, 8}, {3, 5, 4, 6}, {1, 6, 3, 8}});
            return true;
        case 2: print({"Q"}, {{1, 1, 1, 1}}); return true;
        case 3: print({"AAAA", "AAAA", "AAAA"}, {{1, 1, 3, 4}, {2, 2, 2, 2}, {1, 1, 2, 3}}); return true;
        case 4: print({"ABAB", "BABA", "ABAB"}, {{1, 1, 3, 4}, {2, 1, 3, 3}, {1, 2, 1, 4}}); return true;
        case 5: print({"AAB", "BBA", "BBB"}, {{1, 1, 3, 3}, {2, 1, 3, 3}, {1, 1, 2, 2}}); return true;
        case 6: print({"AAAA", "ABBA", "ABBA", "AAAA"}, {{1, 1, 4, 4}, {2, 2, 3, 3}, {1, 1, 4, 3}, {2, 1, 4, 4}}); return true;
        case 7: print({"AAAAA", "ABBBA", "ABABA", "ABBBA", "AAAAA"}, {{1, 1, 5, 5}, {2, 2, 4, 4}, {1, 1, 3, 5}, {3, 1, 3, 5}}); return true;
        case 8: print({"AAAAA", "ABBBA", "AAABA", "AAABA"}, {{1, 1, 4, 5}, {1, 1, 3, 5}, {1, 1, 3, 4}, {1, 1, 2, 5}}); return true;
        case 9: print({"ABBCA", "BBACC", "ABCCA"}, {{1, 1, 1, 5}, {2, 2, 2, 5}, {1, 3, 3, 3}, {1, 5, 3, 5}}); return true;
        case 10: print({"AAAA", "ABAA", "AABA", "AAAA"}, {{1, 1, 4, 4}, {1, 1, 3, 4}, {2, 2, 3, 3}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool mx = mode == "max";
    int n = mx ? 1000 : rnd(1, 7), m = mx ? 1000 : rnd(1, 7);
    int kind = mx ? seed % 4 : (rng() % 4 == 0 ? 2 : 0), letters = mx ? (kind == 0 ? 26 : 2) : rnd(1, 3);
    vector<string> a(n, string(m, 'A'));
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < m; ++j) {
            if (kind <= 1) a[i][j] = 'A' + rnd(0, letters - 1);
            else if (kind == 2) a[i][j] = 'A' + min({i, j, n - 1 - i, m - 1 - j}) % 2;
            else a[i][j] = i % 2 && j % 2 ? 'B' : 'A';
        }
    if (!mx && kind == 2)
        for (int k = rnd(0, 3); k > 0; --k) a[rnd(0, n - 1)][rnd(0, m - 1)] = 'A' + rnd(0, 2);
    vector<Rect> qs;
    int q = mx ? 1000 : rnd(1, 12);
    for (int i = 0; i < q; ++i) {
        if (i % 3 == 0) {
            qs.push_back({1, 1, n, m});
            continue;
        }
        int r1 = rnd(1, n), r2 = rnd(1, n), c1 = rnd(1, m), c2 = rnd(1, m);
        qs.push_back({min(r1, r2), min(c1, c2), max(r1, r2), max(c1, c2)});
    }
    print(a, qs);
    return 0;
}
