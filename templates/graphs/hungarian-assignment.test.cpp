// Stress test: the Hungarian algorithm vs a brute force, rows 1..n, columns 1..m, n <= m.
// Claims checked: (1) the cost equals the bitmask-DP minimum; (2) assignment() is injective and its cells sum to the
// cost; (3) the potentials are feasible (u[i] + v[j] <= a[i][j] everywhere), tight on the chosen cells, zero on free
// columns, and sum u + sum v equals the cost (the duality certificate); (4) the page's example (CSES sample) gives 33;
// (5) rectangular, negative, equal and huge (1e9) costs; (6) n = m = 500 runs fast;
// (7) solve() again on the same object, with the same and with new costs.
#define main template_demo_main
#include "hungarian-assignment.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static mt19937_64 rng(2129);
static long long rnd(long long lo, long long hi) { return lo + static_cast<long long>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static long long brute(int n, int m, const vector<vector<long long>> &a) {
    const long long INF = numeric_limits<long long>::max() / 4;
    vector<long long> dp(1 << m, INF);  // rows 1..i placed, mask = used columns
    dp[0] = 0;
    for (int i = 1; i <= n; ++i) {
        vector<long long> nd(1 << m, INF);
        for (int mask = 0; mask < (1 << m); ++mask) {
            if (dp[mask] >= INF) continue;
            for (int j = 1; j <= m; ++j)
                if (!(mask >> (j - 1) & 1)) nd[mask | 1 << (j - 1)] = min(nd[mask | 1 << (j - 1)], dp[mask] + a[i][j]);
        }
        dp = nd;
    }
    return *min_element(dp.begin(), dp.end());
}

static long long check(int n, int m, const vector<vector<long long>> &a, bool with_brute) {
    Hungarian h(n, m);
    h.a = a;
    long long cost = h.solve();
    vector<int> ans = h.assignment();
    vector<char> col(m + 1, 0);
    long long sum = 0, dual = 0;
    for (int i = 1; i <= n; ++i) {
        assert(1 <= ans[i] && ans[i] <= m && !col[ans[i]]);
        col[ans[i]] = 1;
        sum += a[i][ans[i]];
        assert(h.u[i] + h.v[ans[i]] == a[i][ans[i]]);
        dual += h.u[i];
    }
    for (int j = 1; j <= m; ++j) {
        dual += h.v[j];
        if (!col[j]) assert(h.v[j] == 0);
    }
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) assert(h.u[i] + h.v[j] <= a[i][j]);
    assert(sum == cost && dual == cost);
    if (with_brute) assert(cost == brute(n, m, a));
    return cost;
}

static vector<vector<long long>> rand_matrix(int n, int m, long long lo, long long hi) {
    vector<vector<long long>> a(n + 1, vector<long long>(m + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) a[i][j] = rnd(lo, hi);
    return a;
}

int main() {
    {  // the page's example = the CSES sample
        vector<vector<long long>> a = {{0, 0, 0, 0, 0}, {0, 17, 8, 16, 9}, {0, 7, 15, 12, 19}, {0, 6, 9, 10, 11}, {0, 14, 7, 13, 10}};
        assert(check(4, 4, a, true) == 33);
    }
    for (int it = 0; it < 4000; ++it) {
        int m = static_cast<int>(rnd(1, 8)), n = static_cast<int>(rnd(1, m));
        long long hi = it % 4 == 0 ? 3 : it % 4 == 1 ? 20 : 1000000000;
        long long lo = it % 3 == 0 ? -hi : 0;
        check(n, m, rand_matrix(n, m, lo, hi), true);
    }
    for (int it = 0; it < 500; ++it) {
        int m = static_cast<int>(rnd(1, 6)), n = static_cast<int>(rnd(1, m));
        Hungarian h(n, m);
        for (int round = 0; round < 3; ++round) {
            h.a = rand_matrix(n, m, -20, 20);
            long long expected = brute(n, m, h.a);
            assert(h.solve() == expected);
            assert(h.solve() == expected);
        }
    }
    {
        int n = 500;
        auto a = rand_matrix(n, n, 1, 1000000000);
        check(n, n, a, false);
        auto b = rand_matrix(n, n, 1, 1);  // all equal
        assert(check(n, n, b, false) == n);
    }
    return 0;
}
