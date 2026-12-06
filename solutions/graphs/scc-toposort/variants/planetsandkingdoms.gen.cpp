// Test generator for CSES 1683 Planets and Kingdoms (1 <= n <= 10^5, 1 <= m <= 2 * 10^5; random tests use
// a != b, edge case 9 has self-loops, which the statement does not exclude).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, then m teleporters "a b" (a -> b).
//   small  n <= 9, m <= 14, random edges
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 2 * 10^5; shape by seed % 4: 0 random edges (one giant SCC likely), 1 a path 1 -> ... -> n
//          plus forward chords (n kingdoms), 2 one big cycle (one kingdom), 3 many 3-cycles with shuffled ids
// Edge cases:
//   1. n = 1, m = 0
//   2. n = 2, edge 1 -> 2 (two kingdoms)
//   3. n = 2, edges 1 -> 2, 2 -> 1 (one kingdom)
//   4. the CSES sample (2 kingdoms)
//   5. a path 5 -> 4 -> 3 -> 2 -> 1 (every planet alone)
//   6. two cycles joined one way, ids interleaved: 1 -> 3 -> 1, 2 -> 4 -> 2, 3 -> 2
//   7. a figure eight: 1 -> 2 -> 3 -> 1 and 3 -> 4 -> 5 -> 3 (one kingdom through a shared planet)
//   8. no edges, n = 4 (four kingdoms)
//   9. self-loops 1 -> 1 and 3 -> 3 (not excluded by the statement) next to the 2-cycle 1 <-> 2: two kingdoms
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

void print(int n, const vector<pair<int, int>> &e) {
    cout << n << ' ' << e.size() << '\n';
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print(1, {}); return true;
        case 2: print(2, {{1, 2}}); return true;
        case 3: print(2, {{1, 2}, {2, 1}}); return true;
        case 4: print(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 4}}); return true;
        case 5: print(5, {{5, 4}, {4, 3}, {3, 2}, {2, 1}}); return true;
        case 6: print(4, {{1, 3}, {3, 1}, {2, 4}, {4, 2}, {3, 2}}); return true;
        case 7: print(5, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 3}}); return true;
        case 8: print(4, {}); return true;
        case 9: print(3, {{1, 1}, {1, 2}, {2, 1}, {3, 3}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n = mode == "max" ? 100000 : (int)rnd(1, 9);
    int m = mode == "max" ? 200000 : (n == 1 ? 0 : (int)rnd(0, 14));
    int shape = mode == "max" ? seed % 4 : 0;
    vector<pair<int, int>> e;
    vector<int> lab(n + 1);
    iota(lab.begin(), lab.end(), 0);
    shuffle(lab.begin() + 1, lab.end(), rng);
    if (shape == 1)
        for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
    if (shape == 2)
        for (int v = 1; v <= n; ++v) e.push_back({v, v % n + 1});
    if (shape == 3)
        for (int b = 0; b + 3 <= n; b += 3)
            e.push_back({lab[b + 1], lab[b + 2]}), e.push_back({lab[b + 2], lab[b + 3]}), e.push_back({lab[b + 3], lab[b + 1]});
    while ((int)e.size() < m) {
        int a = rnd(1, n), b = rnd(1, n - 1);
        if (b >= a) ++b;
        if (shape == 1 && a > b) swap(a, b);
        if (shape == 3) {  // chords forward in the hidden order only: the kingdoms stay the triples
            if (a > b) swap(a, b);
            a = lab[a], b = lab[b];
        }
        e.push_back({a, b});
    }
    print(n, e);
    return 0;
}
