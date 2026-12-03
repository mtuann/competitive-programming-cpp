// Stress test: knuth_interval_dp vs the full O(n^3) scan, on costs that satisfy the conditions (sum, convex
// functions of the sum, convex functions of the length); the page's counterexamples must FAIL the window.
#define main template_demo_main
#include "knuth-optimization.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

// Plain interval DP: every split; opt = largest best k (the same tie rule).
template <class Cost>
KnuthDp full_scan(int n, const Cost &cost) {
    vector<vector<long long>> dp(n + 1, vector<long long>(n + 1, 0));
    vector<vector<int>> opt(n + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= n; ++i) opt[i][i] = i;
    for (int len = 2; len <= n; ++len)
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            dp[l][r] = LLONG_MAX;
            for (int k = l; k < r; ++k) {
                long long cand = dp[l][k] + dp[k + 1][r] + cost(l, r);
                if (cand <= dp[l][r]) dp[l][r] = cand, opt[l][r] = k;
            }
        }
    return {dp, opt};
}

// Number of split candidates the windows scan (recomputed from opt).
long long window_work(int n, const vector<vector<int>> &opt) {
    long long c = 0;
    for (int len = 2; len <= n; ++len)
        for (int l = 1; l + len - 1 <= n; ++l) {
            int r = l + len - 1;
            c += min(opt[l + 1][r], r - 1) - opt[l][r - 1] + 1;
        }
    return c;
}

int main() {
    // Worked example (CSES sample): 2 7 3 2 5 -> 43, 15 candidates instead of (5^3 - 5) / 6 = 20.
    {
        vector<long long> a = {0, 2, 7, 3, 2, 5};
        vector<long long> S(6, 0);
        for (int i = 1; i <= 5; ++i) S[i] = S[i - 1] + a[i];
        auto sum = [&](int l, int r) { return S[r] - S[l - 1]; };
        KnuthDp res = knuth_interval_dp(5, sum);
        assert(res.dp[1][5] == 43 && res.dp[1][4] == 28 && res.dp[2][5] == 32);
        assert(res.dp[1][3] == 21 && res.dp[2][4] == 17 && res.dp[3][5] == 15);
        assert(res.opt[1][5] == 2 && res.opt[1][4] == 2 && res.opt[2][5] == 2 && res.opt[3][5] == 4);
        assert(window_work(5, res.opt) == 15);
    }
    // n = 1: no split.
    {
        auto zero = [](int, int) { return 0LL; };
        assert(knuth_interval_dp(1, zero).dp[1][1] == 0);
    }
    // Large values: 3 x 1e9 -> 2e9 + 3e9 = 5e9.
    {
        auto big = [](int l, int r) { return 1000000000LL * (r - l + 1); };
        assert(knuth_interval_dp(3, big).dp[1][3] == 5000000000LL);
    }
    // Counterexample 1 (monotonicity broken, quadrangle inequality holds): cost = min(a[l..r]) on 1 3 4 2.
    {
        vector<long long> a = {0, 1, 3, 4, 2};
        auto mn = [&](int l, int r) { return *min_element(a.begin() + l, a.begin() + r + 1); };
        assert(full_scan(4, mn).dp[1][4] == 3 && full_scan(4, mn).opt[1][4] == 3);
        assert(knuth_interval_dp(4, mn).dp[1][4] == 4);
    }
    // Counterexample 2 (quadrangle inequality broken): cost = floor(sqrt(3 * sum)) on 4 1 1 1 1.
    {
        vector<long long> a = {0, 4, 1, 1, 1, 1}, S(6, 0);
        for (int i = 1; i <= 5; ++i) S[i] = S[i - 1] + a[i];
        auto sq = [&](int l, int r) { long long x = 3 * (S[r] - S[l - 1]), q = 0; while ((q + 1) * (q + 1) <= x) ++q; return q; };
        assert(full_scan(5, sq).dp[1][5] == 11 && knuth_interval_dp(5, sq).dp[1][5] == 12);
    }
    mt19937_64 rng(2088);
    for (int it = 0; it < 4000; ++it) {
        int n = 1 + static_cast<int>(rng() % 10);
        vector<long long> a(n + 1, 0), S(n + 1, 0);
        long long hi = it % 3 == 0 ? 3 : (it % 3 == 1 ? 1000 : 1000000000);
        for (int i = 1; i <= n; ++i) a[i] = 1 + static_cast<long long>(rng() % hi), S[i] = S[i - 1] + a[i];
        int kind = it % 3;
        function<long long(int, int)> cost;
        if (kind == 0 || hi == 1000000000) cost = [&](int l, int r) { return S[r] - S[l - 1]; };      // sum
        else if (kind == 1) cost = [&](int l, int r) { long long s = S[r] - S[l - 1]; return s * s; };  // convex in the sum
        else cost = [&](int l, int r) { long long len = r - l + 1; return len * len + S[r] - S[l - 1]; };  // + convex in the length
        KnuthDp got = knuth_interval_dp(n, cost), want = full_scan(n, cost);
        for (int l = 1; l <= n; ++l)
            for (int r = l; r <= n; ++r) {
                assert(got.dp[l][r] == want.dp[l][r]);
                assert(got.opt[l][r] == want.opt[l][r]);
                if (r - l >= 2) assert(want.opt[l][r - 1] <= want.opt[l][r] && want.opt[l][r] <= want.opt[l + 1][r]);
            }
        assert(window_work(n, got.opt) <= 2LL * n * n);
    }
    cout << "knuth-optimization: all tests passed\n";
    return 0;
}
