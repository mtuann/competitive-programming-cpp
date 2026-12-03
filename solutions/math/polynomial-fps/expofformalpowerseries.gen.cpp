// Test generator for Exp of Formal Power Series (Library Checker exp_of_formal_power_series):
// N, then a_0..a_(N-1); 1 <= N <= 500000, 0 <= a_i < 998244353, a_0 = 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 12, a_0 = 0; by seed % 3: values in [0, 3], anywhere in [0, MOD), or MOD - 1 - [0, 2]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000, a_0 = 0; by seed % 2: random; all a_i = MOD - 1 for i >= 1
// Edge cases:
//   1. the sample (5 / 0 1 2 3 4)
//   2. N = 1 (the answer is 1)
//   3. a = 0: exp(0) = 1
//   4. a = x: exp(x) = sum x^i / i!
//   5. a = -x: alternating 1 / i!
//   6. a = x + x^2/2 + ... = -log(1 - x): exp is 1 / (1 - x), all ones
//   7. a = x^5 only (a sparse series: the first terms stay 1, 0, 0, ...)
//   8. N = 17 random (one above a power of two)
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
long long inv(long long x) { long long r = 1, e = MOD - 2; for (x %= MOD; e; e >>= 1, x = x * x % MOD) if (e & 1) r = r * x % MOD; return r; }

bool edge(int c) {
    switch (c) {
        case 1: print({0, 1, 2, 3, 4}); break;
        case 2: print({0}); break;
        case 3: print({0, 0, 0, 0, 0}); break;
        case 4: print({0, 1, 0, 0, 0, 0, 0, 0}); break;
        case 5: print({0, MOD - 1, 0, 0, 0, 0}); break;
        case 6: { vector<long long> a(10, 0); for (int i = 1; i < 10; ++i) a[i] = inv(i); print(a); break; }
        case 7: { vector<long long> a(12, 0); a[5] = 1; print(a); break; }
        case 8: { vector<long long> a(17); for (auto& x : a) x = rnd(0, MOD - 1); a[0] = 0; print(a); break; }
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n;
    long long lo = 0, hi = MOD - 1;
    if (mode == "max") {
        n = 500000;
        if (seed % 2 == 1) lo = MOD - 1;
    } else {
        n = (int)rnd(1, 12);
        int shape = (int)(seed % 3);
        if (shape == 0) hi = 3;
        if (shape == 2) lo = MOD - 3;
    }
    vector<long long> a(n);
    for (auto& x : a) x = rnd(lo, hi);
    a[0] = 0;
    print(a);
}
