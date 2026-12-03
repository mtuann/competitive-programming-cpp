// Test generator for CSES 1693 Teleporters Path (2 <= n <= 1e5, 1 <= m <= 2e5, all pairs a b distinct).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n m" and m lines "a b" (teleporter a -> b).
//   small  n <= 5, m <= 9: half the seeds a random walk from level 1 to level n (a route exists when the walk
//          repeats no teleporter), the other half random distinct pairs (usually IMPOSSIBLE)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 1e5, m close to 2e5; shape by seed % 3: 0 a random walk 1 -> n (route exists), 1 the same walk
//          plus a separate directed cycle among other levels' teleporters that the walk never touches
//          (balances fine, IMPOSSIBLE by connectivity), 2 random distinct pairs (IMPOSSIBLE by balance)
// Edge cases:
//   1. n = 2, the single teleporter 1 -> 2
//   2. n = 2, the single teleporter 2 -> 1 (wrong direction: IMPOSSIBLE)
//   3. a directed cycle 1 -> 2 -> 3 -> 1 with n = 3 (balanced: a cycle, not a path ending at n: IMPOSSIBLE)
//   4. 1 -> 2 -> 5 plus a separate cycle 3 -> 4 -> 3 (n = 5; every balance right, the cycle is never reached:
//      IMPOSSIBLE, caught only by the m + 1 check)
//   5. 1 -> 4 plus a separate cycle 2 -> 3 -> 2 (n = 4; the same trap with a one-teleporter path)
//   6. the sample: 1->2, 1->3, 2->4, 2->5, 3->1, 4->2 (n = 5)
//   7. a loop back into level 1: 1 -> 2, 2 -> 1, 1 -> 3 (route 1 2 1 3)
//   8. the page's directed example (n = 4: 1->2, 2->3, 3->1, 1->4)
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
        case 2: print(2, {{2, 1}}); return true;
        case 3: print(3, {{1, 2}, {2, 3}, {3, 1}}); return true;
        case 4: print(5, {{1, 2}, {2, 5}, {3, 4}, {4, 3}}); return true;
        case 5: print(4, {{1, 4}, {2, 3}, {3, 2}}); return true;
        case 6: print(5, {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {3, 1}, {4, 2}}); return true;
        case 7: print(3, {{1, 2}, {2, 1}, {1, 3}}); return true;
        case 8: print(4, {{1, 2}, {2, 3}, {3, 1}, {1, 4}}); return true;
    }
    return false;
}

set<pair<int, int>> used;
bool add(vector<pair<int, int>> &e, int a, int b) {
    if (a == b || !used.insert({a, b}).second) return false;
    e.push_back({a, b});
    return true;
}

// A random walk from 1 that stops at n after about `len` teleporters; steps that repeat a pair are retried.
void walk(vector<pair<int, int>> &e, int n, int lo, int hi, int len) {
    int v = 1, tries = 0;
    while ((int)e.size() < len && tries++ < len * 20) {
        int w = rnd(lo, hi);
        if (w == n) continue;
        if (add(e, v, w)) v = w;
    }
    while (!add(e, v, n)) {  // finish at n (through a fresh middle level if v -> n already exists)
        int w = rnd(lo, hi);
        if (w != n && add(e, v, w)) v = w;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> e;
    if (mode == "small") {
        int n = rnd(2, 5);
        if (seed % 2 && n > 2) {
            walk(e, n, 1, n, rnd(1, 8));
        } else {
            int m = rnd(1, min(9, n * (n - 1)));
            while ((int)e.size() < m) add(e, rnd(1, n), rnd(1, n));
        }
        print(n, e);
        return 0;
    }
    int n = 100000, shape = seed % 3;
    const int M = 200000;
    if (shape == 0) {
        walk(e, n, 1, n, M - 5);
    } else if (shape == 1) {
        walk(e, n, 1, n - 1000, M - 1005);
        for (int v = n - 999; v < n; ++v) add(e, v, v + 1 == n ? n - 999 : v + 1);  // a cycle the walk never sees
    } else {
        while ((int)e.size() < M) add(e, rnd(1, n), rnd(1, n));
    }
    shuffle(e.begin(), e.end(), rng);
    print(n, e);
    return 0;
}
