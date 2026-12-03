// Test generator for Multipoint Evaluation (Library Checker multipoint_evaluation):
// N M, then c_0..c_(N-1) and p_0..p_(M-1); 1 <= N, M <= 131072, 0 <= c_i, p_i < MOD, c_(N-1) != 0.
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  by seed % 3: N, M <= 10 readable; N <= 10 and M in 33..80 (passes the 32-point Horner cutoff);
//          N in 40..120 above M (the root remainder matters); points may repeat
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = M = 131072; by seed % 3: random; all points equal; points 0..M-1 (consecutive)
// Edge cases:
//   1. sample 1 (4 5 / 1 2 3 4 / 5 6 7 8 9)
//   2. sample 2 (1 1 / 10^7 / 10^7): a constant polynomial
//   3. point 0 and point MOD - 1 (= -1): f(0) = c_0 and the alternating sum
//   4. repeated points
//   5. N = 1, M = 40 points: a constant at many points (recursion with a constant)
//   6. N = 70 coefficients, M = 3 points (deg f far above the number of points)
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

void print(const vector<long long>& c, const vector<long long>& p) {
    fputs((to_string(c.size()) + " " + to_string(p.size()) + "\n" + line(c) + line(p)).c_str(), stdout);
}

bool edge(int k) {
    switch (k) {
        case 1: print({1, 2, 3, 4}, {5, 6, 7, 8, 9}); break;
        case 2: print({10000000}, {10000000}); break;
        case 3: print({3, 1, 4, 1, 5}, {0, MOD - 1}); break;
        case 4: print({2, 7, 1, 8}, {5, 5, 5, 3, 3}); break;
        case 5: { vector<long long> p(40); for (auto& x : p) x = rnd(0, MOD - 1); print({9}, p); break; }
        case 6: { vector<long long> c(70); for (auto& x : c) x = rnd(1, MOD - 1); print(c, {1, 2, MOD - 2}); break; }
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    int n, m, shape = (int)(seed % 3);
    long long hi = MOD - 1;
    if (mode == "max") {
        n = m = 131072;
    } else {
        n = shape == 2 ? (int)rnd(40, 120) : (int)rnd(1, 10);
        m = shape == 1 ? (int)rnd(33, 80) : (int)rnd(1, 10);
        if (shape == 0) hi = 9;
    }
    vector<long long> c(n), p(m);
    for (auto& x : c) x = rnd(0, hi);
    if (c.back() == 0) c.back() = 1;
    for (int i = 0; i < m; ++i) {
        if (mode == "max") p[i] = shape == 0 ? rnd(0, MOD - 1) : shape == 1 ? 123456789 : i;
        else p[i] = rnd(0, seed % 2 ? 6 : hi);
    }
    print(c, p);
}
