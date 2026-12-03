// Stress test: partition_dp (divide and conquer per layer) vs the full O(groups * n^2) scan, on costs with the
// quadrangle inequality (pairs inside a group as in CF 321E, (group sum)^2, the NKLEAVES pile cost, length^2):
// same dp[groups][n] for every groups, the same leftmost opt[g][i], at most D * (m - 1) + m cost calls per layer
// (m states, D = ceil(log2(m + 1)) recursion depths). The page's counterexample (a negative entry) must FAIL.
#define main template_demo_main
#include "divide-and-conquer-dp.cpp"
#undef main

#include <cassert>
#include <functional>
#include <memory>
#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Full scan of every split: dp[g][i] and the leftmost best k.
template <class Cost>
long long full_scan(int n, int groups, const Cost &cost, vector<vector<int>> &opt) {
    vector<vector<long long>> dp(groups + 1, vector<long long>(n + 1, INF64));
    opt.assign(groups + 1, vector<int>(n + 1, 0));
    dp[0][0] = 0;
    for (int g = 1; g <= groups; ++g)
        for (int i = g; i <= n; ++i)
            for (int k = g - 1; k < i; ++k) {
                long long cand = dp[g - 1][k] + cost(k + 1, i);
                if (cand < dp[g][i]) dp[g][i] = cand, opt[g][i] = k;
            }
    return dp[groups][n];
}

// Pair cost of a symmetric matrix u[1..n][1..n] through a 2D prefix sum (the motivating problem).
function<long long(int, int)> pair_cost(const vector<vector<long long>> &u) {
    int n = (int)u.size() - 1;
    auto P = make_shared<vector<vector<long long>>>(n + 1, vector<long long>(n + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) (*P)[i][j] = u[i][j] + (*P)[i - 1][j] + (*P)[i][j - 1] - (*P)[i - 1][j - 1];
    return [P](int l, int r) {
        auto &p = *P;
        return (p[r][r] - p[l - 1][r] - p[r][l - 1] + p[l - 1][l - 1]) / 2;
    };
}

vector<vector<long long>> random_matrix(int n, long long lo, long long hi) {
    vector<vector<long long>> u(n + 1, vector<long long>(n + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = i + 1; j <= n; ++j) u[i][j] = u[j][i] = rnd(lo, hi);
    return u;
}

// Compares one cost for every groups = 1..n; returns false on the first difference.
bool agrees(int n, const function<long long(int, int)> &cost, bool check_work = true) {
    for (int groups = 1; groups <= n; ++groups) {
        long long calls = 0;
        auto counted = [&](int l, int r) {
            assert(1 <= l && l <= r && r <= n);
            ++calls;
            return cost(l, r);
        };
        vector<vector<int>> opt, want_opt;
        long long got = partition_dp(n, groups, counted, &opt);
        long long want = full_scan(n, groups, cost, want_opt);
        if (got != want) return false;
        for (int g = 2; g <= groups; ++g)
            for (int i = g; i <= n; ++i)
                if (opt[g][i] != want_opt[g][i]) return false;
        if (check_work) {
            long long bound = n;  // the g = 1 layer
            for (int g = 2; g <= groups; ++g) {
                long long m = n - g + 1, D = 0;
                while ((1LL << D) < m + 1) ++D;
                bound += D * (m - 1) + m;
            }
            assert(calls <= bound);
        }
    }
    return true;
}

int main() {
    // The demo and the page's worked example (7 people, 3 gondolas, answer 3).
    {
        vector<long long> S = {0, 2, 5, 6, 8, 10, 13};
        auto sq = [&](int l, int r) { return (S[r] - S[l - 1]) * (S[r] - S[l - 1]); };
        assert(partition_dp(6, 3, sq) == 59);
        vector<vector<long long>> u = {{0, 0, 0, 0, 0, 0, 0, 0},
                                       {0, 0, 0, 1, 2, 1, 1, 3},
                                       {0, 0, 0, 3, 1, 0, 0, 0},
                                       {0, 1, 3, 0, 3, 0, 2, 0},
                                       {0, 2, 1, 3, 0, 0, 1, 3},
                                       {0, 1, 0, 0, 0, 0, 3, 1},
                                       {0, 1, 0, 2, 1, 3, 0, 0},
                                       {0, 3, 0, 0, 3, 1, 0, 0}};
        vector<vector<int>> opt;
        assert(partition_dp(7, 3, pair_cost(u), &opt) == 3);
        assert((vector<int>(opt[2].begin() + 2, opt[2].end()) == vector<int>{1, 2, 2, 2, 3, 5}));
        assert((vector<int>(opt[3].begin() + 3, opt[3].end()) == vector<int>{2, 3, 3, 5, 5}));
        assert(agrees(7, pair_cost(u)));
    }
    // n = 1 and groups = n.
    assert(partition_dp(1, 1, [](int, int) { return 5LL; }) == 5);
    for (int round = 0; round < 3000; ++round) {
        int n = (int)rnd(1, round < 2000 ? 9 : 24);
        int kind = round % 4;
        if (kind == 0) {  // pairs inside a group, entries 0..hi
            assert(agrees(n, pair_cost(random_matrix(n, 0, rnd(1, 9)))));
        } else if (kind == 1) {  // (group sum)^2, positive numbers
            vector<long long> S(n + 1, 0);
            for (int i = 1; i <= n; ++i) S[i] = S[i - 1] + rnd(1, 20);
            assert(agrees(n, [S](int l, int r) { return (S[r] - S[l - 1]) * (S[r] - S[l - 1]); }));
        } else if (kind == 2) {  // NKLEAVES: pile l..r moved to l, sum w_i * (i - l)
            vector<long long> S1(n + 1, 0), S2(n + 1, 0);
            for (int i = 1; i <= n; ++i) {
                long long w = rnd(1, 1000);
                S1[i] = S1[i - 1] + w, S2[i] = S2[i - 1] + w * i;
            }
            assert(agrees(n, [S1, S2](int l, int r) { return (S2[r] - S2[l - 1]) - l * (S1[r] - S1[l - 1]); }));
        } else {  // (length)^2 plus a term of l only
            vector<long long> c(n + 2, 0);
            for (int i = 1; i <= n; ++i) c[i] = rnd(0, 30);
            assert(agrees(n, [c](int l, int r) { return (long long)(r - l + 1) * (r - l + 1) + c[l]; }));
        }
    }
    // The counterexample of the page: u(2,3) = 1, u(2,4) = -2 breaks the quadrangle inequality.
    {
        vector<vector<long long>> u(5, vector<long long>(5, 0));
        u[2][3] = u[3][2] = 1, u[2][4] = u[4][2] = -2;
        vector<vector<int>> o;
        assert(partition_dp(4, 2, pair_cost(u)) == 0);
        assert(full_scan(4, 2, pair_cost(u), o) == -1);
        // Random matrices with negative entries break it too.
        int broken = 0;
        for (int round = 0; round < 500; ++round) {
            int n = (int)rnd(4, 9);
            if (!agrees(n, pair_cost(random_matrix(n, -3, 3)), false)) ++broken;
        }
        assert(broken > 0);
    }
    cout << "divide-and-conquer-dp: all tests passed\n";
    return 0;
}
