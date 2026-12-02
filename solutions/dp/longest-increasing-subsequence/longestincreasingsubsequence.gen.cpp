// Test generator for Library Checker longest_increasing_subsequence (1 <= n <= 5e5, 0 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then the n values.
//   small  n <= 10; values in 0..3 (many ties, many optimal answers), 0..10, or near 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5e5; shape by seed % 4: 0 random, 1 strictly increasing (K = n, the longest parent chain),
//          2 all equal (K = 1), 3 strictly decreasing (K = 1, every value replaces tails[0])
// Edge cases:
//   1. n = 1, a = 0 (the smallest value)
//   2. all values equal (K = 1)
//   3. strictly increasing (K = n, every index)
//   4. strictly decreasing (K = 1)
//   5. 3 4 5 1: the final tails [1, 4, 5] is not a subsequence; the parent links must give 0 1 2
//   6. 2 5 1 6 0 7: the last tail of each length changes after it was used as a parent
//   7. equal values in a row: 1 1 2 2 3 3 (an index list with two equal values is wrong)
//   8. extreme values 0 and 1e9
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
        case 1: print({0}); return true;
        case 2: print({7, 7, 7, 7}); return true;
        case 3: print({0, 1, 2, 3, 4, 5, 6}); return true;
        case 4: print({6, 5, 4, 3, 2, 1, 0}); return true;
        case 5: print({3, 4, 5, 1}); return true;
        case 6: print({2, 5, 1, 6, 0, 7}); return true;
        case 7: print({1, 1, 2, 2, 3, 3}); return true;
        case 8: print({B, 0, B, 0, B}); return true;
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
        const int N = 500000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) x.push_back(rnd(0, 1000000000));
            else if (shape == 1) x.push_back(i);
            else if (shape == 2) x.push_back(123456789);
            else x.push_back(N - i);
        }
    } else {
        int n = rnd(1, 10), m = rnd(0, 2);
        for (int i = 0; i < n; ++i) x.push_back(m == 0 ? rnd(0, 3) : m == 1 ? rnd(0, 10) : rnd(999999990, 1000000000));
    }
    print(x);
    return 0;
}
