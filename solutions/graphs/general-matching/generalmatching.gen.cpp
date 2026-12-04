// Test generator for Library Checker Matching on General Graph: a simple undirected graph, 1 <= N <= 500,
// 0 <= M <= N(N-1)/2, vertices 0-based; print a maximum matching. The graphs are those of uojmatching.gen.cpp
// (same edge list and max shapes, built 1-based and printed minus 1), plus edge cases 13-14 for N = 1 and M = 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..10, density by seed; labels and edge order shuffled
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500; by seed % 5: the complete graph K_500 (m = 124750), a random graph with density 1/2,
//          a chain of 166 triangles plus random chords, 100 5-cycles linked to the previous cycle by two edges
//          (many blossoms), a sparse random graph with m = 750; labels and edge order shuffled
// Edge cases:
//   1. UOJ 79 sample 1 (5)
//   2. UOJ 79 sample 2 (2)
//   3. n = 2, one pair (1)
//   4. a triangle (1)
//   5. the page's worked example (4): the fourth search (root 7) shrinks the 5-cycle 1-3-4-5-6 and augments
//      through it
//   6. a star centered at 1 (1)
//   7. two triangles joined by one edge (3)
//   8. the odd cycle C9 (4)
//   9. the Petersen graph (5, perfect)
//  10. n = 16 and one pair 16 - 15: fourteen isolated boys (1)
//  11. K7 (3)
//  12. the page's counterexample (3): a 5-cycle 4-5-2-1-3 with chord 2-3 and vertex 6 next to 3 and 5; a search
//      that never shrinks blossoms finds only 2
//  13. N = 1, M = 0 (0)
//  14. N = 4, M = 0 (0)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
typedef pair<int, int> P;

void print(int n, vector<P> es, bool relabel) {
    if (relabel) {
        vector<int> p(n + 1);
        iota(p.begin(), p.end(), 0);
        shuffle(p.begin() + 1, p.end(), rng);
        for (auto &e : es) e = {p[e.first], p[e.second]};
        for (auto &e : es)
            if (rng() & 1) swap(e.first, e.second);
        shuffle(es.begin(), es.end(), rng);
    }
    printf("%d %d\n", n, (int)es.size());
    for (auto [u, v] : es) printf("%d %d\n", u - 1, v - 1);
}

vector<P> random_graph(int n, int percent) {
    vector<P> es;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v)
            if (rnd(1, 100) <= percent) es.push_back({u, v});
    return es;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 500);
    if (mode == "edge") {
        vector<P> es;
        int n = 0;
        switch (seed) {
            case 1:
                n = 10, es = {{9, 2}, {7, 6}, {10, 8}, {3, 9}, {1, 10}, {7, 1}, {10, 9}, {8, 6}, {8, 2}, {8, 1},
                              {3, 1}, {7, 5}, {4, 7}, {5, 9}, {7, 8}, {10, 4}, {9, 1}, {4, 8}, {6, 3}, {2, 5}};
                break;
            case 2: n = 5, es = {{1, 5}, {4, 2}, {2, 1}, {4, 3}}; break;
            case 3: n = 2, es = {{1, 2}}; break;
            case 4: n = 3, es = {{1, 2}, {2, 3}, {3, 1}}; break;
            case 5: n = 8, es = {{1, 2}, {3, 4}, {5, 6}, {1, 3}, {4, 5}, {6, 1}, {2, 7}, {3, 8}}; break;
            case 6: n = 6, es = {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}; break;
            case 7: n = 6, es = {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}, {3, 4}}; break;
            case 8:
                n = 9;
                for (int i = 1; i <= 9; ++i) es.push_back({i, i % 9 + 1});
                break;
            case 9:
                n = 10;
                for (int i = 0; i < 5; ++i) es.push_back({i + 1, (i + 1) % 5 + 1}), es.push_back({i + 1, i + 6}), es.push_back({i + 6, (i + 2) % 5 + 6});
                break;
            case 10: n = 16, es = {{16, 15}}; break;
            case 11:
                n = 7;
                for (int u = 1; u <= 7; ++u)
                    for (int v = u + 1; v <= 7; ++v) es.push_back({u, v});
                break;
            case 12: n = 6, es = {{5, 4}, {3, 6}, {3, 4}, {5, 6}, {3, 1}, {5, 2}, {2, 3}, {1, 2}}; break;
            case 13: n = 1; break;
            case 14: n = 4; break;
            default: return 3;
        }
        print(n, es, false);
        return 0;
    }
    if (mode == "max") {
        int n = 500, shape = (int)(seed % 5);
        vector<P> es;
        if (shape == 0) es = random_graph(n, 100);
        else if (shape == 1) es = random_graph(n, 50);
        else if (shape == 2) {
            set<P> s;
            for (int t = 0; t < 166; ++t) {
                int a = 3 * t + 1;
                s.insert({a, a + 1}), s.insert({a + 1, a + 2}), s.insert({a, a + 2});
                if (t) s.insert({a - 1, a});
            }
            s.insert({498, 499}), s.insert({499, 500});
            while ((int)s.size() < 2000) {
                int u = (int)rnd(1, n), v = (int)rnd(1, n);
                if (u != v) s.insert({min(u, v), max(u, v)});
            }
            es.assign(s.begin(), s.end());
        } else if (shape == 3) {
            // block k: stem s - t, 5-cycle b c d e f with base b = t's mate side, exits from c and f (odd vertices)
            for (int k = 0; k < 100; ++k) {
                int b = 5 * k + 1;
                es.push_back({b, b + 1}), es.push_back({b + 1, b + 2}), es.push_back({b + 2, b + 3}), es.push_back({b + 3, b + 4}), es.push_back({b + 4, b});
                if (k) es.push_back({b, b - 5});      // stems between blocks
                if (k) es.push_back({b + 1, b - 1});  // exits from odd vertices into the previous block
            }
        } else {
            set<P> s;
            while ((int)s.size() < 750) {
                int u = (int)rnd(1, n), v = (int)rnd(1, n);
                if (u != v) s.insert({min(u, v), max(u, v)});
            }
            es.assign(s.begin(), s.end());
        }
        print(n, es, true);
        return 0;
    }
    int n = (int)rnd(1, 10);
    vector<P> es = random_graph(n, (int)rnd(15, 70));
    print(n, es, true);
    return 0;
}
