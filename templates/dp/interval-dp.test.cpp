// Stress test: merge_cost vs trying every order of adjacent merges, on every interval of small arrays.
#define main template_demo_main
#include "interval-dp.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

// Minimum cost to merge the piles p into one by trying every adjacent pair at every step (exponential).
long long brute(vector<long long> p) {
    if (p.size() <= 1) return 0;
    long long best = LLONG_MAX;
    for (size_t i = 0; i + 1 < p.size(); ++i) {
        vector<long long> q(p.begin(), p.begin() + i);
        q.push_back(p[i] + p[i + 1]);
        q.insert(q.end(), p.begin() + i + 2, p.end());
        best = min(best, p[i] + p[i + 1] + brute(q));
    }
    return best;
}

// Cost of the merge order given by opt (re-evaluated from the tree, not from dp).
long long tree_cost(const vector<long long> &a, const vector<vector<int>> &opt, int l, int r, long long &sum) {
    if (l == r) { sum = a[l]; return 0; }
    int k = opt[l][r];
    assert(l <= k && k < r);
    long long sl, sr;
    long long c = tree_cost(a, opt, l, k, sl) + tree_cost(a, opt, k + 1, r, sr);
    sum = sl + sr;
    return c + sum;
}

int main() {
    // Worked example of the page.
    {
        vector<long long> a = {0, 3, 3, 2, 4};
        IntervalDp res = merge_cost(a);
        assert(res.dp[1][4] == 24 && res.dp[1][3] == 13 && res.dp[2][4] == 14 && res.dp[1][2] == 6);
        assert(parenthesize(a, res.opt, 1, 4) == "((3 3) (2 4))");
    }
    // n = 1: nothing to merge.
    {
        vector<long long> a = {0, 7};
        assert(merge_cost(a).dp[1][1] == 0);
    }
    // Large values: 3 piles of 1e9 cost 2e9 + 3e9 = 5e9 (needs long long).
    {
        vector<long long> a = {0, 1000000000, 1000000000, 1000000000};
        assert(merge_cost(a).dp[1][3] == 5000000000LL);
    }
    mt19937_64 rng(12345);
    for (int it = 0; it < 3000; ++it) {
        int n = 1 + static_cast<int>(rng() % 7);
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = 1 + static_cast<long long>(rng() % (it % 2 ? 9 : 1000000000));
        IntervalDp res = merge_cost(a);
        for (int l = 1; l <= n; ++l)
            for (int r = l; r <= n; ++r) {
                vector<long long> p(a.begin() + l, a.begin() + r + 1);
                assert(res.dp[l][r] == brute(p));
                long long s;
                assert(tree_cost(a, res.opt, l, r, s) == res.dp[l][r]);
            }
    }
    cout << "interval-dp: all tests passed\n";
    return 0;
}
