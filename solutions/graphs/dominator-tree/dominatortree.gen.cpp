// Test generator for Library Checker Dominator Tree (1 <= N <= 2 * 10^5, 0 <= M <= 2 * 10^5, vertices 0..N-1,
// multi-edges and loops allowed). Prints "N M S" and M edges "a b".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 8, M <= 3N random edges (loops and repeats possible), random root; small enough for the brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 2 * 10^5; shape by seed % 4: 0 random edges; 1 a path 0 -> 1 -> ... with random back edges (DFS and
//          eval depth 2 * 10^5, idom = the previous vertex); 2 a "comb": a long path whose vertices each get a shortcut
//          from far above, so most sdom differ from idom (the correction pass works hard); 3 a random tree from the root
//          plus random edges, half of the vertices unreachable (an isolated second component)
// Edge cases:
//   1. N = 1, M = 0: only the root (prints "0")
//   2. N = 1 with a loop 0 -> 0
//   3. the first official sample
//   4. the second official sample (root 4, vertex 7 unreachable)
//   5. root with no out-edges, N = 4: everything else unreachable (-1)
//   6. two parallel paths 0 -> 1 -> 3 and 0 -> 2 -> 3: idom(3) = 0, not a vertex on either path
//   7. a cycle back into the root: 0 -> 1 -> 2 -> 0, 2 -> 3
//   8. sdom(w) != idom(w): 0 -> 1 -> 2 -> 3 -> 4, 0 -> 2, 1 -> 3 (idom(3) = 0 although sdom(3) = 1)
//   9. root not 0: N = 5, S = 3, edges into the root and repeated edges
//  10. a diamond with a self-loop and multi-edges: 0 -> 1, 0 -> 1, 1 -> 1, 1 -> 2, 1 -> 3, 2 -> 4, 3 -> 4
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, int s, const vector<pair<int, int>> &e) {
    string out = to_string(n) + ' ' + to_string(e.size()) + ' ' + to_string(s) + '\n';
    for (auto [a, b] : e) out += to_string(a) + ' ' + to_string(b) + '\n';
    cout << out;
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, 0, {}); return true;
        case 2: print(1, 0, {{0, 0}}); return true;
        case 3: print(5, 0, {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {0, 3}, {2, 4}}); return true;
        case 4: print(8, 4, {{4, 2}, {4, 3}, {2, 0}, {3, 0}, {0, 1}, {3, 5}, {3, 6}, {7, 6}}); return true;
        case 5: print(4, 0, {{1, 2}, {2, 3}, {3, 1}}); return true;
        case 6: print(4, 0, {{0, 1}, {1, 3}, {0, 2}, {2, 3}}); return true;
        case 7: print(4, 0, {{0, 1}, {1, 2}, {2, 0}, {2, 3}}); return true;
        case 8: print(5, 0, {{0, 1}, {1, 2}, {2, 3}, {3, 4}, {0, 2}, {1, 3}}); return true;
        case 9: print(5, 3, {{3, 0}, {0, 1}, {1, 3}, {0, 2}, {0, 2}, {2, 4}, {1, 4}}); return true;
        case 10: print(5, 0, {{0, 1}, {0, 1}, {1, 1}, {1, 2}, {1, 3}, {2, 4}, {3, 4}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> e;
    if (mode == "max") {
        const int n = 200000, m = 200000;
        int shape = (int)(seed % 4), s = 0;
        if (shape == 0) {
            s = (int)rnd(0, n - 1);
            for (int i = 0; i < m; ++i) e.push_back({(int)rnd(0, n - 1), (int)rnd(0, n - 1)});
        } else if (shape == 1) {
            for (int v = 0; v + 1 < n; ++v) e.push_back({v, v + 1});
            while ((int)e.size() < m) {
                int a = (int)rnd(1, n - 1);
                e.push_back({a, (int)rnd(0, a)});  // back edges keep every idom = previous vertex
            }
        } else if (shape == 2) {
            int len = n / 2;  // path 0 .. len-1; vertex len + i is a shortcut from far above into the path
            for (int v = 0; v + 1 < len; ++v) e.push_back({v, v + 1});
            for (int i = 0; len + i < n && (int)e.size() + 2 <= m; ++i) {
                int to = (int)rnd(1, len - 1), from = (int)rnd(0, to - 1);
                e.push_back({from, len + i}), e.push_back({len + i, to});
            }
        } else {
            int half = n / 2;
            for (int v = 1; v < half; ++v) e.push_back({(int)rnd(0, v - 1), v});
            while ((int)e.size() < m) {
                bool second = rnd(0, 1);
                int lo = second ? half : 0, hi = second ? n - 1 : half - 1;
                e.push_back({(int)rnd(lo, hi), (int)rnd(lo, hi)});
            }
        }
        shuffle(e.begin(), e.end(), rng);
        print(n, s, e);
        return 0;
    }
    int n = (int)rnd(1, 8), m = (int)rnd(0, 3 * n), s = (int)rnd(0, n - 1);
    for (int i = 0; i < m; ++i) e.push_back({(int)rnd(0, n - 1), (int)rnd(0, n - 1)});
    print(n, s, e);
    return 0;
}
