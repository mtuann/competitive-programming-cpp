// Test generator for Library Checker Maximum Independent Set (1 <= N <= 40, simple undirected graph).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N M, then M edges "u v" (0-based), shuffled.
//   small  N <= 18, edge probability random in 0..100 percent (the brute force tries all 2^N subsets)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 40; shape by seed % 6: 0 random p = 1/2, 1 sparse p = 0.1, 2 dense p = 0.9, 3 13 disjoint
//          triangles + 1 vertex (3^13 maximal sets), 4 the cycle C40 (every degree 2), 5 random 3-regular-ish
//          (degree 3 everywhere: the branching worst case)
// Edge cases (all with N <= 20 for the brute force):
//   1. N = 1, M = 0 -> 1
//   2. N = 2, one edge -> 1
//   3. the official example_00 (2 x 4 ladder) -> 4
//   4. the official example_01 (three triangles in a chain) -> 3
//   5. complete graph K10 -> 1
//   6. N = 20, no edges -> 20 (no branching at all)
//   7. path on 20 vertices -> 10 (degree <= 1 rule only)
//   8. odd cycle C9 -> 4 (every degree is 2: the rule cannot start, one branch needed)
//   9. star with 15 leaves -> 15 (taking the center is the greedy trap)
//  10. complete bipartite K_{5,7} -> 7
//  11. Petersen graph -> 4
//  12. 6 disjoint triangles + 2 isolated vertices -> 8
//  13. complement of a perfect matching on 12 vertices -> 2
//  14. a 4 x 5 grid graph -> 10
//  15. the path 1 - 0 - 2 (the middle vertex comes first): taking a degree-2 vertex gives 1; answer 2
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, vector<pair<int, int>> e) {
    for (auto &[u, v] : e)
        if (rng() % 2) swap(u, v);
    shuffle(e.begin(), e.end(), rng);
    cout << n << " " << e.size() << "\n";
    for (auto [u, v] : e) cout << u << " " << v << "\n";
}

vector<pair<int, int>> randomEdges(int n, int pct) {
    vector<pair<int, int>> e;
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if (rnd(1, 100) <= pct) e.push_back({u, v});
    return e;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 29);
    vector<pair<int, int>> e;
    if (mode == "edge") {
        int n;
        switch (seed) {
            case 1: n = 1; break;
            case 2: n = 2, e = {{0, 1}}; break;
            case 3: n = 8, e = {{0, 1}, {2, 3}, {4, 5}, {6, 7}, {0, 2}, {2, 4}, {4, 6}, {1, 3}, {3, 5}, {5, 7}}; break;
            case 4: n = 7, e = {{0, 1}, {1, 2}, {2, 0}, {2, 3}, {3, 4}, {4, 2}, {4, 5}, {5, 6}, {6, 4}}; break;
            case 5: n = 10, e = randomEdges(10, 100); break;
            case 6: n = 20; break;
            case 7: n = 20; for (int v = 0; v + 1 < n; ++v) e.push_back({v, v + 1}); break;
            case 8: n = 9; for (int v = 0; v < n; ++v) e.push_back({v, (v + 1) % n}); break;
            case 9: n = 16; for (int v = 1; v < n; ++v) e.push_back({0, v}); break;
            case 10: n = 12; for (int u = 0; u < 5; ++u) for (int v = 5; v < 12; ++v) e.push_back({u, v}); break;
            case 11:
                n = 10;
                for (int i = 0; i < 5; ++i) e.push_back({i, (i + 1) % 5}), e.push_back({i, i + 5}), e.push_back({5 + i, 5 + (i + 2) % 5});
                break;
            case 12: n = 20; for (int t = 0; t < 6; ++t) e.push_back({3 * t, 3 * t + 1}), e.push_back({3 * t + 1, 3 * t + 2}), e.push_back({3 * t, 3 * t + 2}); break;
            case 13: n = 12; for (int u = 0; u < n; ++u) for (int v = u + 1; v < n; ++v) if (v != (u ^ 1)) e.push_back({u, v}); break;
            case 14: n = 20; for (int r = 0; r < 4; ++r) for (int c = 0; c < 5; ++c) { int v = 5 * r + c; if (c + 1 < 5) e.push_back({v, v + 1}); if (r + 1 < 4) e.push_back({v, v + 5}); } break;
            case 15: n = 3, e = {{1, 0}, {0, 2}}; break;
            default: return 3;
        }
        print(n, e);
        return 0;
    }
    if (mode == "max") {
        int n = 40, shape = (int)(seed % 6);
        if (shape == 0) e = randomEdges(n, 50);
        if (shape == 1) e = randomEdges(n, 10);
        if (shape == 2) e = randomEdges(n, 90);
        if (shape == 3) for (int t = 0; t < 13; ++t) e.push_back({3 * t, 3 * t + 1}), e.push_back({3 * t + 1, 3 * t + 2}), e.push_back({3 * t, 3 * t + 2});
        if (shape == 4) for (int v = 0; v < n; ++v) e.push_back({v, (v + 1) % n});
        if (shape == 5) {   // union of three random perfect matchings, duplicates removed
            set<pair<int, int>> s;
            for (int k = 0; k < 3; ++k) {
                vector<int> p(n);
                for (int i = 0; i < n; ++i) p[i] = i;
                shuffle(p.begin(), p.end(), rng);
                for (int i = 0; i < n; i += 2) s.insert({min(p[i], p[i + 1]), max(p[i], p[i + 1])});
            }
            e.assign(s.begin(), s.end());
        }
        print(n, e);
        return 0;
    }
    int n = rnd(1, 18);
    print(n, randomEdges(n, rnd(0, 100)));
    return 0;
}
