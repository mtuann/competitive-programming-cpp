// Test generator for CF 1738B Prefix Sum Addicts (t <= 1e5, 1 <= k <= n <= 1e5, |s_i| <= 1e9, sum of n <= 1e5).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints t, then per test "n k" and s_{n-k+1..n}.
//   small  t <= 6, n <= 5, |s| <= 15; half the tests come from a real sorted array (YES), half are random
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    sum of n = 1e5; shape by seed % 5: 0 one test n = k = 1e5 from a sorted array (YES),
//          1 the same with one tail value lowered (NO), 2 one test n = 1e5, k = 2, s = -1e9, 1e9 (YES;
//          the difference 2e9 and the bound 99999 * 2e9 overflow int), 3 t = 1e5 tests with n = k = 1 (the
//          largest t), 4 1e4 tests with n = 10, random sorted s
// Edge cases:
//   1. k = 1: always YES, even with a negative s_n
//   2. k = n, the differences go down: NO
//   3. the first block fits exactly: s = len * next (YES)
//   4. the first block is one unit too big (NO)
//   5. negative values: n = 7, k = 4, s = -6 -5 -3 0 (sample, YES)
//   6. k = n = 1 (YES)
//   7. the four samples in one input
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Test {
    int n, k;
    vector<long long> s;
};

void print(const vector<Test> &ts) {
    cout << ts.size() << '\n';
    for (auto &t : ts) {
        cout << t.n << ' ' << t.k << '\n';
        for (int i = 0; i < t.k; i++) cout << t.s[i] << (i + 1 == t.k ? '\n' : ' ');
    }
}

// the last k prefix sums of a random nondecreasing array with values in [lo, hi]
Test from_sorted(int n, int k, long long lo, long long hi) {
    vector<long long> a(n);
    for (auto &x : a) x = rnd(lo, hi);
    sort(a.begin(), a.end());
    vector<long long> pre(n + 1, 0);
    for (int i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
    return {n, k, vector<long long>(pre.begin() + (n - k + 1), pre.end())};
}

bool edge(int c) {
    switch (c) {
        case 1: print({{4, 1, {-7}}}); return true;
        case 2: print({{4, 4, {1, 3, 4, 6}}}); return true;
        case 3: print({{5, 3, {6, 8, 10}}}); return true;  // first block of 3 with sum 6, next value 2: 6 <= 3 * 2
        case 4: print({{5, 3, {7, 9, 11}}}); return true;  // 7 > 3 * 2
        case 5: print({{7, 4, {-6, -5, -3, 0}}}); return true;
        case 6: print({{1, 1, {5}}}); return true;
        case 7: print({{5, 5, {1, 2, 3, 4, 5}}, {7, 4, {-6, -5, -3, 0}}, {3, 3, {2, 3, 4}}, {3, 2, {3, 4}}}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Test> ts;
    if (mode == "max") {
        const int N = 100000;
        int shape = seed % 5;
        if (shape <= 1) {
            ts.push_back(from_sorted(N, N, -10000, 10000));  // |s| <= 1e9
            if (shape == 1) ts[0].s[N / 2] -= 1;            // breaks the order of two differences
        } else if (shape == 2) {
            ts.push_back({N, 2, {-1000000000, 1000000000}});
        } else if (shape == 3) {
            for (int i = 0; i < N; i++) ts.push_back({1, 1, {rnd(-1000000000, 1000000000)}});
        } else {
            for (int i = 0; i < N / 10; i++) {
                int k = rnd(1, 10);
                Test t{10, k, {}};
                for (int j = 0; j < k; j++) t.s.push_back(rnd(-1000000000, 1000000000));
                sort(t.s.begin(), t.s.end());
                ts.push_back(t);
            }
        }
    } else {
        int t = rnd(1, 6);
        for (int i = 0; i < t; i++) {
            int n = rnd(1, 5), k = rnd(1, n);
            if (rnd(0, 1)) {
                ts.push_back(from_sorted(n, k, -3, 3));
            } else {
                Test x{n, k, {}};
                for (int j = 0; j < k; j++) x.s.push_back(rnd(-15, 15));
                ts.push_back(x);
            }
        }
    }
    print(ts);
    return 0;
}
