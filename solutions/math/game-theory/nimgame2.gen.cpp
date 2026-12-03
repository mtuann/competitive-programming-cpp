// Test generator for CSES 1098 Nim Game II (1 <= t <= 2 * 10^5, 1 <= n <= 2 * 10^5, 1 <= x_i <= 10^9,
// the sum of n over the tests at most 2 * 10^5). Prints t, then for each test n and the heaps.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  t <= 5 tests of n <= 3 heaps with 1..9 sticks (the brute force searches whole positions)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum n = 2 * 10^5; shape by seed % 3: 0 one test of 2 * 10^5 heaps up to 10^9, 1 2 * 10^5 tests of one
//          heap, 2 heaps that are multiples of 4 up to 10^9 (every residue 0: second) plus one random heap
// Edge cases:
//   1. one heap of 1, 2, 3 (first) and of 4 (second), one test each
//   2. one heap of 8: a multiple of 4, second
//   3. two equal heaps 5 5: xor 0, second
//   4. heaps 1 2 3: residues xor to 0, second (plain Nim xor of 1, 2, 3 is 0 too)
//   5. heaps 4 1: residues 0 and 1, first (plain Nim xor 5 also says first)
//   6. heaps 5 1: residues 1 and 1, second although plain Nim (5 ^ 1 = 4) says first
//   7. the CSES sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<vector<long long>>& tests) {
    cout << tests.size() << '\n';
    for (auto& h : tests) {
        cout << h.size() << '\n';
        for (size_t i = 0; i < h.size(); ++i) cout << h[i] << (i + 1 < h.size() ? ' ' : '\n');
    }
}

bool edge(int c) {
    switch (c) {
        case 1: print({{1}, {2}, {3}, {4}}); return true;
        case 2: print({{8}}); return true;
        case 3: print({{5, 5}}); return true;
        case 4: print({{1, 2, 3}}); return true;
        case 5: print({{4, 1}}); return true;
        case 6: print({{5, 1}}); return true;
        case 7: print({{5, 7, 2, 5}, {4, 1}, {4, 4, 4}}); return true;
    }
    return false;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<vector<long long>> tests;
    if (mode == "max") {
        const int N = 200000;
        int shape = seed % 3;
        if (shape == 0) {
            tests.assign(1, vector<long long>(N));
            for (auto& x : tests[0]) x = rnd(1, 1000000000);
        }
        if (shape == 1)
            for (int i = 0; i < N; ++i) tests.push_back({rnd(1, 1000000000)});
        if (shape == 2) {
            tests.assign(1, vector<long long>(N));
            for (auto& x : tests[0]) x = 4 * rnd(1, 250000000);
            tests[0][rnd(0, N - 1)] = rnd(1, 1000000000);
        }
        print(tests);
        return 0;
    }
    int t = rnd(1, 5);
    for (int i = 0; i < t; ++i) {
        vector<long long> h(rnd(1, 3));
        for (auto& x : h) x = rnd(1, 9);
        tests.push_back(h);
    }
    print(tests);
    return 0;
}
