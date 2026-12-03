// Test generator for Sqrt of Formal Power Series (Library Checker sqrt_of_formal_power_series):
// N, then a_0..a_(N-1); 1 <= N <= 500000, 0 <= a_i < 998244353. Prints -1 if there is no root.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 10; by seed % 3: a random series (often no root), the square of a random series with
//          0..3 leading zeros (always a root), a random series with an even number of leading zeros
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000; by seed % 3: a_0 = 4 then random; a_0 = a_1 = 0, a_2 = 9 then random;
//          a_0 = a non-square (answer -1)
// Edge cases:
//   1. sample 1 (4 / 0 0 9 12)
//   2. sample 2 (4 / 0 0 10 12): 10 is not a square modulo 998244353, -1
//   3. A = 0: the zero series is a root
//   4. N = 1, a_0 = 4
//   5. odd lowest power: 0 5 1 1, -1
//   6. a_0 = MOD - 1 = -1: a square, because MOD = 1 (mod 4)
//   7. 1 + x: sqrt(1 + x) = 1 + x/2 - x^2/8 + ...
//   8. lowest power 4 (even, x^2 factor) with a square coefficient 16
//   9. N = 2, a = 0 3: odd lowest power, -1
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

string line(const vector<long long>& v) {
    string s;
    for (size_t i = 0; i < v.size(); ++i) s += to_string(v[i]) + (i + 1 < v.size() ? " " : "");
    return s + "\n";
}

void print(const vector<long long>& a) { fputs((to_string(a.size()) + "\n" + line(a)).c_str(), stdout); }

bool edge(int c) {
    switch (c) {
        case 1: print({0, 0, 9, 12}); break;
        case 2: print({0, 0, 10, 12}); break;
        case 3: print({0, 0, 0, 0, 0}); break;
        case 4: print({4}); break;
        case 5: print({0, 5, 1, 1}); break;
        case 6: print({MOD - 1, 2, 3}); break;
        case 7: print({1, 1, 0, 0, 0, 0}); break;
        case 8: print({0, 0, 0, 0, 16, 3, 1, 4}); break;
        case 9: print({0, 3}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 500000, shape = (int)(seed % 3);
        vector<long long> a(n);
        for (auto& x : a) x = rnd(0, MOD - 1);
        if (shape == 0) a[0] = 4;
        if (shape == 1) a[0] = a[1] = 0, a[2] = 9;
        if (shape == 2) a[0] = 5;                                    // 5 is not a square modulo 998244353
        print(a);
        return 0;
    }
    int n = (int)rnd(1, 10), shape = (int)(seed % 3);
    vector<long long> a(n, 0);
    if (shape == 1) {
        vector<long long> g(n, 0);
        int z = (int)rnd(0, 3);
        for (int i = z; i < n; ++i) g[i] = rnd(0, seed % 2 ? 3 : MOD - 1);
        for (int i = 0; i < n; ++i)
            for (int j = 0; i + j < n; ++j) a[i + j] = (a[i + j] + g[i] * g[j]) % MOD;
    } else {
        int z = shape == 2 ? 2 * (int)rnd(0, 2) : 0;
        for (int i = z; i < n; ++i) a[i] = rnd(0, 9);
    }
    print(a);
}
