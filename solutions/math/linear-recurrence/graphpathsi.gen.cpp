// Test generator for CSES 1723 Graph Paths I (1 <= n <= 100, 1 <= m <= n(n-1), 1 <= k <= 1e9; directed edges
// a -> b with a != b; m <= n(n-1) allows every ordered pair once, so the generator never repeats an edge).
// Usage: ./gen <seed> [small|edge|max] (default small). Prints "n m k" and m lines "a b".
//   small  2 <= n <= 6, 1 <= m <= n(n-1) random distinct edges, 1 <= k <= 40 (the brute force runs k steps)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100, k close to 1e9; shape by seed % 3: 0 the complete digraph (m = 9900, answer
//          ((n-1)^k - (-1)^k) / n mod p), 1 random edges with m = 5000, 2 a directed cycle 1 -> 2 -> ... -> 100 -> 1
//          plus 100 random edges
// Edge cases:
//   1. n = 2, the edge 1 -> 2, k = 1 (1)
//   2. n = 2, the edge 2 -> 1 only, k = 1 (0: wrong direction)
//   3. n = 2, both edges, k = 2 (0: an even k ends at node 1)
//   4. the sample (2)
//   5. a directed cycle 1 -> 2 -> 3 -> 4 -> 1, k = 7 (1: only when k = 3 mod 4)
//   6. the same cycle, k = 6 (0)
//   7. node n unreachable: 1 <-> 2, 3 -> 1, k = 5 (0)
//   8. the complete digraph on 5 nodes, k = 1000 (large counts, every product reduced)
//   9. 1 -> 2 with k = 1000 and no way back (0)
//  10. the complete digraph on 4 nodes, k = 1 (1)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, long long k, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << ' ' << k << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

vector<pair<int, int>> complete(int n) {
    vector<pair<int, int>> e;
    for (int a = 1; a <= n; ++a)
        for (int b = 1; b <= n; ++b)
            if (a != b) e.push_back({a, b});
    return e;
}

bool edge(int c) {
    switch (c) {
        case 1: print(2, 1, {{1, 2}}); return true;
        case 2: print(2, 1, {{2, 1}}); return true;
        case 3: print(2, 2, {{1, 2}, {2, 1}}); return true;
        case 4: print(3, 8, {{1, 2}, {2, 3}, {3, 1}, {3, 2}}); return true;
        case 5: print(4, 7, {{1, 2}, {2, 3}, {3, 4}, {4, 1}}); return true;
        case 6: print(4, 6, {{1, 2}, {2, 3}, {3, 4}, {4, 1}}); return true;
        case 7: print(3, 5, {{1, 2}, {2, 1}, {3, 1}}); return true;
        case 8: print(5, 1000, complete(5)); return true;
        case 9: print(2, 1000, {{1, 2}}); return true;
        case 10: print(4, 1, complete(4)); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    bool big = mode == "max";
    int n = big ? 100 : (int)rnd(2, 6);
    long long k = big ? rnd(900000000, 1000000000) : rnd(1, 40);
    int shape = big ? seed % 3 : 1;
    auto all = complete(n);
    shuffle(all.begin(), all.end(), rng);
    vector<pair<int, int>> e;
    if (shape == 0) {
        e = all;
    } else if (shape == 1) {
        int m = big ? 5000 : (int)rnd(1, (long long)all.size());
        e.assign(all.begin(), all.begin() + m);
    } else {
        for (int v = 1; v <= n; ++v) e.push_back({v, v % n + 1});
        for (auto [a, b] : all) {
            if ((int)e.size() == 2 * n) break;
            if (b != a % n + 1) e.push_back({a, b});
        }
        shuffle(e.begin(), e.end(), rng);
    }
    print(n, k, e);
    return 0;
}
