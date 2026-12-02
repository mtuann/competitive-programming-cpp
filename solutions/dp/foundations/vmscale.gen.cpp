// Test generator for VNOJ VMSCALE (queries 1 <= L <= R <= 10000, up to 10^6 queries, as modelled by
// vmscale.cpp; the statement page oj.vnoi.info was not reachable when the kit was written).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints q, then q lines "L R".
//   small  q <= 6, intervals of length <= 40 anywhere in [1, 10000] (the brute force is O(len^3))
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    q = 10^6; shape by seed % 3: 0 random intervals, 1 every query [1, 10000], 2 single points
// Edge cases (every interval small enough for the brute force):
//   1. single points [1, 1] and [10000, 10000] (answer 0: nothing to weigh)
//   2. two candidates [1, 2], [9999, 10000]
//   3. [1, 150]: a long prefix, the cheapest pivots are powers of 3
//   4. [9850, 10000]: the right end of the range
//   5. intervals around 3^k: [243, 250], [726, 734], [6550, 6570]
//   6. the same query repeated 5 times
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<pair<int, int>> &qs) {
    cout << qs.size() << '\n';
    for (auto [l, r] : qs) cout << l << ' ' << r << '\n';
}

bool edge(int k) {
    switch (k) {
        case 1: print({{1, 1}, {10000, 10000}}); return true;
        case 2: print({{1, 2}, {9999, 10000}}); return true;
        case 3: print({{1, 150}}); return true;
        case 4: print({{9850, 10000}}); return true;
        case 5: print({{243, 250}, {726, 734}, {6550, 6570}}); return true;
        case 6: print(vector<pair<int, int>>(5, {17, 60})); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<pair<int, int>> qs;
    if (mode == "max") {
        int shape = seed % 3;
        for (int i = 0; i < 1000000; ++i) {
            if (shape == 1) qs.push_back({1, 10000});
            else if (shape == 2) {
                int p = rnd(1, 10000);
                qs.push_back({p, p});
            } else {
                int a = rnd(1, 10000), b = rnd(1, 10000);
                qs.push_back({min(a, b), max(a, b)});
            }
        }
    } else {
        int q = rnd(1, 6);
        for (int i = 0; i < q; ++i) {
            int l = rnd(1, 10000), len = rnd(1, 40);
            qs.push_back({l, min(10000, l + len - 1)});
        }
    }
    print(qs);
    return 0;
}
