// Test generator for Library Checker "Rooted Tree Topological Order with Minimum Inversions"
// (1 <= N <= 2e5, 0 <= p_i < i, c_i, d_i >= 0, sum c <= 1e9, sum d <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints N, the parents p_1..p_{N-1}, then c, then d.
//   small  N <= 8, c and d in [0, 4] or [0, 2] (many zeros and ties), random parents
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 2e5; shape by seed % 5: 0 random parents, 1 a path, 2 a star, 3 two long paths under the root,
//          4 a caterpillar; c and d random with sums near 1e9 (seeds 5..9: 0/1 values as in AGC023 F)
// Edge cases:
//   1. N = 1 (X = 0, the permutation "0")
//   2. sample 1 of the judge (N = 10)
//   3. sample 2 of the judge (N = 5, values 1e8)
//   4. the page's worked example: the best available vertex first is wrong (43, not 47)
//   5. a path: only one order is valid
//   6. a star: the children sorted by c / d, a plain Smith's rule
//   7. all weights zero (X = 0, any parent-first order)
//   8. d = 0 with c > 0 (infinite ratio) and c = 0 with d > 0 (ratio 0) mixed with c = d = 0
//   9. a heavy child below a light parent: the child must be pulled up with its parent
//  10. overflow: X = 1e9 * 1e9 = 1e18 (an int would overflow)
//  11. equal ratios everywhere (ties)
#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<int> &par, const vector<long long> &c, const vector<long long> &d) {
    int n = c.size();
    cout << n << '\n';
    for (int i = 1; i < n; ++i) cout << par[i] << (i + 1 == n ? "" : " ");
    cout << '\n';
    for (int i = 0; i < n; ++i) cout << c[i] << (i + 1 == n ? '\n' : ' ');
    for (int i = 0; i < n; ++i) cout << d[i] << (i + 1 == n ? '\n' : ' ');
}

bool edge(int k) {
    switch (k) {
        case 1: print({-1}, {5}, {7}); return true;
        case 2:
            print({-1, 0, 0, 0, 1, 2, 2, 4, 7, 8}, {41, 10, 46, 7, 30, 4, 30, 12, 48, 32},
                  {47, 38, 25, 31, 37, 48, 16, 17, 34, 13});
            return true;
        case 3: print({-1, 0, 0, 1, 2}, {1, 100000000, 1, 1, 100000000}, {1, 1, 100000000, 100000000, 1}); return true;
        case 4: print({-1, 0, 0, 1}, {0, 1, 2, 6}, {1, 4, 2, 1}); return true;
        case 5: print({-1, 0, 1, 2, 3}, {3, 1, 4, 1, 5}, {9, 2, 6, 5, 3}); return true;
        case 6: print({-1, 0, 0, 0, 0, 0}, {0, 1, 3, 2, 5, 4}, {0, 2, 1, 5, 3, 4}); return true;
        case 7: print({-1, 0, 1, 0, 2, 3}, {0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0}); return true;
        case 8: print({-1, 0, 0, 1, 2, 2, 0}, {1, 3, 0, 2, 0, 4, 0}, {1, 0, 5, 0, 0, 0, 2}); return true;
        case 9: print({-1, 0, 0, 1, 1, 2}, {0, 0, 1, 9, 8, 1}, {0, 9, 1, 1, 1, 1}); return true;
        case 10: print({-1, 0}, {0, 1000000000}, {1000000000, 0}); return true;
        case 11: print({-1, 0, 0, 1, 1, 2, 3}, {1, 2, 3, 2, 1, 3, 2}, {1, 2, 3, 2, 1, 3, 2}); return true;
    }
    return false;
}

// n values >= 0 with sum <= total
vector<long long> weights(int n, long long total, bool bits) {
    vector<long long> w(n);
    for (auto &x : w) x = bits ? (long long)(rng() % 2) : rnd(0, total / n);
    return w;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    if (mode == "max") {
        int n = 200000;
        vector<int> par(n, -1);
        for (int i = 1; i < n; ++i) {
            switch (seed % 5) {
                case 0: par[i] = rnd(0, i - 1); break;
                case 1: par[i] = i - 1; break;
                case 2: par[i] = 0; break;
                case 3: par[i] = i <= 2 ? 0 : i - 2; break;
                default: par[i] = i % 2 ? (i == 1 ? 0 : i - 2) : i - 1;  // spine of odd vertices, a leaf on each
            }
        }
        bool bits = seed % 10 >= 5;
        print(par, weights(n, 1000000000, bits), weights(n, 1000000000, bits));
        return 0;
    }
    int n = rnd(1, 8);
    vector<int> par(n, -1);
    for (int i = 1; i < n; ++i) par[i] = rnd(0, i - 1);
    long long hi = seed % 2 ? 4 : 2;
    vector<long long> c(n), d(n);
    for (int i = 0; i < n; ++i) c[i] = rnd(0, hi), d[i] = rnd(0, hi);
    print(par, c, d);
    return 0;
}
