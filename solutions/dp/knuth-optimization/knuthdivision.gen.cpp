// Test generator for CSES 2088 Knuth Division (1 <= n <= 5000, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1..x_n.
//   small  n = 1..9, values 1..20 (sometimes 1..3, so many splits tie and the tie rule matters)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 5000; shape by seed % 5: 0 all 1e9 (the largest answer), 1 random 1..1e9,
//          2 increasing 1..5000, 3 one huge value among ones, 4 random 1..3 (ties everywhere)
// Edge cases:
//   1. n = 1 (no cut, answer 0)          2. n = 2 with 1e9 1e9 (2e9 > int)
//   3. the sample 2 7 3 2 5 (43)          4. all equal 7 x 6 (ties in every window)
//   5. increasing 1..8                    6. decreasing 8..1
//   7. 3 3 2 4 (24)
//   8. nine values of 1e9 (overflow check: 29e9)
//   9. one big value among ones 1 1 1 100 1 1 1
//  10. two big values at the ends 100 1 1 1 1 1 1 100
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &a) {
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

bool edge(int k) {
    const long long G = 1000000000LL;
    switch (k) {
        case 1: print({5}); return true;
        case 2: print({G, G}); return true;
        case 3: print({2, 7, 3, 2, 5}); return true;
        case 4: print(vector<long long>(6, 7)); return true;
        case 5: print({1, 2, 3, 4, 5, 6, 7, 8}); return true;
        case 6: print({8, 7, 6, 5, 4, 3, 2, 1}); return true;
        case 7: print({3, 3, 2, 4}); return true;
        case 8: print(vector<long long>(9, G)); return true;
        case 9: print({1, 1, 1, 100, 1, 1, 1}); return true;
        case 10: print({100, 1, 1, 1, 1, 1, 1, 100}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 5000;
        vector<long long> a(N);
        int shape = (int)(seed % 5);
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a[i] = 1000000000LL;
            else if (shape == 1) a[i] = rnd(1, 1000000000LL);
            else if (shape == 2) a[i] = i + 1;
            else if (shape == 3) a[i] = 1;
            else a[i] = rnd(1, 3);
        }
        if (shape == 3) a[rnd(0, N - 1)] = 1000000000LL;
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 9);
    long long hi = rnd(0, 2) == 0 ? 3 : 20;
    vector<long long> a(n);
    for (auto &x : a) x = rnd(1, hi);
    print(a);
    return 0;
}
