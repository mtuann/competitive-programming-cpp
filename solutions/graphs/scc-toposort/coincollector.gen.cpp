// Test generator for CSES 1686 Coin Collector (1 <= n <= 10^5, 1 <= m <= 2 * 10^5, 1 <= k_i <= 10^9; random tests use a != b,
// edge case 9 has self-loops, which the statement does not exclude).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n m, the coins k_1..k_n, then m edges "a b".
//   small  n <= 8, m <= 12, coins 1..20, random edges (cycles and DAG parts mixed); small enough for the brute force
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 10^5, m = 2 * 10^5, coins up to 10^9; shape by seed % 4: 0 random edges, 1 a chain 1 -> 2 -> ... -> n
//          (answer = the sum of all coins, about 10^14), 2 one big cycle plus chords (one SCC), 3 a chain of
//          3-vertex cycles with ids shuffled
// Edge cases:
//   1. n = 1, m = 0 (the answer is k_1)
//   2. the CSES sample (answer 16)
//   3. a single cycle 1 -> 2 -> 3 -> 4 -> 1: all coins
//   4. a heavy vertex that is a dead end vs a longer light path: 1 -> 2 (k 100), 1 -> 3 -> 4 -> 5 (k 40 each)
//   5. two 2-cycles joined one way: {1, 2} -> {3, 4}, plus a heavy isolated room 5
//   6. 8 rooms with 10^9 coins on one cycle: 8 * 10^9 does not fit in int
//   7. no edges at all: the richest single room
//   8. a cycle reached from two sides: 1 -> 3, 2 -> 3, 3 -> 4 -> 3, 4 -> 5 (ids against the order)
//   9. self-loops 1 -> 1, 2 -> 2, 3 -> 3 on the path 1 -> 2 -> 3 (the statement allows a = b; a loop must not become
//      a condensation edge c -> c, or Kahn never places c): answer 17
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

void print(const vector<long long> &k, const vector<pair<int, int>> &e) {  // k[1..n]
    int n = (int)k.size() - 1;
    cout << n << ' ' << e.size() << '\n';
    for (int v = 1; v <= n; ++v) cout << k[v] << (v < n ? ' ' : '\n');
    for (auto [a, b] : e) cout << a << ' ' << b << '\n';
}

bool edge(int c) {
    const long long G = 1000000000;
    switch (c) {
        case 1: print({0, 7}, {}); return true;
        case 2: print({0, 4, 5, 2, 7}, {{1, 2}, {2, 1}, {1, 3}, {2, 4}}); return true;
        case 3: print({0, 3, 1, 4, 1}, {{1, 2}, {2, 3}, {3, 4}, {4, 1}}); return true;
        case 4: print({0, 1, 100, 40, 40, 40}, {{1, 2}, {1, 3}, {3, 4}, {4, 5}}); return true;
        case 5: print({0, 1, 2, 3, 4, 50}, {{1, 2}, {2, 1}, {3, 4}, {4, 3}, {2, 3}}); return true;
        case 6: print({0, G, G, G, G, G, G, G, G}, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 7}, {7, 8}, {8, 1}}); return true;
        case 7: print({0, 5, 9, 2}, {}); return true;
        case 8: print({0, 6, 1, 2, 3, 4}, {{1, 3}, {2, 3}, {3, 4}, {4, 3}, {4, 5}}); return true;
        case 9: print({0, 5, 3, 9}, {{1, 1}, {1, 2}, {2, 2}, {2, 3}, {3, 3}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 100000, m = 200000, shape = seed % 4;
        vector<long long> k(n + 1);
        for (int v = 1; v <= n; ++v) k[v] = rnd(1, 1000000000);
        vector<pair<int, int>> e;
        auto random_edge = [&]() {
            int a = rnd(1, n), b = rnd(1, n - 1);
            if (b >= a) ++b;
            return make_pair(a, b);
        };
        if (shape == 1)
            for (int v = 1; v < n; ++v) e.push_back({v, v + 1});
        if (shape == 2)
            for (int v = 1; v <= n; ++v) e.push_back({v, v % n + 1});
        vector<int> lab(n + 1);
        iota(lab.begin(), lab.end(), 0);
        if (shape == 3) shuffle(lab.begin() + 1, lab.end(), rng);
        if (shape == 3) {
            for (int b = 0; b + 3 <= n; b += 3) {
                int x = lab[b + 1], y = lab[b + 2], z = lab[b + 3];
                e.push_back({x, y}), e.push_back({y, z}), e.push_back({z, x});
                if (b + 6 <= n) e.push_back({z, lab[b + 4]});
            }
        }
        while ((int)e.size() < m) {
            auto [a, b] = random_edge();
            if (shape == 1 || shape == 3) {  // chords forward only: the chain (of cycles) stays a long DAG path
                if (a > b) swap(a, b);
                a = lab[a], b = lab[b];
            }
            e.push_back({a, b});
        }
        print(k, e);
        return 0;
    }
    int n = rnd(1, 8), m = n == 1 ? 0 : rnd(0, 12);
    vector<long long> k(n + 1);
    for (int v = 1; v <= n; ++v) k[v] = rnd(1, 20);
    vector<pair<int, int>> e;
    for (int i = 0; i < m; ++i) {
        int a = rnd(1, n), b = rnd(1, n - 1);
        if (b >= a) ++b;
        e.push_back({a, b});
    }
    print(k, e);
    return 0;
}
