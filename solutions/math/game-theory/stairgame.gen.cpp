// Test generator for CSES 1099 Stair Game (1 <= t <= 2 * 10^5, 1 <= n <= 2 * 10^5, 0 <= p_i <= 10^9,
// the sum of n over the tests at most 2 * 10^5). Prints t, then for each test n and the coins on stairs 1..n.
// Usage: ./gen <seed> [small|edge|max]   (default small)
//   small  t <= 5 tests of n <= 4 stairs with at most 8 coins in total (the brute force searches positions)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum n = 2 * 10^5; shape by seed % 3: 0 one test of 2 * 10^5 stairs up to 10^9, 1 10^5 tests of
//          two stairs, 2 coins only on the odd stairs (second) except one random even stair
// Edge cases:
//   1. one stair: its coins can never move, second (also with 0 coins)
//   2. every stair empty: second
//   3. coins only on stair 2: first moves them all down, first
//   4. coins only on the odd stairs 1 and 3: second (moving from 3 to 2 is undone from 2 to 1)
//   5. two equal even stairs 2 and 4: xor 0, second
//   6. even stairs 1 and 2 coins (xor 3): first; plus the same with stair 3 changed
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
    for (auto& p : tests) {
        cout << p.size() << '\n';
        for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
    }
}

bool edge(int c) {
    switch (c) {
        case 1: print({{5}, {0}}); return true;
        case 2: print({{0, 0, 0, 0}}); return true;
        case 3: print({{0, 3}}); return true;
        case 4: print({{2, 0, 3}, {0, 0, 1}}); return true;
        case 5: print({{1, 2, 0, 2}}); return true;
        case 6: print({{0, 1, 0, 2}, {0, 1, 4, 2}}); return true;
        case 7: print({{0, 2, 1}, {1, 1, 1, 1}, {5, 3}}); return true;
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
        if (shape == 0 || shape == 2) {
            tests.assign(1, vector<long long>(N));
            for (int i = 0; i < N; ++i) tests[0][i] = (shape == 2 && i % 2 == 1) ? 0 : rnd(0, 1000000000);
            if (shape == 2) tests[0][2 * rnd(0, N / 2 - 1) + 1] = rnd(0, 1000000000);
        }
        if (shape == 1)
            for (int i = 0; i < N / 2; ++i) tests.push_back({rnd(0, 1000000000), rnd(0, 1000000000)});
        print(tests);
        return 0;
    }
    int t = rnd(1, 5);
    for (int i = 0; i < t; ++i) {
        vector<long long> p(rnd(1, 4), 0);
        int coins = rnd(0, 8);
        for (int c = 0; c < coins; ++c) ++p[rnd(0, p.size() - 1)];
        tests.push_back(p);
    }
    print(tests);
    return 0;
}
