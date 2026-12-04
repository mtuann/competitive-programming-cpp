// Test generator for Luogu P3765 总统选举: 1 <= n, m <= 5*10^5, sum of k <= 10^6, votes and s in 1..n,
// 1 <= l <= r <= n. Prints "n m", the votes, then m lines "l r s k v_1 .. v_k".
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 10, votes in 1..3, up to 8 rounds with k <= 3
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = m = 5*10^5, sum k = 10^6; shape by seed % 3: 0 votes uniform in 1..n (no majorities); 1 votes in
//          1..2 (a majority almost everywhere, ties at exactly half); 2 a planted majority that the switches
//          slowly build, queries over long ranges
// Edge cases:
//   1. the sample (5 4)
//   2. n = 1: every range has a winner
//   3. exactly half the votes (not a majority): s wins
//   4. a voter switches to the candidate he already votes for
//   5. the final overall winner exists
//   6. s outside the range, k = 0 everywhere
//   7. the final candidate holds exactly n/2 votes (not a majority): the last line is -1
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Round {
    int l, r, s;
    vector<int> v;
};

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003ULL + 91);
    vector<int> a;
    vector<Round> rs;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {1, 2, 3, 4, 5}; rs = {{1, 2, 1, {3}}, {5, 5, 1, {2, 4}}, {2, 4, 2, {}}, {3, 4, 2, {4}}}; break;
            case 2: a = {1}; rs = {{1, 1, 1, {1}}, {1, 1, 1, {}}}; break;
            case 3: a = {1, 2, 1, 2}; rs = {{1, 4, 3, {}}, {1, 2, 4, {}}, {2, 3, 4, {1}}}; break;
            case 4: a = {2, 2, 1}; rs = {{1, 3, 1, {1, 2}}, {1, 3, 3, {3}}}; break;
            case 5: a = {3, 3, 1, 2, 3}; rs = {{1, 5, 1, {4}}, {1, 2, 2, {}}}; break;
            case 6: a = {1, 2, 3, 4, 5, 6}; rs = {{1, 3, 6, {}}, {4, 6, 1, {}}, {2, 5, 4, {}}}; break;
            case 7: a = {1, 1, 2, 3}; rs = {{1, 4, 3, {}}}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int n = 500000, m = 500000, shape = seed % 3;
        a.resize(n);
        for (int& x : a) x = shape == 0 ? rnd(1, n) : shape == 1 ? rnd(1, 2) : rnd(1, n);
        for (int i = 0; i < m; ++i) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            if (shape == 2) l = rnd(1, 1000), r = rnd(n - 1000, n);
            Round R{l, r, (int)(shape == 2 ? 7 : rnd(1, n)), {}};
            for (int j = 0; j < 2; ++j) R.v.push_back(rnd(1, n));
            rs.push_back(R);
        }
    } else {
        int n = rnd(1, 10), q = rnd(1, 8);
        for (int i = 0; i < n; ++i) a.push_back(rnd(1, min(n, 3)));
        for (int i = 0; i < q; ++i) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            Round R{l, r, (int)rnd(1, n), {}};
            int k = rnd(0, 3);
            for (int j = 0; j < k; ++j) R.v.push_back(rnd(1, n));
            rs.push_back(R);
        }
    }
    printf("%d %d\n", (int)a.size(), (int)rs.size());
    for (size_t i = 0; i < a.size(); ++i) printf(i ? " %d" : "%d", a[i]);
    printf("\n");
    for (auto& R : rs) {
        printf("%d %d %d %d", R.l, R.r, R.s, (int)R.v.size());
        for (int v : R.v) printf(" %d", v);
        printf("\n");
    }
    return 0;
}
