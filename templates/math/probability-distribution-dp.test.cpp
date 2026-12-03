// Stress test: the distribution DP (long double and Mint) vs exact integer counting on random step distributions.
#define main template_demo_main
#include "probability-distribution-dp.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>

// Exact counts: cnt[s] = sum over all step sequences with total s of the product of integer weights w[d].
// The probability of s is cnt[s] / W^steps with W = sum of w.
static vector<long long> exact_counts(int steps, const vector<long long>& w) {
    vector<long long> cnt(1, 1);
    for (int i = 0; i < steps; ++i) {
        vector<long long> nxt(cnt.size() + w.size() - 1, 0);
        for (size_t s = 0; s < cnt.size(); ++s)
            for (size_t d = 0; d < w.size(); ++d) nxt[s + d] += cnt[s] * w[d];
        cnt = nxt;
    }
    return cnt;
}

int main() {
    // The worked example of the topic page: a four-sided die thrown twice, P(5 <= sum <= 6) = 7/16, E = 5.
    {
        vector<long double> d4 = {0, 0.25L, 0.25L, 0.25L, 0.25L};
        auto dist = repeated_distribution(2, d4);
        assert(dist.size() == 9);
        assert(fabsl(probability_range(dist, 5, 6) - 7.0L / 16) < 1e-15L);
        assert(fabsl(expectation_value(dist) - 5.0L) < 1e-15L);
        assert(fabsl(probability_range(dist, -3, 100) - 1.0L) < 1e-15L);  // clamped range, mass 1
        assert(probability_range(dist, 9, 12) == 0.0L);                    // empty after clamping
    }
    // Zero steps: the distribution is the point mass at 0.
    {
        auto dist = repeated_distribution(0, vector<long double>{0, 0.5L, 0.5L});
        assert(dist.size() == 1 && dist[0] == 1.0L);
    }
    // Mint: 7/36 and E = 7 for two fair dice; 7/2 for one die.
    {
        vector<Mint> die(7);
        for (int f = 1; f <= 6; ++f) die[f] = Mint(1) / Mint(6);
        auto d2 = repeated_distribution(2, die);
        assert(probability_range(d2, 9, 10) * Mint(36) == Mint(7));
        assert(expectation_value(d2) == Mint(7));
        auto d1 = repeated_distribution(1, die);
        assert(expectation_value(d1).v == 499122180);  // 7 * 2^-1 mod 998244353
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int k = 1 + rng() % 5, steps = rng() % 7;
        vector<long long> w(k + 1);
        long long W = 0;
        for (auto& x : w) W += (x = rng() % 4);
        if (W == 0) w[k] = W = 1;
        vector<long long> cnt = exact_counts(steps, w);
        long double denom = powl((long double)W, steps);
        vector<long double> pd(k + 1);
        vector<Mint> pm(k + 1);
        for (int d = 0; d <= k; ++d) pd[d] = (long double)w[d] / W, pm[d] = Mint(w[d]) / Mint(W);
        auto dd = repeated_distribution(steps, pd);
        auto dm = repeated_distribution(steps, pm);
        assert(dd.size() == cnt.size() && dm.size() == cnt.size());
        Mint invPow = Mint(W).pow(steps).inv();
        long double total = 0, mean = 0;
        for (size_t s = 0; s < cnt.size(); ++s) {
            long double exact = cnt[s] / denom;
            assert(fabsl(dd[s] - exact) <= 1e-12L * (1 + exact));
            assert(dm[s] == Mint(cnt[s]) * invPow);
            total += exact, mean += s * exact;
        }
        int l = (int)(rng() % (cnt.size() + 2)) - 1, r = (int)(rng() % (cnt.size() + 2)) - 1;
        long double brute = 0;
        Mint bruteM(0);
        for (int s = max(l, 0); s <= min(r, (int)cnt.size() - 1); ++s) brute += cnt[s] / denom, bruteM += Mint(cnt[s]) * invPow;
        assert(fabsl(probability_range(dd, l, r) - brute) < 1e-12L);
        assert(probability_range(dm, l, r) == bruteM);
        assert(fabsl(total - 1) < 1e-12L);
        assert(fabsl(expectation_value(dd) - mean) < 1e-9L);
    }
    cout << "probability-distribution-dp: ok\n";
    return 0;
}
