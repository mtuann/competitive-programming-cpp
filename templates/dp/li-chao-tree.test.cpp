// Stress test: LiChaoMin vs scanning every line, online inserts and queries in any order, small and extreme
// domains (|x| <= 1e9), empty structure, the page's worked example; add_segment vs scanning the active
// segments (segments partly or fully outside the domain); merge of random trees vs the union of their lines;
// the tree DP dp[v] = min over proper descendants u of dp[u] + a_v * b_u (Escape Through Leaf shape)
// vs the O(n^2) DP, plus one larger tree (a path and a star) to catch a quadratic merge.
#define main template_demo_main
#include "li-chao-tree.cpp"
#undef main

#include <cassert>
#include <climits>
#include <functional>
#include <tuple>
#include <random>
#include <vector>

int main() {
    {  // demo and empty structure
        LiChaoMin t(-10, 10);
        assert(t.query(3) == LLONG_MAX);
        t.add_line(2, 3);
        t.add_line(-1, 10);
        assert(t.query(4) == 6 && t.query(-10) == -17 && t.query(10) == 0);
    }
    {  // worked example of the page: domain [1, 8]
        LiChaoMin t(1, 8);
        long long L[][2] = {{-1, 9}, {1, 0}, {0, 5}, {-2, 14}, {2, -3}};
        for (auto &l : L) t.add_line(l[0], l[1]);
        long long want[] = {-1, 1, 3, 4, 4, 2, 0, -2};
        for (int x = 1; x <= 8; ++x) assert(t.query(x) == want[x - 1]);
    }
    {  // extremes: values +-2e18 fit, products in __int128
        const long long A = 1000000000LL, B = 1000000000000000000LL;
        LiChaoMin t(-A, A);
        t.add_line(A, B);
        assert(t.query(A) == 2 * B);
        t.add_line(-A, -B);
        assert(t.query(A) == -2 * B && t.query(-A) == 0);
    }
    mt19937_64 rng(2085);
    for (int it = 0; it < 3000; ++it) {
        long long V = it % 3 == 0 ? 4 : (it % 3 == 1 ? 60 : 1000000000);
        long long lo = -(long long)(rng() % (V + 1)), hi = (long long)(rng() % (V + 1));
        LiChaoMin t(lo, hi);
        vector<pair<long long, long long>> lines;
        for (int op = 0; op < 25; ++op) {
            if (rng() % 2) {
                long long m = (long long)(rng() % (2 * V + 1)) - V, b = (long long)(rng() % (2 * V + 1)) - V;
                t.add_line(m, b);
                lines.push_back({m, b});
            } else {
                long long x = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                long long best = LLONG_MAX;
                for (auto [m, b] : lines) best = min(best, m * x + b);
                assert(t.query(x) == best);
            }
        }
    }
    {  // the page's segment example on [1, 8]: lines x and -x + 9, then the segment y = 0 on [3, 6]
        LiChaoMin t(1, 8);
        t.add_line(1, 0);
        t.add_line(-1, 9);
        t.add_segment(3, 6, 0, 0);
        long long want[] = {1, 2, 0, 0, 0, 0, 2, 1};
        for (int x = 1; x <= 8; ++x) assert(t.query(x) == want[x - 1]);
        LiChaoMin e(1, 8);
        e.add_segment(9, 20, 0, 0);  // fully outside: ignored
        e.add_segment(-5, 1, 0, 7);  // clipped to [1, 1]
        assert(e.query(1) == 7 && e.query(2) == LLONG_MAX);
    }
    for (int it = 0; it < 3000; ++it) {  // segments vs brute force
        long long V = it % 3 == 0 ? 4 : (it % 3 == 1 ? 60 : 1000000000);
        long long lo = -(long long)(rng() % (V + 1)), hi = (long long)(rng() % (V + 1));
        LiChaoMin t(lo, hi);
        vector<tuple<long long, long long, long long, long long>> segs;
        auto pick = [&]() { return lo - 2 + (long long)(rng() % (unsigned long long)(hi - lo + 5)); };
        for (int op = 0; op < 30; ++op) {
            if (rng() % 2) {
                long long l = pick(), r = pick();
                if (l > r) swap(l, r);
                long long m = (long long)(rng() % (2 * V + 1)) - V, b = (long long)(rng() % (2 * V + 1)) - V;
                if (rng() % 4 == 0) l = lo, r = hi;
                t.add_segment(l, r, m, b);
                segs.push_back({l, r, m, b});
            } else {
                long long x = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                long long best = LLONG_MAX;
                for (auto [l, r, m, b] : segs)
                    if (l <= x && x <= r) best = min(best, m * x + b);
                assert(t.query(x) == best);
            }
        }
    }
    for (int it = 0; it < 2000; ++it) {  // merges of several trees (lines and segments) vs the union
        long long V = it % 2 == 0 ? 6 : 1000000000;
        long long lo = -(long long)(rng() % (V + 1)), hi = (long long)(rng() % (V + 1));
        LiChaoMin t(lo, hi);
        int k = 1 + (int)(rng() % 5);
        vector<int> id(k);
        vector<vector<tuple<long long, long long, long long, long long>>> have(k);
        for (int j = 0; j < k; ++j) {
            id[j] = j == 0 ? 0 : t.new_tree();
            int cnt = (int)(rng() % 6);
            for (int c = 0; c < cnt; ++c) {
                long long m = (long long)(rng() % (2 * V + 1)) - V, b = (long long)(rng() % (2 * V + 1)) - V;
                long long l = lo, r = hi;
                if (rng() % 3 == 0) {
                    l = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                    r = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                    if (l > r) swap(l, r);
                    t.add_segment(l, r, m, b, id[j]);
                } else {
                    t.add_line(m, b, id[j]);
                }
                have[j].push_back({l, r, m, b});
            }
        }
        while (k > 1) {  // merge two random trees, then check the result everywhere it is cheap
            int a = (int)(rng() % k), b = (int)(rng() % (k - 1));
            if (b >= a) ++b;
            assert(t.merge(id[a], id[b]) == id[a]);
            for (auto &s : have[b]) have[a].push_back(s);
            id.erase(id.begin() + b);
            have.erase(have.begin() + b);
            --k;
            for (int j = 0; j < k; ++j)
                for (int q = 0; q < 4; ++q) {
                    long long x = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                    long long best = LLONG_MAX;
                    for (auto [l, r, m, b2] : have[j])
                        if (l <= x && x <= r) best = min(best, m * x + b2);
                    assert(t.query(x, id[j]) == best);
                }
        }
    }
    // Tree DP (Escape Through Leaf shape): dp[leaf] = 0; dp[v] = min over proper descendants u of dp[u] + a_v * b_u.
    auto tree_dp = [](const vector<int> &par, const vector<long long> &a, const vector<long long> &b, long long A) {
        int n = (int)par.size();
        vector<vector<int>> ch(n);
        for (int v = 1; v < n; ++v) ch[par[v]].push_back(v);
        LiChaoMin t(-A, A);
        vector<int> root(n);
        vector<long long> dp(n);
        for (int v = n - 1; v >= 0; --v) {  // par[v] < v: children before parents
            root[v] = t.new_tree();
            for (int c : ch[v]) root[v] = t.merge(root[v], root[c]);
            dp[v] = ch[v].empty() ? 0 : t.query(a[v], root[v]);
            t.add_line(b[v], dp[v], root[v]);
        }
        return dp;
    };
    for (int it = 0; it < 1500; ++it) {
        int n = 1 + (int)(rng() % 12);
        long long A = it % 2 ? 5 : 100000;
        vector<int> par(n, -1);
        vector<long long> a(n), b(n);
        for (int v = 1; v < n; ++v) par[v] = (int)(rng() % v);
        for (int v = 0; v < n; ++v) a[v] = (long long)(rng() % (2 * A + 1)) - A, b[v] = (long long)(rng() % (2 * A + 1)) - A;
        vector<long long> want(n);
        vector<vector<int>> ch(n);
        for (int v = 1; v < n; ++v) ch[par[v]].push_back(v);
        for (int v = n - 1; v >= 0; --v) {
            if (ch[v].empty()) { want[v] = 0; continue; }
            long long best = LLONG_MAX;
            function<void(int)> walk = [&](int u) {
                for (int c : ch[u]) { best = min(best, want[c] + a[v] * b[c]); walk(c); }
            };
            walk(v);
            want[v] = best;
        }
        assert(tree_dp(par, a, b, A) == want);
    }
    {  // larger trees: a path (one long chain of merges) and a star (one node merges every leaf)
        const int n = 60000;
        const long long A = 100000;
        vector<long long> a(n), b(n);
        for (int v = 0; v < n; ++v) a[v] = (long long)(rng() % (2 * A + 1)) - A, b[v] = (long long)(rng() % (2 * A + 1)) - A;
        vector<int> path(n, -1), star(n, -1);
        for (int v = 1; v < n; ++v) path[v] = v - 1, star[v] = 0;
        auto dp = tree_dp(path, a, b, A);
        assert(dp[n - 1] == 0 && dp[n - 2] == a[n - 2] * b[n - 1]);
        assert(dp[n - 3] == min(a[n - 3] * b[n - 1], dp[n - 2] + a[n - 3] * b[n - 2]));
        auto ds = tree_dp(star, a, b, A);
        long long want0 = LLONG_MAX;
        for (int v = 1; v < n; ++v) want0 = min(want0, a[0] * b[v]);
        assert(ds[0] == want0);
    }
    cout << "li-chao-tree: all tests passed\n";
    return 0;
}
