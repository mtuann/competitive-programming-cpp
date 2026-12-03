// Test generator for Log of Formal Power Series (Library Checker log_of_formal_power_series):
// N, then a_0..a_(N-1); 1 <= N <= 500000, 0 <= a_i < 998244353, a_0 = 1.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 12, a_0 = 1; by seed % 3: values in [0, 3], anywhere in [0, MOD), or MOD - 1 - [0, 2]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 500000, a_0 = 1; by seed % 2: random; every other a_i = MOD - 1
// Edge cases:
//   1. the sample (5 / 1 1 499122179 166374064 291154613): the log is 0 1 2 3 4
//   2. N = 1 (the answer is 0)
//   3. a = 1 followed by zeros: the log is all zeros
//   4. 1 + x: log(1 + x) = x - x^2/2 + x^3/3 - ...
//   5. 1 - x: log(1 / (1 - x)) with a minus sign, -(x + x^2/2 + ...)
//   6. every a_i = 1 (1 / (1 - x)): log is x + x^2/2 + x^3/3 + ...
//   7. N = 2: only a_1 matters
//   8. N = 33 random (one above a power of two)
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
        case 1: print({1, 1, 499122179, 166374064, 291154613}); break;
        case 2: print({1}); break;
        case 3: print({1, 0, 0, 0, 0, 0, 0}); break;
        case 4: print({1, 1, 0, 0, 0, 0, 0, 0}); break;
        case 5: print({1, MOD - 1, 0, 0, 0, 0}); break;
        case 6: print(vector<long long>(9, 1)); break;
        case 7: print({1, rnd(0, MOD - 1)}); break;
        case 8: { vector<long long> a(33); for (auto& x : a) x = rnd(0, MOD - 1); a[0] = 1; print(a); break; }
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
    a[0] = 1;
    print(a);
}
