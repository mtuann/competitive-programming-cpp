// Test generator for Division of Polynomials (Library Checker division_of_polynomials):
// N M, then f_0..f_(N-1) and g_0..g_(M-1); 1 <= N, M <= 500000, 0 <= f_i, g_i < MOD, f_(N-1) != 0, g_(M-1) != 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N, M <= 10 (either may be larger); by seed % 3: values in [0, 3], anywhere, or MOD - 1 - [0, 2]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    by seed % 3: N = 500000, M = 250000; N = 500000, M = 1 (division by a constant);
//          N = M = 500000 (a constant quotient)
// Edge cases:
//   1-4. the four samples (x^6 by x^2 - x - 1; N < M; 1 / 1; 4 by 3 coefficients)
//   5. N = M: the quotient is one constant
//   6. M = 1: division by a constant, empty remainder
//   7. f = g (x + 1): remainder 0 (empty third line)
//   8. N < M: q = 0 (empty second line), r = f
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

void print(const vector<long long>& f, const vector<long long>& g) {
    fputs((to_string(f.size()) + " " + to_string(g.size()) + "\n" + line(f) + line(g)).c_str(), stdout);
}

bool edge(int c) {
    switch (c) {
        case 1: print({0, 0, 0, 0, 0, 0, 1}, {MOD - 1, MOD - 1, 1}); break;
        case 2: print({1, 2, 3, 4}, {5, 6, 7, 8, 9}); break;
        case 3: print({1}, {1}); break;
        case 4: print({1, 2, 3, 4}, {5, 6, 7}); break;
        case 5: print({3, 1, 4, 1, 5}, {9, 2, 6, 5, 3}); break;
        case 6: print({3, 1, 4, 1, 5}, {7}); break;
        case 7: print({2, 5, 4, 1}, {2, 3, 1}); break;               // (x^2 + 3x + 2)(x + 1) = x^3 + 4x^2 + 5x + 2
        case 8: print({7, 7}, {1, 2, 3}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, m;
    long long lo = 0, hi = MOD - 1;
    if (mode == "max") {
        int shape = (int)(seed % 3);
        n = 500000, m = shape == 0 ? 250000 : shape == 1 ? 1 : 500000;
    } else {
        n = (int)rnd(1, 10), m = (int)rnd(1, 10);
        int shape = (int)(seed % 3);
        if (shape == 0) hi = 3;
        if (shape == 2) lo = MOD - 3;
    }
    vector<long long> f(n), g(m);
    for (auto& x : f) x = rnd(lo, hi);
    for (auto& x : g) x = rnd(lo, hi);
    if (f.back() == 0) f.back() = 1;
    if (g.back() == 0) g.back() = 1;
    print(f, g);
}
