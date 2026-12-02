// Stress test: knapsack_table / reconstruct / knapsack_01 / knapsack_unbounded vs exhaustive search.
#define main template_demo_main
#include "knapsack-01.cpp"
#undef main

#include <cassert>
#include <random>

// 0/1: try every subset.
ll brute01(const vector<int> &w, const vector<ll> &v, int W) {
    int n = (int)w.size();
    ll best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        ll sw = 0, sv = 0;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) sw += w[i], sv += v[i];
        if (sw <= W) best = max(best, sv);
    }
    return best;
}

// Unbounded: try every count of every item.
ll bruteUnb(const vector<int> &w, const vector<ll> &v, int k, int W) {
    if (k == (int)w.size()) return 0;
    ll best = 0;
    for (int c = 0; c * w[k] <= W; ++c) best = max(best, c * v[k] + bruteUnb(w, v, k + 1, W - c * w[k]));
    return best;
}

int main() {
    // The worked example: 0/1 -> 8 (items 2 and 3), unbounded -> 9 (three copies of item 3).
    {
        vector<int> w = {3, 4, 2};
        vector<ll> v = {4, 5, 3};
        auto t = knapsack_table(w, v, 6);
        assert((t[3] == vector<ll>{0, 0, 3, 4, 5, 7, 8}));
        assert((knapsack_01(w, v, 6) == t[3]));
        assert((knapsack_unbounded(w, v, 6) == vector<ll>{0, 0, 3, 4, 6, 7, 9}));
        assert((reconstruct(t, w, 6) == vector<int>{1, 2}));
    }
    // The counterexample: one item (3, 5), W = 6: 0/1 -> 5, unbounded -> 10.
    assert(knapsack_01({3}, {5}, 6)[6] == 5 && knapsack_unbounded({3}, {5}, 6)[6] == 10);
    // Nothing fits; W = 0; values that need long long.
    assert(knapsack_01({7}, {9}, 6)[6] == 0 && knapsack_unbounded({7}, {9}, 6)[6] == 0);
    assert(knapsack_01({1}, {9}, 0)[0] == 0);
    assert(knapsack_01(vector<int>(100, 1), vector<ll>(100, 1000000000), 100)[100] == 100000000000LL);

    mt19937_64 rng(12345);
    for (int it = 0; it < 3000; ++it) {
        int n = 1 + rng() % 8, W = rng() % 26;
        vector<int> w(n);
        vector<ll> v(n);
        for (int i = 0; i < n; ++i) w[i] = 1 + rng() % 10, v[i] = rng() % 20;
        auto t = knapsack_table(w, v, W);
        auto d1 = knapsack_01(w, v, W);
        ll b = brute01(w, v, W);
        assert(t[n][W] == b && d1[W] == b && d1 == t[n]);
        // The reconstructed set fits and reaches the optimum.
        ll sw = 0, sv = 0;
        for (int i : reconstruct(t, w, W)) sw += w[i], sv += v[i];
        assert(sw <= W && sv == b);
        assert(knapsack_unbounded(w, v, W)[W] == bruteUnb(w, v, 0, W));
    }
    cout << "knapsack-01: all tests passed\n";
    return 0;
}
