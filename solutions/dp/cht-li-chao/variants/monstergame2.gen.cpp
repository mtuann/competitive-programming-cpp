// Test generator for CSES 2085 Monster Game II (1 <= n <= 2e5, 1 <= x <= 1e6, 1 <= s_i, f_i <= 1e6, any order).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n x, then s_1..s_n, then f_1..f_n.
//   small  n = 1..8, values <= 20 (sometimes <= 4: ties and equal slopes)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random, 1 all values 1e6 (answer 1e12 = x * s_n, the largest), 2 s decreasing and
//          f increasing (queries move left, slopes grow: no monotone order), 3 s in [1, 3], f random (many ties)
// Edge cases:
//   1. n = 1 (s_1 * x)                  2. the sample (2600)
//   3. every f > x (killing makes later monsters slower: s_n * x)
//   4. all s and f equal                5. n = 3, x = s = f = 1e6 (1e12)
//   6. s decreasing, f decreasing       7. s increasing, f increasing (the Monster Game I order reversed)
//   8. a tiny f in the middle           9. x = 1 (the start is already the best skill)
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
        case 2: print(100, {50, 20, 30, 90, 30}, {60, 20, 20, 10, 90}); return true;
        case 3: print(5, {3, 1, 4, 1, 5}, {9, 8, 7, 6, 10}); return true;
        case 4: print(4, {4, 4, 4, 4}, {4, 4, 4, 4}); return true;
        case 5: print(M, {M, M, M}, {M, M, M}); return true;
        case 6: print(50, {9, 7, 5, 3, 1}, {40, 30, 20, 10, 5}); return true;
        case 7: print(50, {1, 3, 5, 7, 9}, {5, 10, 20, 30, 40}); return true;
        case 8: print(30, {10, 20, 1, 30, 40, 50}, {25, 28, 1, 29, 30, 30}); return true;
        case 9: print(1, {8, 6, 7, 5, 3}, {2, 3, 1, 4, 5}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int n = 200000;
        const long long M = 1000000;
        int shape = (int)(seed % 4);
        long long x = shape == 1 ? M : rnd(1, M);
        vector<long long> s(n), f(n);
        for (int i = 0; i < n; ++i) {
            if (shape == 0) s[i] = rnd(1, M), f[i] = rnd(1, M);
            else if (shape == 1) s[i] = M, f[i] = M;
            else if (shape == 2) s[i] = M - 4 * i, f[i] = 1 + 4 * i;
            else s[i] = rnd(1, 3), f[i] = rnd(1, M);
        }
        print(x, s, f);
        return 0;
    }
    int n = (int)rnd(1, 8);
    long long hi = rnd(0, 2) == 0 ? 4 : 20;
    long long x = rnd(1, hi);
    vector<long long> s(n), f(n);
    for (int i = 0; i < n; ++i) s[i] = rnd(1, hi), f[i] = rnd(1, hi);
    print(x, s, f);
    return 0;
}
