// Test generator for HDU 5306 Gorgeous Sequence (T test cases; n, m per case; sum n, sum m <= 10^6;
// 0 <= a_i, t < 2^31; operations "0 x y t" chmin, "1 x y" max, "2 x y" sum, 1 <= x <= y <= n).
// The judge always has T = 100; small and edge inputs use T = 1..3, max inputs T = 100.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  T <= 3, n, m <= 10; values from {0..5}, {0..30} or near 2^31 by seed
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    T = 100, sum n = sum m = 10^6; shape by seed % 4: 0 one big case (n = m = 10^6 - 99, the other 99
//          cases n = m = 1) with random operations; 1 the same big case with a[i] = i and chmin(1, n, t) with
//          t falling (each removes one distinct value); 2 the big case with ranges [1, n] and random t
//          (most work at the root); 3 one hundred cases n = m = 10^4, random
// Edge cases:
//   1. the sample
//   2. n = 1: chmin above the value (no change), then below it, then t = 0
//   3. all values equal 2^31 - 1, sum of 5 values (overflows int), then chmin to 0
//   4. t equal to the maximum (break), equal to the second maximum (an extra node), between them (a tag)
//   5. a = 1..8 and chmin(1, 8, t) for t = 7, 6, ..., 0 (one distinct value disappears each time)
//   6. three cases in one input (the tree must be rebuilt per case)
//   7. ranges touching x = 1 and y = n only, and single positions
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }
const long long TOP = (1LL << 31) - 1;

struct Case {
    vector<long long> a;
    vector<vector<long long>> ops;
};

void print(const vector<Case> &cs) {
    string out = to_string(cs.size()) + "\n";
    for (const Case &c : cs) {
        out += to_string(c.a.size()) + " " + to_string(c.ops.size()) + "\n";
        for (size_t i = 0; i < c.a.size(); ++i) out += to_string(c.a[i]) + (i + 1 < c.a.size() ? " " : "\n");
        for (const auto &o : c.ops) {
            for (size_t i = 0; i < o.size(); ++i) out += to_string(o[i]) + (i + 1 < o.size() ? " " : "\n");
        }
    }
    cout << out;
}

Case random_case(int n, int m, long long hi) {
    Case c;
    for (int i = 0; i < n; ++i) c.a.push_back(rnd(0, hi));
    for (int k = 0; k < m; ++k) {
        long long x = rnd(1, n), y = rnd(1, n);
        if (x > y) swap(x, y);
        int type = (int)rnd(0, 2);
        if (type == 0) c.ops.push_back({0, x, y, rnd(0, hi)});
        else c.ops.push_back({type, x, y});
    }
    return c;
}

bool edge(int k) {
    switch (k) {
        case 1: print({{{1, 2, 3, 4, 5}, {{1, 1, 5}, {2, 1, 5}, {0, 3, 5, 3}, {1, 1, 5}, {2, 1, 5}}}}); return true;
        case 2: print({{{9}, {{0, 1, 1, 10}, {2, 1, 1}, {0, 1, 1, 4}, {1, 1, 1}, {0, 1, 1, 0}, {2, 1, 1}}}}); return true;
        case 3:
            print({{{TOP, TOP, TOP, TOP, TOP}, {{2, 1, 5}, {1, 2, 4}, {0, 1, 5, TOP}, {2, 1, 5}, {0, 2, 4, 0}, {2, 1, 5}}}});
            return true;
        case 4:
            print({{{5, 9, 7, 9, 3, 7}, {{0, 1, 6, 9}, {2, 1, 6}, {0, 1, 6, 7}, {2, 1, 6}, {1, 1, 6}, {0, 1, 6, 6}, {2, 1, 6},
                                       {1, 2, 4}}}});
            return true;
        case 5: {
            Case c{{1, 2, 3, 4, 5, 6, 7, 8}, {}};
            for (int t = 7; t >= 0; --t) c.ops.push_back({0, 1, 8, t}), c.ops.push_back({2, 1, 8});
            print({c});
            return true;
        }
        case 6:
            print({{{4, 1}, {{0, 1, 2, 2}, {2, 1, 2}}}, {{7}, {{1, 1, 1}}}, {{3, 3, 8}, {{0, 2, 3, 5}, {2, 1, 3}, {1, 1, 3}}}});
            return true;
        case 7:
            print({{{6, 2, 8, 4, 10, 1},
                    {{0, 1, 1, 0}, {0, 6, 6, 0}, {2, 1, 6}, {0, 1, 6, 5}, {1, 1, 6}, {2, 2, 5}, {1, 5, 5}, {2, 6, 6}}}});
            return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Case> cs;
    if (mode == "max") {
        int shape = seed % 4;
        if (shape == 3) {
            for (int k = 0; k < 100; ++k) cs.push_back(random_case(10000, 10000, TOP));
        } else {
            int n = 1000000 - 99;
            Case c = random_case(n, n, TOP);
            if (shape == 1) {
                for (int i = 0; i < n; ++i) c.a[i] = i + 1;
                for (int k = 0; k < n; ++k) {
                    if (k % 2 == 0) c.ops[k] = {0, 1, n, n - k / 2 - 1};
                    else c.ops[k] = {2, rnd(1, n / 2), rnd(n / 2, n)};
                }
            } else if (shape == 2) {
                for (int k = 0; k < n; ++k) {
                    if (c.ops[k][0] == 0) c.ops[k] = {0, 1, n, rnd(0, TOP)};
                }
            }
            cs.push_back(c);
            for (int k = 0; k < 99; ++k) cs.push_back(random_case(1, 1, TOP));
        }
    } else {
        int T = (int)rnd(1, 3);
        long long hi = seed % 3 == 0 ? 5 : seed % 3 == 1 ? 30 : TOP;
        for (int k = 0; k < T; ++k) {
            Case c = random_case((int)rnd(1, 10), (int)rnd(1, 10), hi);
            if (hi == TOP)
                for (auto &v : c.a) v = TOP - rnd(0, 5);
            cs.push_back(c);
        }
    }
    print(cs);
    return 0;
}
