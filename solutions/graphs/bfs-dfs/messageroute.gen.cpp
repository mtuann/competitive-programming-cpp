// Test generator for CSES 1667 Message Route (2 <= n <= 1e5, 1 <= m <= 2e5, no self-loops, no repeated pairs).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b".
//   small  n <= 8, a random simple graph (sometimes sparse, so node n is often unreachable)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m = 2e5; shape by seed % 3: 0 random graph, 1 one long path 1 - ... - n plus a
//          shortcut v - (v + 2) every 1000 vertices (answer 99 900 computers), 2 two halves with no edge
//          between them (IMPOSSIBLE)
// Edge cases:
//   1. n = 2, the single edge 1 - 2 (answer 2 computers)
//   2. n = 2 with m = 1 edge that is not 1 - 2 is impossible, so: n = 3, only edge 2 - 3 (IMPOSSIBLE)
//   3. 1 - 2 - 3 - 4 and the direct edge 1 - 4 listed last (a DFS that follows input order finds length 4 first)
//   4. a path 1 - 2 - ... - 8 in reverse input order (the answer is the whole path)
//   5. two shortest routes of equal length (1-2-4 and 1-3-4): any one is accepted
//   6. node n is connected to everything except the component of node 1 (IMPOSSIBLE)
//   7. a star centered at 1 (answer 2 computers)
//   8. 1-2, 1-3, 2-5, 3-4, 4-5: a queue reaches 5 from 2 (3 computers); a stack expands 3 first and
//      reaches 5 through 3 - 4 (4 computers)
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
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, {{1, 2}}); return true;
        case 2: print(3, {{2, 3}}); return true;
        case 3: print(4, {{1, 2}, {2, 3}, {3, 4}, {1, 4}}); return true;
        case 4: print(8, {{7, 8}, {6, 7}, {5, 6}, {4, 5}, {3, 4}, {2, 3}, {1, 2}}); return true;
        case 5: print(4, {{1, 2}, {1, 3}, {2, 4}, {3, 4}}); return true;
        case 6: print(6, {{1, 2}, {3, 6}, {4, 6}, {5, 6}, {3, 4}}); return true;
        case 7: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}); return true;
        case 8: print(5, {{1, 2}, {1, 3}, {2, 5}, {3, 4}, {4, 5}}); return true;
    }
    return false;
}

// Adds up to `want` random new edges between vertices in [lo, hi].
void randomEdges(set<pair<int, int>> &used, vector<pair<int, int>> &e, int lo, int hi, long long want) {
    long long tries = 0;
    while ((long long)e.size() < want && tries++ < want * 20) {
        int a = rnd(lo, hi), b = rnd(lo, hi);
        if (a == b) continue;
        pair<int, int> p = {min(a, b), max(a, b)};
        if (used.insert(p).second) e.push_back(rng() % 2 ? p : make_pair(p.second, p.first));
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    set<pair<int, int>> used;
    vector<pair<int, int>> e;
    int n;
    if (mode == "max") {
        n = 100000;
        const int M = 200000;
        int shape = seed % 3;
        if (shape == 0) {
            randomEdges(used, e, 1, n, M);
        } else if (shape == 1) {
            for (int v = 1; v < n; ++v) used.insert({v, v + 1}), e.push_back({v, v + 1});
            for (int v = 1; v + 2 <= n && (int)e.size() < M; v += 1000) used.insert({v, v + 2}), e.push_back({v, v + 2});
            shuffle(e.begin(), e.end(), rng);
        } else {
            randomEdges(used, e, 1, n / 2, M / 2);
            randomEdges(used, e, n / 2 + 1, n, M);
        }
    } else {
        n = rnd(2, 8);
        long long maxM = 1LL * n * (n - 1) / 2;
        randomEdges(used, e, 1, n, rnd(1, min<long long>(maxM, rng() % 2 ? n - 1 : maxM)));
    }
    print(n, e);
    return 0;
}
