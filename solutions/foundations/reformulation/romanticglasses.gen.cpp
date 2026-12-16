// Test generator for Codeforces 1915E - Romantic Glasses.
// Limits: 1 <= t <= 10^4, 1 <= n <= 2 * 10^5, 1 <= a_i <= 10^9, sum of n <= 2 * 10^5.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  t <= 6 tests, n <= 8, a_i in 1..4 (many YES and many NO)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n = 2 * 10^5; by (seed - 1) % 4: one test of random a_i up to 10^9 (almost surely NO
//          until a late repeat); one test 1, 2, 3, ..., n (signed prefixes 1, -1, 2, -2, ...: NO);
//          10^4 tests of n = 20; one test with a_i = 10^9 everywhere (YES at once: two equal neighbours)
// Edge cases:
//   1. n = 1 (NO: a single glass is never balanced)
//   2. n = 2 with equal values (YES)
//   3. the statement sample
//   4. n = 3, 1 3 2: odd l, odd r (YES with l = 1, r = 3, needs the empty prefix Q[0] = 0)
//   5. the balanced subarray is the whole array of length 10, nothing shorter (YES)
//   6. values 10^9 where the signed prefix needs 64 bits before it repeats: 10^9 at odd positions, 1 at even
//   7. 1 2 3 ... 12 (NO)
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<vector<long long>> &tests) {
    string out = to_string(tests.size()) + "\n";
    for (auto &a : tests) {
        out += to_string(a.size()) + "\n";
        for (size_t i = 0; i < a.size(); ++i) out += to_string(a[i]) + (i + 1 < a.size() ? " " : "\n");
    }
    fputs(out.c_str(), stdout);
}

bool edge(int id) {
    switch (id) {
    case 1: print({{5}}); return true;
    case 2: print({{7, 7}}); return true;
    case 3:
        print({{1, 3, 2}, {1, 1, 1, 1, 1, 1}, {1, 6, 9, 8, 55, 3, 14, 2, 7, 2}, {1, 2, 11, 4, 1, 5, 1, 2},
               {2, 6, 1, 5, 7, 8}, {2, 5, 10, 4, 4, 9, 6, 7, 8}});
        return true;
    case 4: print({{1, 3, 2}}); return true;
    case 5: print({{1, 2, 4, 8, 16, 32, 64, 128, 256, 171}}); return true;  // signed prefixes 1, -1, 3, -5, ..., 171, 0
    case 6: {
        vector<long long> a;
        for (int i = 1; i <= 12; ++i) a.push_back(i % 2 ? 1000000000LL : 1);
        print({a});
        return true;
    }
    case 7: {
        vector<long long> a;
        for (int i = 1; i <= 12; ++i) a.push_back(i);
        print({a});
        return true;
    }
    }
    return false;
}

int main(int argc, char **argv) {
    int seed = argc > 1 ? atoi(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 17);
    if (mode == "edge") return edge(seed) ? 0 : 3;
    vector<vector<long long>> tests;
    if (mode == "max") {
        const int N = 200000;
        int shape = (seed - 1) % 4;
        if (shape == 0) {
            vector<long long> a(N);
            for (auto &x : a) x = rnd(1, 1000000000);
            tests.push_back(a);
        } else if (shape == 1) {
            vector<long long> a(N);
            for (int i = 0; i < N; ++i) a[i] = i + 1;
            tests.push_back(a);
        } else if (shape == 2) {
            for (int k = 0; k < 10000; ++k) {
                vector<long long> a(20);
                for (auto &x : a) x = rnd(1, 1000000000);
                tests.push_back(a);
            }
        } else {
            tests.push_back(vector<long long>(N, 1000000000));
        }
    } else {
        int t = (int)rnd(1, 6);
        for (int k = 0; k < t; ++k) {
            vector<long long> a(rnd(1, 8));
            for (auto &x : a) x = rnd(1, 4);
            tests.push_back(a);
        }
    }
    print(tests);
    return 0;
}
