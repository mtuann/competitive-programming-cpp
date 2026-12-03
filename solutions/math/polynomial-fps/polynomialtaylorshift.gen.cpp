// Test generator for Polynomial Taylor Shift (Library Checker polynomial_taylor_shift):
// N c, then a_0..a_(N-1); 1 <= N <= 524288, 0 <= c, a_i < MOD.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 12; by seed % 3: values and c in [0, 5]; anywhere; c = MOD - 1 (a shift by -1)
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 524288; by seed % 2: random c; c = MOD - 1
// Edge cases:
//   1. sample 1 (5 3 / 1 2 3 4 5)
//   2. sample 2 (2 10000000 / 10000000 10000000)
//   3. c = 0: the polynomial is unchanged
//   4. N = 1: a constant does not move
//   5. f = x^5, c = 1: the binomial row 1 5 10 10 5 1
//   6. c = MOD - 1: f(x - 1)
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

void print(long long c, const vector<long long>& a) { fputs((to_string(a.size()) + " " + to_string(c) + "\n" + line(a)).c_str(), stdout); }

bool edge(int k) {
    switch (k) {
        case 1: print(3, {1, 2, 3, 4, 5}); break;
        case 2: print(10000000, {10000000, 10000000}); break;
        case 3: print(0, {3, 1, 4, 1, 5, 9}); break;
        case 4: print(rnd(0, MOD - 1), {42}); break;
        case 5: print(1, {0, 0, 0, 0, 0, 1}); break;
        case 6: print(MOD - 1, {1, 1, 1, 1, 1}); break;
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
    long long c, hi = MOD - 1;
    if (mode == "max") {
        n = 524288;
        c = seed % 2 ? MOD - 1 : rnd(0, MOD - 1);
    } else {
        n = (int)rnd(1, 12);
        int shape = (int)(seed % 3);
        if (shape == 0) hi = 5;
        c = shape == 2 ? MOD - 1 : rnd(0, hi);
    }
    vector<long long> a(n);
    for (auto& x : a) x = rnd(0, hi);
    print(c, a);
}
