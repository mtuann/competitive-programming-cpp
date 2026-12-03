// Test generator for CSES Police Chase: 2 <= n <= 500, 1 <= m <= 1000 two-way streets "a b", at most one street
// between two crossings (a != b); print the fewest streets to close so that 1 and n are disconnected.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n 2..9, m 1..min(14, all pairs) distinct streets; by seed % 3: random, dense, or two clusters joined
//          by a few bridges (a small cut that is not next to 1 or n)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 500, m = 1000; by seed % 3: random streets; two halves of 250 crossings joined by exactly 7 streets;
//          1 and n each with degree about 30 inside a dense core (the cut is around 1 or n)
// Edge cases:
//   1. the statement sample (2)
//   2. n = 2, one street 1 - 2 (1)
//   3. 1 and n already disconnected (0: print only "0")
//   4. a cut in the middle: two triangles joined by one street (1)
//   5. a star where every crossing touches both 1 and n (n - 2 + 1 streets with 1 - n)
//   6. a street listed as "n 1" (direction in the input must not matter)
//   7. the full graph on 6 crossings (5)
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <set>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(int n, vector<pair<int, int>> es) {
    string out = to_string(n) + " " + to_string(es.size()) + "\n";
    for (auto [a, b] : es) out += to_string(a) + " " + to_string(b) + "\n";
    fputs(out.c_str(), stdout);
}

// m distinct random streets among the pairs accepted by ok(a, b)
template <class F>
vector<pair<int, int>> pick(int n, int m, F ok) {
    vector<pair<int, int>> all;
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b)
            if (ok(a, b)) all.push_back({a, b});
    shuffle(all.begin(), all.end(), rng);
    if ((int)all.size() > m) all.resize(m);
    for (auto &e : all)
        if (rnd(0, 1)) swap(e.first, e.second);
    return all;
}

bool edge(int k) {
    switch (k) {
        case 1: print(4, {{1, 2}, {1, 3}, {2, 3}, {3, 4}, {1, 4}}); break;
        case 2: print(2, {{1, 2}}); break;
        case 3: print(5, {{1, 2}, {2, 3}, {4, 5}}); break;
        case 4: print(6, {{1, 2}, {2, 3}, {3, 1}, {3, 4}, {4, 5}, {5, 6}, {6, 4}}); break;
        case 5: print(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {2, 6}, {3, 6}, {4, 6}, {5, 6}, {1, 6}}); break;
        case 6: print(3, {{3, 1}, {1, 2}, {2, 3}}); break;
        case 7: print(6, pick(6, 15, [](int, int) { return true; })); break;
        default: return false;
    }
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 500, m = 1000, kind = seed % 3;
        vector<pair<int, int>> es;
        if (kind == 0) {
            es = pick(n, m, [](int, int) { return true; });
        } else if (kind == 1) {
            // halves {1..250} and {251..500}: 993 streets inside the halves, 7 across
            es = pick(n, 993, [](int a, int b) { return (a <= 250) == (b <= 250); });
            auto across = pick(n, 7, [](int a, int b) { return a <= 250 && b > 250; });
            es.insert(es.end(), across.begin(), across.end());
        } else {
            // a dense core 2..60 (about 940 streets), 1 and n attached to 30 core crossings each
            es = pick(n, 940, [](int a, int b) { return a >= 2 && b <= 60; });
            for (int i = 0; i < 30; ++i) es.push_back({1, 2 + i}), es.push_back({31 + i, n});
        }
        shuffle(es.begin(), es.end(), rng);
        print(n, es);
        return 0;
    }
    int n = (int)rnd(2, 9), kind = seed % 3, all = n * (n - 1) / 2;
    vector<pair<int, int>> es;
    if (kind == 0) es = pick(n, (int)rnd(1, min(14, all)), [](int, int) { return true; });
    else if (kind == 1) es = pick(n, min(all, 14), [](int, int) { return true; });
    else {
        int h = n / 2;
        es = pick(n, 12, [&](int a, int b) { return (a <= h) == (b <= h); });
        auto bridges = pick(n, (int)rnd(1, 2), [&](int a, int b) { return a <= h && b > h; });
        es.insert(es.end(), bridges.begin(), bridges.end());
        if (es.empty()) es.push_back({1, n});
    }
    print(n, es);
}
