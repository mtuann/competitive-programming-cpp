// Test generator for CSES 1090 Ferris Wheel (n <= 2e5, x <= 1e9, every p_i <= x; at most two children
// per gondola).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x", then p_1 .. p_n.
//   small  n <= 10 (the brute force is a DP over 2^n subsets); small x gives ties and exact fits
//          (p_i + p_j == x); one test in five has x = 1e9, so a pair sum reaches 2e9 (just below INT_MAX)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5, x = 1e9; shape by seed % 4: 0 random weights, 1 every weight x (no pairs),
//          2 every weight x / 2 (all pairs), 3 weights in [x / 3, x]
// Edge cases:
//   1. n = 1 (answer 1)
//   2. n = 2, p_1 + p_2 == x exactly: they share (answer 1)
//   3. n = 2, p_1 + p_2 == x + 1: they do not (answer 2)
//   4. every weight equals x (answer n = 6)
//   5. n = 6 children of weight 1, x = 2 (answer 3)
//   6. n = 5 (odd), every weight x / 2 (answer 3)
//   7. x = 1e9 and four weights 1e9: p_i + p_j = 2e9, just below INT_MAX = 2147483647 (answer 4)
//   8. anti-greedy 1 2 8 9 with x = 10: pairing the two lightest is wrong (answer 2)
//   9. reverse sorted input 9 8 7 6 5 4 3 2 1 with x = 10 (answer 5)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &p) {
    cout << p.size() << ' ' << x << '\n';
    for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(5, {3}); return true;
        case 2: print(10, {4, 6}); return true;
        case 3: print(10, {5, 6}); return true;
        case 4: print(7, {7, 7, 7, 7, 7, 7}); return true;
        case 5: print(2, {1, 1, 1, 1, 1, 1}); return true;
        case 6: print(8, {4, 4, 4, 4, 4}); return true;
        case 7: print(B, {B, B, B, B}); return true;
        case 8: print(10, {1, 2, 8, 9}); return true;
        case 9: print(10, {9, 8, 7, 6, 5, 4, 3, 2, 1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> p;
    long long x;
    if (mode == "max") {
        x = 1000000000;
        int shape = seed % 4;
        for (int i = 0; i < 200000; ++i)
            p.push_back(shape == 0 ? rnd(1, x) : shape == 1 ? x : shape == 2 ? x / 2 : rnd(x / 3, x));
    } else {
        int n = rnd(1, 10);
        x = rnd(0, 4) == 0 ? 1000000000 : rnd(1, 12);
        long long lo = x >= 3 && rnd(0, 1) ? x / 3 : 1;
        for (int i = 0; i < n; ++i) p.push_back(rnd(lo, x));
    }
    print(x, p);
    return 0;
}
