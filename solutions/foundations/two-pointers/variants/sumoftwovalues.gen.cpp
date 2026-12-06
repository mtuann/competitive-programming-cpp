// Test generator for CSES 1640 Sum of Two Values (n <= 2e5, 1 <= x, a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x", then a_1 .. a_n.
//   small  n <= 8 with values 1..10 (duplicates: x = 2v with v once must be IMPOSSIBLE, twice must be
//          found); one test in five mixes values near 1e9 (a_i + a_j up to 2e9, just below INT_MAX) with x near 1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 3: 0 random values and x, 1 even values with odd x (IMPOSSIBLE,
//          the full scan), 2 the only pair is the two middle values of the sorted order
// Edge cases:
//   1. n = 1 (IMPOSSIBLE)
//   2. n = 2, x = 2v with v twice (1 2)
//   3. x = 2v with v only once (IMPOSSIBLE)
//   4. values near 1e9 plus one pair summing to x = 1e9: a_i + a_j up to 2e9, just below INT_MAX = 2147483647
//   5. the answer uses the first and the last position
//   6. no pair at all (IMPOSSIBLE)
//   7. x smaller than every value (IMPOSSIBLE)
//   8. the CSES sample: positions must be the original ones, not the sorted ones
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
        case 1: print(2, {1}); return true;
        case 2: print(10, {5, 5}); return true;
        case 3: print(10, {5, 1, 7}); return true;
        case 4: print(B, {B, B - 1, 600000000, B, 400000000}); return true;
        case 5: print(9, {4, 1, 1, 1, 5}); return true;
        case 6: print(20, {1, 2, 3, 4}); return true;
        case 7: print(3, {5, 6, 7}); return true;
        case 8: print(8, {2, 7, 5, 1}); return true;
    }
    return false;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> a;
    long long x;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 3;
        if (shape == 0) {
            x = rnd(1, B);
            for (int i = 0; i < N; ++i) a.push_back(rnd(1, B));
        } else if (shape == 1) {
            x = 2 * rnd(1, B / 2 - 1) + 1;
            for (int i = 0; i < N; ++i) a.push_back(2 * rnd(1, B / 2));
        } else {
            x = B - 1;  // odd: an even value needs the only odd value as its partner
            for (int i = 0; i < N - 2; ++i) a.push_back(2 * rnd(1, B / 2));
            a.push_back(x - 2 * rnd(1, B / 2 - 1));  // the only odd value
            a.push_back(x - a.back());               // its even partner, so an answer exists
            for (int i = (int)a.size() - 1; i > 0; --i) swap(a[i], a[rnd(0, i)]);
        }
    } else {
        int n = rnd(1, 8);
        bool big = rnd(0, 4) == 0;
        for (int i = 0; i < n; ++i)
            a.push_back(big ? (rnd(0, 1) ? rnd(999999990, 1000000000) : rnd(1, 20)) : rnd(1, 10));
        x = big ? rnd(999999990, 1000000000) : rnd(1, 20);
    }
    print(x, a);
    return 0;
}
