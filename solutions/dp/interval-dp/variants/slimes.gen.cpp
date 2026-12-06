// Test generator for AtCoder EDPC N Slimes (2 <= n <= 400, 1 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1..a_n.
//   small  n = 2..8, values 1..20 (sometimes 1..3, so ties between splits are common)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 400; shape by seed % 4: 0 all 1e9 (the largest answer), 1 random 1..1e9,
//          2 increasing 1..400, 3 one huge value among ones
// Edge cases:
//   1. n = 2 (one merge)                2. n = 2 with 1e9 1e9 (cost 2e9 > int)
//   3. worked example 3 3 2 4 (24; merging the cheapest pair first gives 25)
//   4. all equal (10 x 5: 120)          5. increasing 10 20 30 40 (190)
//   6. decreasing 40 30 20 10 (190)     7. sample 7 6 8 6 1 1 (68)
//   8. eight values of 1e9 (overflow check: 24e9)
//   9. one big value among ones 1 1 1 100 1 1 1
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
        case 1: print({5, 7}); return true;
        case 2: print({G, G}); return true;
        case 3: print({3, 3, 2, 4}); return true;
        case 4: print({10, 10, 10, 10, 10}); return true;
        case 5: print({10, 20, 30, 40}); return true;
        case 6: print({40, 30, 20, 10}); return true;
        case 7: print({7, 6, 8, 6, 1, 1}); return true;
        case 8: print(vector<long long>(8, G)); return true;
        case 9: print({1, 1, 1, 100, 1, 1, 1}); return true;
        default: return false;
    }
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        const int N = 400;
        vector<long long> a(N);
        int shape = (int)(seed % 4);
        for (int i = 0; i < N; ++i) {
            if (shape == 0) a[i] = 1000000000LL;
            else if (shape == 1) a[i] = rnd(1, 1000000000LL);
            else if (shape == 2) a[i] = i + 1;
            else a[i] = 1;
        }
        if (shape == 3) a[rnd(0, N - 1)] = 1000000000LL;
        print(a);
        return 0;
    }
    int n = (int)rnd(2, 8);
    long long hi = rnd(0, 2) == 0 ? 3 : 20;
    vector<long long> a(n);
    for (auto &x : a) x = rnd(1, hi);
    print(a);
    return 0;
}
