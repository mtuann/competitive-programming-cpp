// Test generator for Codeforces 1608B Build the Permutation (t <= 1e4, 2 <= n <= 1e5, 0 <= a, b <= n,
// sum of n <= 1e5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then t lines "n a b".
//   small  t <= 6 tests, n <= 8 (the brute force tries all n! permutations), a and b mostly near the
//          boundary |a - b| <= 1, a + b <= n - 2 so that both answers (-1 and a permutation) appear
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n = 1e5; shape by seed % 3: 0 one test n = 1e5 with a + b = n - 2 (the longest core),
//          1 t = 1e4 tests with n = 10 (the most tests the statement allows; a, b random), 2 random tests
//          with random feasible or infeasible (a, b)
// Edge cases:
//   1. the Codeforces sample (1 3 2 4 / any valid / -1)
//   2. n = 2: a = b = 0 (any order) and a = 1 (impossible: no interior position)
//   3. n = 3: (1, 0), (0, 1), (1, 1) (a + b = 2 > n - 2 = 1: impossible)
//   4. a = b = 0 for n = 2..8 (a monotone permutation)
//   5. |a - b| = 2: (2, 0), (0, 2), (3, 1) with n = 8 (impossible: extrema alternate)
//   6. a + b = n - 2 exactly: (3, 3) n = 8, (3, 2) n = 7, (2, 3) n = 7 (every interior position used)
//   7. a + b = n - 1: (3, 2) n = 6 (impossible)
//   8. a = b = n (both at the upper limit of the statement)
//   9. b = a + 1 with a leftover tail: (1, 2) n = 8, (0, 1) n = 8 (the low core, tail on the right)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<tuple<int, int, int>> &tests) {
    cout << tests.size() << '\n';
    for (auto [n, a, b] : tests) cout << n << ' ' << a << ' ' << b << '\n';
}

bool edge(int c) {
    switch (c) {
        case 1: print({{4, 1, 1}, {6, 1, 2}, {6, 4, 0}}); return true;
        case 2: print({{2, 0, 0}, {2, 1, 0}, {2, 0, 1}}); return true;
        case 3: print({{3, 1, 0}, {3, 0, 1}, {3, 1, 1}}); return true;
        case 4: print({{2, 0, 0}, {3, 0, 0}, {5, 0, 0}, {8, 0, 0}}); return true;
        case 5: print({{8, 2, 0}, {8, 0, 2}, {8, 3, 1}}); return true;
        case 6: print({{8, 3, 3}, {7, 3, 2}, {7, 2, 3}}); return true;
        case 7: print({{6, 3, 2}, {6, 2, 3}}); return true;
        case 8: print({{2, 2, 2}, {7, 7, 7}}); return true;
        case 9: print({{8, 1, 2}, {8, 0, 1}, {8, 1, 0}}); return true;
    }
    return false;
}

// a random (a, b): usually on or near the feasibility boundary
tuple<int, int, int> pick(int n) {
    int a, b;
    int kind = rnd(0, 3);
    if (kind == 0) {
        a = rnd(0, n);
        b = rnd(0, n);
    } else {
        int s = rnd(0, n - 1);  // a + b, possibly n - 1 (one too many)
        a = s / 2 + (s % 2 ? rnd(0, 1) : 0);
        b = s - a;
        if (kind == 3 && a >= 1) a -= 1, b += 1;  // |a - b| may become 2
    }
    return {n, a, b};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<tuple<int, int, int>> tests;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 3;
        if (shape == 0) tests.push_back({N, (N - 2) / 2, (N - 2) / 2});
        else if (shape == 1)
            for (int i = 0; i < 10000; ++i) tests.push_back(pick(N / 10000));
        else {
            int left = N;
            while (left >= 2 && (int)tests.size() < 10000) {
                int n = rnd(2, min(left, 3000));
                tests.push_back(pick(n));
                left -= n;
            }
        }
    } else {
        int t = rnd(1, 6);
        for (int i = 0; i < t; ++i) tests.push_back(pick(rnd(2, 8)));
    }
    print(tests);
    return 0;
}
