// Test generator for Library Checker Matrix Product (1 <= N, M, K <= 1024, entries in [0, 998244353)).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints "N M K", then A (N rows), then B (M rows).
//   small  N, K in 1..6 and M in 1..40 (crosses the reduction period 16), entries small or near MOD
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    shape by seed % 3: 0 N = M = K = 1024 random, 1 N = M = K = 1024 all entries MOD - 1 (largest
//          accumulators), 2 thin: 1024 x 1024 times 1024 x 1
// Edge cases:
//   1. 1 x 1 x 1 with zero        2. 1 x 1 x 1 with MOD - 1 squared       3. the first sample (2 2 2)       
//   4. M = 15, all MOD - 1        5. M = 16, all MOD - 1                   6. M = 17, all MOD - 1
//   7. M = 33, all MOD - 1        8. a row vector times a column vector (1 x 40 x 1)
//   9. a column times a row (40 x 1 x 40, an outer product)               10. identity times a random matrix
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

template <class FA, class FB>
void print(int n, int m, int p, FA entryA, FB entryB) {
    string o = to_string(n) + " " + to_string(m) + " " + to_string(p) + "\n";
    for (int i = 0; i < n; ++i)
        for (int k = 0; k < m; ++k) o += to_string(entryA(i, k)) + (k + 1 < m ? " " : "\n");
    for (int k = 0; k < m; ++k)
        for (int j = 0; j < p; ++j) o += to_string(entryB(k, j)) + (j + 1 < p ? " " : "\n");
    cout << o;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    auto rand_entry = [](int, int) { return rnd(0, MOD - 1); };
    auto full = [](int, int) { return MOD - 1; };
    if (mode == "edge") {
        switch (seed) {
            case 1: print(1, 1, 1, [](int, int) { return 0LL; }, [](int, int) { return 5LL; }); break;
            case 2: print(1, 1, 1, full, full); break;
            case 3: cout << "2 2 2\n1 1\n1 0\n5 2\n3 1\n"; break;
            case 4: print(2, 15, 3, full, full); break;
            case 5: print(2, 16, 3, full, full); break;
            case 6: print(2, 17, 3, full, full); break;
            case 7: print(3, 33, 2, full, full); break;
            case 8: print(1, 40, 1, rand_entry, rand_entry); break;
            case 9: print(40, 1, 40, rand_entry, rand_entry); break;
            case 10: print(5, 5, 4, [](int i, int k) { return (long long)(i == k); }, rand_entry); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "max") {
        int shape = seed % 3;
        if (shape == 0) print(1024, 1024, 1024, rand_entry, rand_entry);
        else if (shape == 1) print(1024, 1024, 1024, full, full);
        else print(1024, 1024, 1, rand_entry, rand_entry);
        return 0;
    }
    int n = rnd(1, 6), m = rnd(1, 40), p = rnd(1, 6);
    bool near = rnd(0, 1);
    auto e = [&](int, int) { return near ? rnd(MOD - 10, MOD - 1) : rnd(0, 9); };
    print(n, m, p, e, e);
    return 0;
}
