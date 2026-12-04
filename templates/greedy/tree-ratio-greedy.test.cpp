// Stress test: tree_ratio_order against every parent-first order (n <= 8; small weights with many zeros
// and ties, or weights up to 3e8 whose ratio products need 64 bits), checks that the returned order is parent-first and that its cost is the returned cost; then
// the page's worked example, the naive "best available vertex" counterexample, and a 2e5 chain with
// sums of 1e9 (cost near 1e18, 64-bit products in the ratio comparison).
#define main template_demo_main
#include "tree-ratio-greedy.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <numeric>
#include <random>

long long cost_of(const vector<int> &par, const vector<long long> &c, const vector<long long> &d,
                  const vector<int> &ord) {
    int n = par.size();
    vector<char> seen(n, 0);
    long long x = 0, sd = 0;
    for (int v : ord) {
        if (seen[v] || (par[v] >= 0 && !seen[par[v]])) return -1;  // not a parent-first permutation
        seen[v] = 1;
        x += c[v] * sd, sd += d[v];
    }
    return (int)ord.size() == n ? x : -1;
}

long long brute(const vector<int> &par, const vector<long long> &c, const vector<long long> &d) {
    vector<int> p(par.size());
    iota(p.begin(), p.end(), 0);
    long long best = LLONG_MAX;
    do {
        long long x = cost_of(par, c, d, p);
        if (x >= 0) best = min(best, x);
    } while (next_permutation(p.begin(), p.end()));
    return best;
}

int main() {
    {
        vector<int> par = {-1, 0, 0, 1};
        vector<long long> c = {0, 1, 2, 6}, d = {1, 4, 2, 1};
        TreeRatioResult r = tree_ratio_order(par, c, d, 0);
        assert(r.cost == 43 && (r.order == vector<int>{0, 1, 3, 2}));
        assert(cost_of(par, c, d, {0, 2, 1, 3}) == 47);  // best available vertex first
        assert(cost_of(par, c, d, {0, 1, 2, 3}) == 53);
        assert(brute(par, c, d) == 43);
    }
    mt19937_64 rng(2054);
    for (int it = 0; it < 4000; ++it) {
        int n = 1 + rng() % 8, root = rng() % n;
        vector<int> perm(n);  // a random tree on 0..n-1 with a random root
        iota(perm.begin(), perm.end(), 0);
        shuffle(perm.begin(), perm.end(), rng);
        swap(perm[0], perm[find(perm.begin(), perm.end(), root) - perm.begin()]);
        vector<int> par(n, -1);
        for (int i = 1; i < n; ++i) par[perm[i]] = perm[rng() % i];
        // small weights (zeros, ties) or large ones (ratio products beyond 32 bits; sums < 2.4e9, so the
        // cost stays below 5.8e18)
        long long hi = it % 3 == 0 ? 300000000 : it % 3 == 1 ? 3 : 6;
        vector<long long> c(n), d(n);
        for (int v = 0; v < n; ++v) c[v] = rng() % hi, d[v] = rng() % hi;
        TreeRatioResult r = tree_ratio_order(par, c, d, root);
        assert(cost_of(par, c, d, r.order) == r.cost);
        assert(r.cost == brute(par, c, d));
    }
    {
        int n = 200000;  // chain 0 - 1 - ... - n-1: the only order; sums of c and d are 1e9 each
        vector<int> par(n);
        vector<long long> c(n, 0), d(n, 0);
        par[0] = -1;
        for (int v = 1; v < n; ++v) par[v] = v - 1;
        d[0] = 1000000000, c[n - 1] = 1000000000;
        TreeRatioResult r = tree_ratio_order(par, c, d, 0);
        assert(r.cost == 1000000000000000000LL && (int)r.order.size() == n);
        for (int v = 0; v < n; ++v) assert(r.order[v] == v);
    }
    return 0;
}
