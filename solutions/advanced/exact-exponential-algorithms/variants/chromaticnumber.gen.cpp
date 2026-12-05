// Test generator for Library Checker "Chromatic Number": 1 <= N <= 20, 0 <= M <= N(N-1)/2, simple graph, 0-based.
// Prints "N M" and M lines "u v".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 9, a random density
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 20 (shape 0: N = 17..20); shape by seed % 6: 0 random density (as the judge's big tests), 1 dense
//          (90%), 2 sparse (10%), 3 ten disjoint edges (the judge's matching test), 4 a path with shuffled labels,
//          5 five K4s joined in a cycle (the judge's clique_cycle shape, answer 10); vertex labels shuffled
// Edge cases:
//   1. N = 1, M = 0: 1
//   2. one edge: 2
//   3. N = 20, M = 0 (the judge's second example): 1
//   4. K20: 20 (the loop ends at k = N - 1 and must still answer N)
//   5. the judge's first example: 3
//   6. ten disjoint edges on 20 vertices: 2
//   7. the path 0..19: 2
//   8. the cycle C20: 2
//   9. the cycle C19 plus an isolated vertex: 3
//  10. a triangle plus an isolated vertex: 3 (c_3 = 42: a modulus 2, 3 or 7 answers 4)
//  11. the Grotzsch graph (triangle-free, 11 vertices) plus 9 isolated vertices: 4
//  12. the complete 4-partite graph K_{5,5,5,5}: 4
//  13. K5 plus 15 isolated vertices: 5
//  14. the wheel: a hub joined to the cycle C19: 4
//  15. five K4s joined in a cycle (C5[K4]): 10
//  16. a random graph on 20 vertices with density 50%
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
using E = vector<pair<int, int>>;

void print(int n, E e, bool shuffle_labels) {
    vector<int> id(n);
    iota(id.begin(), id.end(), 0);
    if (shuffle_labels) shuffle(id.begin(), id.end(), rng);
    for (auto &[u, v] : e) {
        u = id[u], v = id[v];
        if (shuffle_labels && (rng() & 1)) swap(u, v);
    }
    if (shuffle_labels) shuffle(e.begin(), e.end(), rng);
    printf("%d %d\n", n, (int)e.size());
    for (auto [u, v] : e) printf("%d %d\n", u, v);
}
E random_edges(int n, int pct) {
    E e;
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if (rnd(0, 99) < pct) e.push_back({u, v});
    return e;
}
E clique(int first, int k) {
    E e;
    for (int u = first; u < first + k; ++u)
        for (int v = u + 1; v < first + k; ++v) e.push_back({u, v});
    return e;
}
E cycle(int first, int len) {
    E e;
    for (int i = 0; i < len; ++i) e.push_back({first + i, first + (i + 1) % len});
    return e;
}
E clique_cycle() {                                        // five K4 blocks, consecutive blocks fully joined
    E e;
    for (int c = 0; c < 5; ++c) {
        for (auto x : clique(4 * c, 4)) e.push_back(x);
        int d = (c + 1) % 5;
        for (int a = 0; a < 4; ++a)
            for (int b = 0; b < 4; ++b) e.push_back({4 * c + a, 4 * d + b});
    }
    return e;
}

int main(int argc, char **argv) {
    unsigned long long seed = argc > 1 ? strtoull(argv[1], nullptr, 10) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") {
        E e;
        switch (seed) {
            case 1: print(1, {}, false); break;
            case 2: print(2, {{0, 1}}, false); break;
            case 3: print(20, {}, false); break;
            case 4: print(20, clique(0, 20), false); break;
            case 5: print(5, {{0, 1}, {0, 2}, {0, 4}, {1, 3}, {2, 3}, {2, 4}, {3, 4}}, false); break;
            case 6:
                for (int v = 0; v < 20; v += 2) e.push_back({v, v + 1});
                print(20, e, false);
                break;
            case 7:
                for (int v = 0; v + 1 < 20; ++v) e.push_back({v, v + 1});
                print(20, e, false);
                break;
            case 8: print(20, cycle(0, 20), false); break;
            case 9: print(20, cycle(0, 19), false); break;
            case 10: print(4, clique(0, 3), false); break;
            case 11:
                for (int i = 0; i < 5; ++i) {
                    e.push_back({i, (i + 1) % 5});
                    e.push_back({5 + i, (i + 1) % 5}), e.push_back({5 + i, (i + 4) % 5});
                    e.push_back({5 + i, 10});
                }
                print(20, e, false);
                break;
            case 12:
                for (int u = 0; u < 20; ++u)
                    for (int v = u + 1; v < 20; ++v)
                        if (u % 4 != v % 4) e.push_back({u, v});
                print(20, e, false);
                break;
            case 13: print(20, clique(0, 5), false); break;
            case 14:
                e = cycle(1, 19);
                for (int v = 1; v < 20; ++v) e.push_back({0, v});
                print(20, e, false);
                break;
            case 15: print(20, clique_cycle(), false); break;
            case 16: print(20, random_edges(20, 50), true); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int shape = (int)(seed % 6), n = 20;
        E e;
        if (shape == 0) n = (int)rnd(17, 20), e = random_edges(n, (int)rnd(0, 100));
        if (shape == 1) e = random_edges(n, 90);
        if (shape == 2) e = random_edges(n, 10);
        if (shape == 3)
            for (int v = 0; v < 20; v += 2) e.push_back({v, v + 1});
        if (shape == 4)
            for (int v = 0; v + 1 < 20; ++v) e.push_back({v, v + 1});
        if (shape == 5) e = clique_cycle();
        print(n, e, true);
        return 0;
    }
    int n = (int)rnd(1, 9);
    print(n, random_edges(n, (int)rnd(0, 100)), true);
    return 0;
}
