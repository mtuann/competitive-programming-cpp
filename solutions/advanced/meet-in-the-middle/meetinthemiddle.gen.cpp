// Test generator for CSES 1628 Meet in the Middle (1 <= n <= 40, 1 <= x <= 1e9, 1 <= t_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "n x", then t_1 .. t_n.
//   small  n <= 12; values 1..5 (many equal sums, x near half the total) or 1..1e9
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 40; shape by seed % 4: 0 random values up to 1e9, 1 every value 1 and x = 20 (the answer
//          C(40, 20) = 137846528820 needs long long), 2 values 1..10 (long runs of equal sums),
//          3 values near 1e9 (half sums near 2e10, beyond int)
// Edge cases:
//   1. n = 1, t_1 = x (answer 1)
//   2. n = 1, t_1 != x (answer 0)
//   3. the CSES sample (answer 3)
//   4. the page's worked example 1 2 3 2 2 3, x = 5 (answer 9: runs of equal sums on both sides)
//   5. every value equal, n = 20, x = 10 (C(20, 10) = 184756 from runs)
//   6. x larger than the total (answer 0)
//   7. x equals the sum of the whole left half (3 + 1 + 5 + 2 = 11)
//   8. six values 1e9, x = 1e9 (answer 6; a half sum 3e9 overflows int)
//   9. n = 2, odd split: one item on the left, one on the right
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &t) {
    cout << t.size() << ' ' << x << '\n';
    for (size_t i = 0; i < t.size(); ++i) cout << t[i] << (i + 1 < t.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    switch (c) {
        case 1: print(7, {7}); return true;
        case 2: print(3, {7}); return true;
        case 3: print(5, {1, 2, 3, 2}); return true;
        case 4: print(5, {1, 2, 3, 2, 2, 3}); return true;
        case 5: print(10, vector<long long>(20, 1)); return true;
        case 6: print(100, {3, 1, 4, 1, 5, 9, 2, 6}); return true;
        case 7: print(11, {3, 1, 5, 2, 8, 7, 6, 4}); return true;
        case 8: print(B, {B, B, B, B, B, B}); return true;
        case 9: print(5, {2, 3}); return true;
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
    vector<long long> t;
    long long x;
    if (mode == "max") {
        int shape = seed % 4;
        for (int i = 0; i < 40; ++i)
            t.push_back(shape == 0 ? rnd(1, B) : shape == 1 ? 1 : shape == 2 ? rnd(1, 10) : rnd(B - 100, B));
        if (shape == 0) x = rnd(1, B);
        else if (shape == 1) x = 20;
        else if (shape == 2) x = 110;
        else x = B;  // x <= 1e9: a single item near 1e9 can match
    } else {
        int n = rnd(1, 12);
        bool tiny = rnd(0, 3) > 0;
        long long total = 0;
        for (int i = 0; i < n; ++i) {
            t.push_back(tiny ? rnd(1, 5) : rnd(1, B));
            total += t.back();
        }
        if (tiny) x = max(1LL, min(B, rnd(total / 3, total / 2 + 1)));
        else {
            // half the time aim at a real subset sum
            long long s = 0;
            for (long long v : t)
                if (rng() & 1) s += v;
            x = (rng() & 1) && s >= 1 && s <= B ? s : rnd(1, B);
        }
    }
    print(x, t);
    return 0;
}
