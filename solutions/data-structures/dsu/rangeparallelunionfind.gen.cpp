// Test generator for Library Checker Range Parallel Unionfind (1 <= N, Q <= 5e5, 0 <= x_i < 998244353,
// 0 <= k <= N, 0 <= a, b <= N - k). Usage: ./gen <seed> [small|edge|max]   (default small).
// Prints "N Q", the line x_0 .. x_{N-1}, then Q lines "k a b".
//   small  N <= 12, Q <= 10, random k (often 0 or N) and starts; x small or near the modulus
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = Q = 5e5; shape by seed % 4: 0 random k, a, b; 1 large k (k > N / 2); 2 periodic: b = a + p for a
//          small period p, so a few queries join everything (deep recursion into every level); 3 small k (k <= 4)
// Edge cases:
//   1. N = 1: k = 0 and k = 1 with a = b = 0 (a vertex with itself)
//   2. the first official sample (all x = 1: X counts the pairs in one component)
//   3. k = N, a = b = 0: every edge is a loop, X stays 0
//   4. overlapping ranges a = 0, b = 1, k = N - 1: one query joins all N vertices (period 1)
//   5. period 2 with N odd: a = 0, b = 2, k = N - 2 leaves two classes (even and odd positions)
//   6. k a power of two and k = 2^j + 1 (the two covering blocks coincide / barely overlap)
//   7. every x = 998244352: products overflow 32 bits, X must be reduced modulo 998244353
//   8. the same query repeated: the second one changes nothing (stops at the top level)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <tuple>
#include <vector>
using namespace std;

const long long MOD = 998244353;
mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x, const vector<tuple<int, int, int>> &qs) {
    cout << x.size() << ' ' << qs.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 == x.size() ? '\n' : ' ');
    for (auto [k, a, b] : qs) cout << k << ' ' << a << ' ' << b << '\n';
}

tuple<int, int, int> random_query(int n, int k) {
    return {k, (int)rnd(0, n - k), (int)rnd(0, n - k)};
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "small") {
        int n = (int)rnd(1, 12), q = (int)rnd(1, 10);
        bool big = rnd(0, 1);
        vector<long long> x(n);
        for (auto &v : x) v = big ? rnd(MOD - 100, MOD - 1) : rnd(0, 5);
        vector<tuple<int, int, int>> qs;
        for (int i = 0; i < q; ++i) {
            int r = (int)rnd(0, 5);
            int k = r == 0 ? 0 : r == 1 ? n : (int)rnd(0, n);
            qs.push_back(random_query(n, k));
        }
        print(x, qs);
    } else if (mode == "edge") {
        if (seed == 1) {
            print({7}, {{0, 0, 0}, {1, 0, 0}});
        } else if (seed == 2) {
            print({1, 1, 1, 1, 1}, {{0, 0, 0}, {1, 0, 0}, {1, 0, 2}, {2, 2, 1}, {2, 0, 1}, {4, 0, 0}, {3, 2, 1}});
        } else if (seed == 3) {
            print({1, 2, 3, 4, 5, 6}, {{6, 0, 0}, {3, 1, 1}});
        } else if (seed == 4) {
            print({1, 2, 3, 4, 5, 6, 7, 8, 9}, {{8, 0, 1}, {1, 0, 8}});
        } else if (seed == 5) {
            print({1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11}, {{9, 0, 2}, {1, 0, 1}});
        } else if (seed == 6) {
            print({3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2},
                  {{8, 0, 8}, {5, 1, 12}, {4, 9, 0}, {9, 4, 8}});
        } else if (seed == 7) {
            print(vector<long long>(10, MOD - 1), {{3, 0, 7}, {5, 2, 5}, {10, 0, 0}, {9, 0, 1}});
        } else if (seed == 8) {
            print({5, 6, 7, 8, 9, 10}, {{3, 0, 3}, {3, 0, 3}, {3, 3, 0}, {2, 1, 4}});
        } else {
            return 3;
        }
    } else {  // max
        int n = 500000, q = 500000;
        vector<long long> x(n);
        for (auto &v : x) v = rnd(0, MOD - 1);
        vector<tuple<int, int, int>> qs;
        int shape = (int)(seed % 4);
        for (int i = 0; i < q; ++i) {
            if (shape == 0) {
                qs.push_back(random_query(n, (int)rnd(0, n)));
            } else if (shape == 1) {
                qs.push_back(random_query(n, (int)rnd(n / 2, n)));
            } else if (shape == 2) {
                int p = (int)rnd(1, 64);
                int k = (int)rnd(n / 2, n - p);
                int a = (int)rnd(0, n - k - p);
                qs.push_back({k, a, a + p});
            } else {
                qs.push_back(random_query(n, (int)rnd(0, 4)));
            }
        }
        print(x, qs);
    }
    return 0;
}
