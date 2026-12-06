// Test generator for CSES 2084 Monster Game I (1 <= n <= 2e5, 1 <= x <= 1e6, s non-decreasing in [1, 1e6],
// x >= f_1 >= ... >= f_n >= 1).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n x, then s_1..s_n, then f_1..f_n.
//   small  n = 1..8, x <= 20, values small and often equal (equal slopes, equal queries)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random sorted, 1 every f distinct and the hull keeps almost every line
//          (f = x - i, s = i), 2 all values 1e6 (the largest answer 1e12), 3 many equal slopes (f in {x, x/2, 1})
// Edge cases:
//   1. n = 1 (kill the only monster with x: s_1 * x)
//   2. the sample (4800)
//   3. every f = x (killing never helps: s_n * x)
//   4. all f equal and smaller than x (equal slopes in the hull)
//   5. n = 3, x = s = f = 1e6 (answer 1e12, products near 1e12)
//   6. f_1 = 1 right away, then large s (kill the first monster)
//   7. all s equal
//   8. strictly decreasing f, increasing s (every line stays on the hull)
//   9. n = 2: skip the first monster (x small already)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(long long x, const vector<long long> &s, const vector<long long> &f) {
    cout << s.size() << ' ' << x << '\n';
    for (size_t i = 0; i < s.size(); ++i) cout << s[i] << (i + 1 < s.size() ? ' ' : '\n');
    for (size_t i = 0; i < f.size(); ++i) cout << f[i] << (i + 1 < f.size() ? ' ' : '\n');
}

bool edge(int k) {
    const long long M = 1000000;
    switch (k) {
        case 1: print(7, {5}, {3}); return true;
        case 2: print(100, {20, 30, 30, 50, 90}, {90, 60, 20, 20, 10}); return true;
        case 3: print(9, {1, 4, 6, 8}, {9, 9, 9, 9}); return true;
        case 4: print(10, {2, 3, 5, 7, 11}, {4, 4, 4, 4, 4}); return true;
        case 5: print(M, {M, M, M}, {M, M, M}); return true;
        case 6: print(50, {1, 100, 100, 100}, {1, 1, 1, 1}); return true;
        case 7: print(20, {6, 6, 6, 6, 6}, {18, 12, 7, 3, 1}); return true;
        case 8: print(8, {1, 2, 3, 4, 5, 6, 7}, {7, 6, 5, 4, 3, 2, 1}); return true;
        case 9: print(2, {100, 100}, {1, 1}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    long long x, smax;
    if (mode == "max") n = 200000, x = 1000000, smax = 1000000;
    else n = (int)rnd(1, 8), x = rnd(1, 20), smax = rnd(0, 1) ? 5 : 30;
    vector<long long> s(n), f(n);
    int shape = mode == "max" ? (int)(seed % 4) : -1;
    for (int i = 0; i < n; ++i) {
        if (shape == 1) s[i] = i + 1, f[i] = x - i;
        else if (shape == 2) s[i] = smax, f[i] = x;
        else if (shape == 3) s[i] = rnd(1, smax), f[i] = vector<long long>{x, x / 2, 1}[rnd(0, 2)];
        else s[i] = rnd(1, smax), f[i] = rnd(1, x);
    }
    sort(s.begin(), s.end());
    sort(f.rbegin(), f.rend());
    print(x, s, f);
    return 0;
}
