// Test generator for CSES 1145 Increasing Subsequence (n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then the n values.
//   small  n <= 10; values in 1..3 (many ties), 1..10, or near 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random, 1 strictly increasing (answer n), 2 all equal (answer 1),
//          3 zigzag 2 1 4 3 6 5 ... (every second value replaces the last tail; answer n / 2)
// Edge cases:
//   1. n = 1
//   2. all values equal: strictly increasing means the answer is 1, not n
//   3. strictly increasing: the answer is n (every x is appended)
//   4. strictly decreasing: the answer is 1 (every x replaces tails[0])
//   5. a big first value: 9 1 2 3 (starting with the first element is wrong)
//   6. a small last value: 3 4 5 1 (tails = [1, 4, 5] is not a subsequence, but its size is right)
//   7. pairs of equal values: 1 1 2 2 3 3 (lower_bound, not upper_bound)
//   8. extreme values 1 and 1e9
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
        case 1: print({42}); return true;
        case 2: print({5, 5, 5, 5, 5}); return true;
        case 3: print({1, 2, 3, 4, 5, 6}); return true;
        case 4: print({6, 5, 4, 3, 2, 1}); return true;
        case 5: print({9, 1, 2, 3}); return true;
        case 6: print({3, 4, 5, 1}); return true;
        case 7: print({1, 1, 2, 2, 3, 3}); return true;
        case 8: print({B, 1, B, 1, B}); return true;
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
        for (int i = 0; i < N; ++i) {
            if (shape == 0) x.push_back(rnd(1, B));
            else if (shape == 1) x.push_back(i + 1);
            else if (shape == 2) x.push_back(B);
            else x.push_back((i ^ 1) + 1);               // 2 1 4 3 6 5 ...
        }
    } else {
        int n = rnd(1, 10), m = rnd(0, 2);
        for (int i = 0; i < n; ++i) x.push_back(m == 0 ? rnd(1, 3) : m == 1 ? rnd(1, 10) : rnd(999999990, 1000000000));
    }
    print(x);
    return 0;
}
