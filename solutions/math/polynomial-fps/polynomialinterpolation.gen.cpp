// Test generator for Polynomial Interpolation (Library Checker polynomial_interpolation):
// N, then x_0..x_(N-1) (pairwise distinct) and y_0..y_(N-1); 1 <= N <= 131072, 0 <= x_i, y_i < MOD.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  by seed % 3: N <= 10 with points and values in [0, 20]; N <= 10 anywhere; N in 33..70
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 131072; by seed % 2: random distinct points; points 0..N-1
// Edge cases:
//   1. sample 1 (5 / 5 6 7 8 9 / 586 985 1534 2257 3178): the cubic 1 + 2x + 3x^2 + 4x^3, c_4 = 0
//   2. sample 2 (1 / 10^7 / 10^7): a constant
//   3. all y_i = 0: the zero polynomial (N zeros printed)
//   4. points 0 and MOD - 1
//   5. N = 2: a line
//   6. y_i = x_i^(N-1): only the top coefficient is 1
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

void print(const vector<long long>& x, const vector<long long>& y) {
    fputs((to_string(x.size()) + "\n" + line(x) + line(y)).c_str(), stdout);
}
long long pw(long long b, long long e) { long long r = 1; for (b %= MOD; e; e >>= 1, b = b * b % MOD) if (e & 1) r = r * b % MOD; return r; }

vector<long long> distinct_points(int n, long long hi) {
    vector<long long> x;
    while ((int)x.size() < n) {
        long long v = rnd(0, hi);
        bool dup = false;
        for (long long u : x) dup |= u == v;
        if (!dup) x.push_back(v);
    }
    return x;
}

bool edge(int k) {
    switch (k) {
        case 1: print({5, 6, 7, 8, 9}, {586, 985, 1534, 2257, 3178}); break;
        case 2: print({10000000}, {10000000}); break;
        case 3: print({1, 4, 9, 16}, {0, 0, 0, 0}); break;
        case 4: print({0, MOD - 1, 2}, {5, 6, 7}); break;
        case 5: print({3, 8}, {1, 11}); break;
        case 6: { vector<long long> x = {2, 3, 5, 7, 11, 13}, y; for (auto v : x) y.push_back(pw(v, 5)); print(x, y); break; }
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x, y;
    if (mode == "max") {
        int n = 131072;
        if (seed % 2 == 0) {
            for (int i = 0; i < n; ++i) x.push_back((long long)i * 7561 + rnd(0, 7560));   // one point per block: distinct, < MOD
            for (int i = 0; i < n; ++i) swap(x[i], x[rnd(0, i)]);
        } else {
            for (int i = 0; i < n; ++i) x.push_back(i);
        }
        for (int i = 0; i < n; ++i) y.push_back(rnd(0, MOD - 1));
    } else {
        int shape = (int)(seed % 3);
        int n = shape == 2 ? (int)rnd(33, 70) : (int)rnd(1, 10);
        long long hi = shape == 0 ? 20 : MOD - 1;
        x = distinct_points(n, hi);
        for (int i = 0; i < n; ++i) y.push_back(rnd(0, hi));
    }
    print(x, y);
}
