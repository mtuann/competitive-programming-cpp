// Test generator for CSES 1645 Nearest Smaller Values (n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n <= 10; values in 1..3 (many equal values: the tie policy matters) or 1..20
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random, 1 increasing (nothing is ever popped),
//          2 decreasing (each value pops the one before it), 3 all equal (answers all 0)
// Edge cases:
//   1. n = 1 (answer 0)
//   2. two equal values: the answer is strictly smaller, so 0 0
//   3. increasing values: every answer is the previous position
//   4. decreasing values: every answer is 0
//   5. all values equal (answers all 0)
//   6. one big pop: 5 6 7 8 1 2 (the 1 empties the stack)
//   7. values 1e9 and 1: the extremes of the range
//   8. the template's example 2 5 1 4 8 3 2 5 (the sample)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print({7}); return true;
        case 2: print({4, 4}); return true;
        case 3: print({1, 2, 3, 4, 5, 6}); return true;
        case 4: print({6, 5, 4, 3, 2, 1}); return true;
        case 5: print({3, 3, 3, 3, 3}); return true;
        case 6: print({5, 6, 7, 8, 1, 2}); return true;
        case 7: print({B, 1, B, B, 1, B}); return true;
        case 8: print({2, 5, 1, 4, 8, 3, 2, 5}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i)
            x.push_back(shape == 0 ? rnd(1, B) : shape == 1 ? i + 1 : shape == 2 ? B - i : B);
    } else {
        int n = rnd(1, 10);
        long long hi = rnd(0, 1) ? 3 : 20;
        for (int i = 0; i < n; ++i) x.push_back(rnd(1, hi));
    }
    print(x);
    return 0;
}
