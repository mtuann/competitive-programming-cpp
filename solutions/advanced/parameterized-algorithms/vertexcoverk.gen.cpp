// Test generator for Vertex Cover Of Size At Most k: 1 <= n <= 2e5, 0 <= m <= 2e5, 0 <= k <= 20, u != v,
// edges may repeat. Prints "n m k" and m lines "u v".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, m <= 16 random edges (some repeated), 0 <= k <= n
//   edge   edge case number <seed> from the list below; exit code 3 after the last one (all n <= 20: the brute
//          force tries every subset)
//   max    n = m = 2e5, k = 20; shape by seed % 5: 0 a planted cover of 20 vertices touched by every edge (the
//          kernel forces them all); 1 a random graph on 40 vertices with degrees <= 15, its edges repeated up to m
//          (no vertex is forced, the search tree must refute it); 2 a planted cover of exactly 20 low-degree vertices
//          among 80 (yes, found by the search), ids shuffled, edges repeated; 3 a random sparse graph (more than k^2
//          edges after the kernel: no); 4 the cycle C_41 (minimum cover 21) plus repeats
// Edge cases:
//   1. n = 1, m = 0, k = 0: the empty cover
//   2. no edges, k = 3: the empty cover
//   3. one edge, k = 0: -1
//   4. one edge, k = 1
//   5. a star with 6 leaves, k = 1: the kernel forces the center
//   6. a star with 6 leaves, k = 6: degree 6 = k is NOT forced (boundary of the rule)
//   7. a triangle, k = 1: -1
//   8. a triangle, k = 2
//   9. repeated edges: 1-2 three times, 3-4, 2-5, k = 2: {2, 3} (degrees counted with repeats force 1: wrong -1)
//  10. K5, k = 3: -1
//  11. K5, k = 4
//  12. cascade: star 1 with 5 leaves, star 7 with 3 leaves, edge 11-12, k = 3: forcing 1 lowers k so 7 is forced
//  13. a matching of 5 edges, k = 4: -1, only 5 <= k^2 edges, so the search tree must refute it
//  14. a matching of 5 edges, k = 2: -1 by the edge count (5 > k^2 = 4)
//  15. the path 1..20, k = 10 (minimum cover 10)
//  16. the path 1..20, k = 9: -1
//  17. the cycle 1..19, k = 9: -1 (minimum cover 10)
//  18. the Petersen graph, k = 6 (its minimum cover)
//  19. the Petersen graph, k = 5: -1
//  20. the page's worked example (7 vertices, 7 edges), k = 3: {1, 2, 6}
//  21. K_{3,8}, k = 3: the three vertices of degree 8 are forced
//  22. K_{4,4}, k = 3: -1 (the kernel forces three vertices, then an edge is left with k = 0)
//  23. n = 20 random dense graph, k = 20 (k >= n: any graph has a cover)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
using E = vector<pair<int, int>>;

void print(int n, int k, const E& e) {
    printf("%d %d %d\n", n, (int)e.size(), k);
    for (auto [u, v] : e) printf("%d %d\n", u, v);
}
E star(int c, int first, int leaves) {
    E e;
    for (int i = 0; i < leaves; ++i) e.push_back({c, first + i});
    return e;
}
E complete(int n) {
    E e;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v) e.push_back({u, v});
    return e;
}
E path(int n) {
    E e;
    for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
    return e;
}
E petersen() {
    E e;
    for (int i = 0; i < 5; ++i) {
        e.push_back({i + 1, (i + 1) % 5 + 1});            // outer cycle
        e.push_back({i + 1, i + 6});                      // spokes
        e.push_back({i + 6, (i + 2) % 5 + 6});            // inner pentagram
    }
    return e;
}
E biclique(int a, int b) {
    E e;
    for (int u = 1; u <= a; ++u)
        for (int v = 1; v <= b; ++v) e.push_back({u, a + v});
    return e;
}
void pad(E& e, int m) {                                   // repeat random existing edges (both orientations) up to m
    size_t base = e.size();
    while ((int)e.size() < m) {
        auto [u, v] = e[rnd(0, (long long)base - 1)];
        if (rng() & 1) swap(u, v);
        e.push_back({u, v});
    }
}

int main(int argc, char** argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        E e;
        switch (seed) {
            case 1: print(1, 0, {}); break;
            case 2: print(5, 3, {}); break;
            case 3: print(2, 0, {{1, 2}}); break;
            case 4: print(2, 1, {{2, 1}}); break;
            case 5: print(7, 1, star(1, 2, 6)); break;
            case 6: print(7, 6, star(1, 2, 6)); break;
            case 7: print(3, 1, {{1, 2}, {2, 3}, {3, 1}}); break;
            case 8: print(3, 2, {{1, 2}, {2, 3}, {3, 1}}); break;
            case 9: print(5, 2, {{1, 2}, {1, 2}, {2, 1}, {3, 4}, {2, 5}}); break;
            case 10: print(5, 3, complete(5)); break;
            case 11: print(5, 4, complete(5)); break;
            case 12:
                e = star(1, 2, 5);
                for (auto x : star(7, 8, 3)) e.push_back(x);
                e.push_back({11, 12});
                print(12, 3, e);
                break;
            case 13: print(10, 4, {{1, 2}, {3, 4}, {5, 6}, {7, 8}, {9, 10}}); break;
            case 14: print(10, 2, {{1, 2}, {3, 4}, {5, 6}, {7, 8}, {9, 10}}); break;
            case 15: print(20, 10, path(20)); break;
            case 16: print(20, 9, path(20)); break;
            case 17: e = path(19), e.push_back({19, 1}), print(19, 9, e); break;
            case 18: print(10, 6, petersen()); break;
            case 19: print(10, 5, petersen()); break;
            case 20: print(7, 3, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {2, 3}, {4, 6}, {6, 7}}); break;
            case 21: print(11, 3, biclique(3, 8)); break;
            case 22: print(8, 3, biclique(4, 4)); break;
            case 23:
                for (int u = 1; u <= 20; ++u)
                    for (int v = u + 1; v <= 20; ++v)
                        if (rnd(0, 2)) e.push_back({u, v});
                print(20, 20, e);
                break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        const int n = 200000, m = 200000, k = 20;
        E e;
        vector<int> id(n + 1);
        iota(id.begin(), id.end(), 0);
        shuffle(id.begin() + 1, id.end(), rng);           // random vertex names
        int shape = (int)(seed % 5);
        if (shape == 0) {
            while ((int)e.size() < m) {
                int c = (int)rnd(1, k), o = (int)rnd(1, n);
                if (c != o) e.push_back({c, o});
            }
        } else if (shape == 1) {
            vector<int> deg(41);
            for (int t = 0; t < 4000 && e.size() < 300; ++t) {
                int u = (int)rnd(1, 40), v = (int)rnd(1, 40);
                if (u == v || deg[u] >= 15 || deg[v] >= 15) continue;
                bool dup = false;
                for (auto [a, b] : e) dup |= (a == u && b == v) || (a == v && b == u);
                if (dup) continue;
                e.push_back({u, v}), ++deg[u], ++deg[v];
            }
            pad(e, m);
        } else if (shape == 2) {
            vector<int> deg(81);                          // cover 1..20, independent side 21..80
            for (int t = 0; t < 20000 && e.size() < 390; ++t) {
                int u = (int)rnd(1, 20), v = (int)rnd(1, 80);
                if (u == v || deg[u] >= 20 || deg[v] >= 20) continue;
                bool dup = false;
                for (auto [a, b] : e) dup |= (a == u && b == v) || (a == v && b == u);
                if (dup) continue;
                e.push_back({u, v}), ++deg[u], ++deg[v];
            }
            pad(e, m);
        } else if (shape == 3) {
            while ((int)e.size() < m) {
                int u = (int)rnd(1, n), v = (int)rnd(1, n);
                if (u != v) e.push_back({u, v});
            }
        } else {
            e = path(41), e.push_back({41, 1});
            pad(e, m);
        }
        for (auto& [u, v] : e) u = id[u], v = id[v];
        shuffle(e.begin(), e.end(), rng);
        print(n, k, e);
        return 0;
    }
    int n = (int)rnd(1, 10), m = n == 1 ? 0 : (int)rnd(0, 16);
    E e;
    for (int i = 0; i < m; ++i) {
        int u = (int)rnd(1, n), v = (int)rnd(1, n);
        if (u == v) v = u % n + 1;
        e.push_back({u, v});
    }
    print(n, (int)rnd(0, n), e);
    return 0;
}
