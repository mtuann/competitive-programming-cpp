// Test generator for CSES 1728 Inversion Probability (1 <= n <= 100, 1 <= r_i <= 100).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then r_1 .. r_n.
//   small  n <= 6 and the product of the r_i at most 20000 (the brute force enumerates every array)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100; shape by seed % 4: 0 random r_i in 1..100, 1 every r_i = 100, 2 every r_i = 1 (answer 0),
//          3 r_i alternating 1 and 100
// Edge cases (all small enough for the brute force):
//   1. n = 1: no pair, answer 0.000000
//   2. every r_i = 1: every value is 1, answer 0.000000
//   3. the official sample 5 2 7
//   4. r = 2 64: the answer is exactly 1/128 = 0.0078125, a tie: half to even prints 0.007812
//   5. r = 2 64 1: exactly 191/128 = 1.4921875, a tie rounded up to 1.492188 (7 is odd)
//   6. r = 1 9: x_1 = 1 is never larger, answer 0
//   7. r = 9 1: x_2 = 1, so P(x_1 > x_2) = 8/9
//   8. r decreasing 6 5 4 3 2 (many inversions expected)
//   9. r increasing 2 3 4 5 6
//  10. n = 6, all r_i = 5 (every pair has the same probability 10/25)
//  11. r = 2 5 64: exactly 89/640 = 0.1390625, a tie whose terms are not exact in binary: prints 0.139062
//  12. r = 4 25 64: exactly 0.2709375, the same kind of tie, rounded up to 0.270938 (7 is odd)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &r) {
    cout << r.size() << '\n';
    for (size_t i = 0; i < r.size(); ++i) cout << r[i] << (i + 1 < r.size() ? ' ' : '\n');
}

bool edge(int c) {
    switch (c) {
        case 1: print({57}); return true;
        case 2: print({1, 1, 1, 1}); return true;
        case 3: print({5, 2, 7}); return true;
        case 4: print({2, 64}); return true;
        case 5: print({2, 64, 1}); return true;
        case 6: print({1, 9}); return true;
        case 7: print({9, 1}); return true;
        case 8: print({6, 5, 4, 3, 2}); return true;
        case 9: print({2, 3, 4, 5, 6}); return true;
        case 10: print({5, 5, 5, 5, 5, 5}); return true;
        case 11: print({2, 5, 64}); return true;
        case 12: print({4, 25, 64}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<int> r;
    if (mode == "max") {
        int shape = seed % 4;
        for (int i = 0; i < 100; ++i)
            r.push_back(shape == 0 ? (int)rnd(1, 100) : shape == 1 ? 100 : shape == 2 ? 1 : (i % 2 ? 100 : 1));
    } else {
        int n = (int)rnd(1, 6);
        long long product = 1;
        for (int i = 0; i < n; ++i) {
            int cap = (int)min<long long>(rng() % 3 == 0 ? 100 : 8, 20000 / product);
            int v = (int)rnd(1, max(1, cap));
            product *= v;
            r.push_back(v);
        }
    }
    print(r);
    return 0;
}
