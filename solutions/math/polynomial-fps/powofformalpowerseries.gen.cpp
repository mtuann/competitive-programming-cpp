// Test generator for Pow of Formal Power Series (Library Checker pow_of_formal_power_series):
// N M, then a_0..a_(N-1); 1 <= N <= 500000, 0 <= M <= 10^18, 0 <= a_i < 998244353.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 10, 0..3 leading zeros; by seed % 4: M <= 6, M up to 10^18, M = MOD + [-1, 1], M = MOD - 1;
//          values in [0, 3] or anywhere
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000; by seed % 3: a_0 != 0 and M = 10^18; a_0 = a_1 = 0 and M = 99999 (t M just below N);
//          one leading zero and M = 499999 (t M = N - 1: only the last coefficient survives)
// Edge cases:
//   1. sample 1 (4 3 / 0 0 9 12): (9x^2 + 12x^3)^3 = 0 mod x^4
//   2. sample 2 (2 2 / 1 1)
//   3. sample 3 (2 0 / 0 0): 0^0 = 1
//   4. M = 0 with a_0 != 0: the answer is 1, 0, 0, ...
//   5. t M overflows 64 bits: a_1 != 0 only, M = 10^18 (all zeros, not a wrap-around)
//   6. M = MOD: B^MOD and c^MOD differ from B^0 and c^0 (k mod MOD = 0 but k mod (MOD - 1) = 1)
//   7. M = MOD - 1: c^M = 1 but the log factor is -1
//   8. t M = N - 1 exactly: one surviving coefficient c^M
//   9. A = 0, M = 5: all zeros
//  10. N = 1, M = 10^18 with a_0 = 2
//  11. ten leading zeros and M = 10^18: t M = 10^19 overflows a signed 64-bit product (must give all zeros)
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

void print(long long m, const vector<long long>& a) { fputs((to_string(a.size()) + " " + to_string(m) + "\n" + line(a)).c_str(), stdout); }

bool edge(int c) {
    switch (c) {
        case 1: print(3, {0, 0, 9, 12}); break;
        case 2: print(2, {1, 1}); break;
        case 3: print(0, {0, 0}); break;
        case 4: print(0, {5, 1, 2, 3}); break;
        case 5: print(1000000000000000000LL, {0, 7, 1, 1, 1}); break;
        case 6: print(MOD, {3, 1, 4, 1, 5, 9}); break;
        case 7: print(MOD - 1, {3, 1, 4, 1, 5, 9}); break;
        case 8: print(3, {0, 0, 2, 5, 0, 0, 0}); break;
        case 9: print(5, {0, 0, 0, 0}); break;
        case 10: print(1000000000000000000LL, {2}); break;
        case 11: print(1000000000000000000LL, {0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 1}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, zeros;
    long long m, hi = MOD - 1;
    if (mode == "max") {
        n = 500000;
        int shape = (int)(seed % 3);
        zeros = shape == 0 ? 0 : shape == 1 ? 2 : 1;
        m = shape == 0 ? 1000000000000000000LL : shape == 1 ? 99999 : 499999;
    } else {
        n = (int)rnd(1, 10);
        zeros = (int)rnd(0, 3);
        int shape = (int)(seed % 4);
        m = shape == 0 ? rnd(0, 6) : shape == 1 ? rnd(0, 1000000000000000000LL) : shape == 2 ? MOD + rnd(-1, 1) : MOD - 1;
        if (seed % 3 == 0) hi = 3;
    }
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) a[i] = i < zeros ? 0 : rnd(i == zeros ? 1 : 0, hi);
    print(m, a);
}
