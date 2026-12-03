// Test generator for Inv of Formal Power Series (Library Checker inv_of_formal_power_series):
// N, then a_0..a_(N-1); 1 <= N <= 500000, 0 <= a_i < 998244353, a_0 != 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 12; by seed % 3: values in [0, 3] (readable), anywhere in [0, MOD), or MOD - 1 - [0, 2]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000; by seed % 3: random; a_0 = MOD - 1 and the rest MOD - 1 (largest residues);
//          N = 2^18 + 1 (one above a power of two: the last doubling step is almost empty)
// Edge cases:
//   1. the sample (5 / 5 4 3 2 1)
//   2. N = 1 (the answer is 1 / a_0 only)
//   3. 1 - x - x^2 with N = 8: the Fibonacci numbers (the page's worked example)
//   4. a = 1 followed by zeros: the inverse is 1 followed by zeros
//   5. every a_i = MOD - 1: 1 / (-(1 + x + ...)) = -(1 - x)
//   6. N = 16 exactly a power of two, a_0 = 2 (a non-trivial inverse of a_0)
//   7. N = 17 one above a power of two
//   8. 1 - x: the inverse is all ones (the geometric series)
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
        case 1: print({5, 4, 3, 2, 1}); break;
        case 2: print({rnd(1, MOD - 1)}); break;
        case 3: print({1, MOD - 1, MOD - 1, 0, 0, 0, 0, 0}); break;
        case 4: print({1, 0, 0, 0, 0, 0}); break;
        case 5: print(vector<long long>(9, MOD - 1)); break;
        case 6: { vector<long long> a(16); for (auto& x : a) x = rnd(0, 9); a[0] = 2; print(a); break; }
        case 7: { vector<long long> a(17); for (auto& x : a) x = rnd(0, MOD - 1); a[0] = 3; print(a); break; }
        case 8: print({1, MOD - 1, 0, 0, 0, 0, 0}); break;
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
        int shape = (int)(seed % 3);
        n = shape == 2 ? (1 << 18) + 1 : 500000;
        if (shape == 1) lo = MOD - 1;
    } else {
        n = (int)rnd(1, 12);
        int shape = (int)(seed % 3);
        if (shape == 0) hi = 3;
        if (shape == 2) lo = MOD - 3;
    }
    vector<long long> a(n);
    for (auto& x : a) x = rnd(lo, hi);
    if (a[0] == 0) a[0] = 1;
    print(a);
}
