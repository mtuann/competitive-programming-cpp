// Test generator for CSES 1641 Sum of Three Values (n <= 5000, 1 <= x, a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x", then a_1 .. a_n.
//   small  n <= 8, values 1..10 and x up to 30 in four tests out of five (duplicates, both verdicts);
//          otherwise values near 1e9 or tiny, with x up to 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 4: 0 random values and x, 1 even values with odd x (IMPOSSIBLE,
//          the full O(n^2) scan), 2 even values plus one odd value that takes part in an answer,
//          3 all values 1e9 with x = 1e9 (IMPOSSIBLE, every pair sum too large)
// Edge cases:
//   1. n = 1 (IMPOSSIBLE)
//   2. n = 2 (IMPOSSIBLE)
//   3. n = 3 and the three values sum to x
//   4. n = 3 and they do not (IMPOSSIBLE)
//   5. 3 3 5 with x = 9: only "3 + 3 + 3" would work, and it needs a third 3 (IMPOSSIBLE); a scan
//      that lets l start at i uses position i twice
//   6. 3 3 3 with x = 9: three equal values at three positions
//   7. the CSES sample: printed positions must be the original ones, not the sorted ones
//   8. values from 6e8 to 1e9 and x = 1e9 (IMPOSSIBLE): every sum of three overflows int
//   9. x smaller than any sum of three (IMPOSSIBLE)
//  10. n = 40, all values 1, x = 3
//  11. n = 40, all values 1, x = 2 (IMPOSSIBLE)
//  12. the only triple is the smallest, a middle and the largest value of the sorted order
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &a) {
    cout << a.size() << ' ' << x << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(3, {1}); return true;
        case 2: print(3, {1, 2}); return true;
        case 3: print(10, {5, 2, 3}); return true;
        case 4: print(11, {5, 2, 3}); return true;
        case 5: print(9, {3, 3, 5}); return true;
        case 6: print(9, {3, 3, 3}); return true;
        case 7: print(8, {2, 7, 5, 1}); return true;
        case 8: print(B, {B, B - 1, B - 2, 600000000, 700000000}); return true;
        case 9: print(3, {5, 6, 7, 8}); return true;
        case 10: print(3, vector<long long>(40, 1)); return true;
        case 11: print(2, vector<long long>(40, 1)); return true;
        case 12: print(92, {40, 11, 22, 50, 31, 49, 13}); return true;  // only 11 + 31 + 50
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    const long long B = 1000000000;
    vector<long long> a;
    long long x;
    if (mode == "max") {
        const int N = 5000;
        int shape = seed % 4;
        if (shape == 0) {
            x = rnd(3, B);
            for (int i = 0; i < N; ++i) a.push_back(rnd(1, B));
        } else if (shape == 1) {
            x = 2 * rnd(1, B / 2 - 1) + 1;
            for (int i = 0; i < N; ++i) a.push_back(2 * rnd(1, B / 2));
        } else if (shape == 2) {
            x = B - 1;  // odd: a triple must contain the only odd value
            for (int i = 0; i < N - 3; ++i) a.push_back(2 * rnd(1, B / 2));
            long long e1 = 2 * rnd(1, B / 8), e2 = 2 * rnd(1, B / 8);
            a.push_back(e1);
            a.push_back(e2);
            a.push_back(x - e1 - e2);  // odd, positive
            for (int i = (int)a.size() - 1; i > 0; --i) swap(a[i], a[rnd(0, i)]);
        } else {
            x = B;
            a.assign(N, B);
        }
    } else {
        int n = (int)rnd(1, 8);
        bool big = rnd(0, 4) == 0;
        for (int i = 0; i < n; ++i) a.push_back(big ? (rnd(0, 1) ? rnd(B - 10, B) : rnd(1, 20)) : rnd(1, 10));
        x = big ? rnd(B - 30, B) : rnd(3, 30);
    }
    print(x, a);
    return 0;
}
