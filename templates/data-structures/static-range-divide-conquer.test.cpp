// Stress test: static_range_dc vs a direct computation per query, on three state types:
// (1) 0/1 knapsack rows (Luogu P6240 shape), (2) the number of non-decreasing subsequences with values 1..K
// (USACO 2020 January Platinum 2, cpid 997) with a K x K state "first value, last value", where push_front and
// push_back are different, and (3) range sums (checks the bookkeeping on a trivial state).
// Edge cases: n = 1, q = 0, every query [i, i], every query [1, n], queries ending exactly at a midpoint.
// Plus one larger knapsack run (n = 20000, q = 50000, T = 100) checked on a sample of queries.
#define main template_demo_main
#include "static-range-divide-conquer.cpp"
#undef main

#include <cassert>
#include <random>

static const long long MOD = 1000000007;

struct Knap {
    int T;
    vector<int> h, w;
    vector<long long> solve(const vector<int>& ql, const vector<int>& qr, const vector<int>& qt) const {
        vector<long long> ans(ql.size());
        auto add = [&](vector<long long>& dp, int i) {
            for (int c = T; c >= h[i]; --c) dp[c] = max(dp[c], dp[c - h[i]] + w[i]);
        };
        static_range_dc((int)h.size() - 1, ql, qr, vector<long long>(T + 1, 0), add, add,
                        [&](const vector<long long>& L, const vector<long long>& R, int j) {
                            long long best = 0;
                            for (int c = 0; c <= qt[j]; ++c) best = max(best, L[c] + R[qt[j] - c]);
                            ans[j] = best;
                        });
        return ans;
    }
    long long brute(int l, int r, int t) const {
        vector<long long> dp(t + 1, 0);
        for (int i = l; i <= r; ++i)
            for (int c = t; c >= h[i]; --c) dp[c] = max(dp[c], dp[c - h[i]] + w[i]);
        return dp[t];
    }
};

// cnt[f][e]: non-empty non-decreasing subsequences whose first value is f and last value is e (0-based values)
using Mat = vector<vector<long long>>;

static vector<long long> nondec_dc(int K, const vector<int>& a, const vector<int>& ql, const vector<int>& qr) {
    vector<long long> ans(ql.size());
    auto push_front = [&](Mat& s, int i) {  // a[i] = x in front of every subsequence that starts with f >= x
        int x = a[i];
        for (int e = 0; e < K; ++e) {
            long long add = 0;
            for (int f = x; f < K; ++f) add += s[f][e];
            s[x][e] = (s[x][e] + add) % MOD;
        }
        s[x][x] = (s[x][x] + 1) % MOD;
    };
    auto push_back = [&](Mat& s, int j) {  // a[j] = y after every subsequence that ends with e <= y
        int y = a[j];
        for (int f = 0; f < K; ++f) {
            long long add = 0;
            for (int e = 0; e <= y; ++e) add += s[f][e];
            s[f][y] = (s[f][y] + add) % MOD;
        }
        s[y][y] = (s[y][y] + 1) % MOD;
    };
    static_range_dc((int)a.size() - 1, ql, qr, Mat(K, vector<long long>(K, 0)), push_front, push_back,
                    [&](const Mat& L, const Mat& R, int j) {
                        vector<long long> last(K, 0), first(K, 0);  // L by last value, R by first value
                        for (int f = 0; f < K; ++f)
                            for (int e = 0; e < K; ++e) last[e] = (last[e] + L[f][e]) % MOD, first[f] = (first[f] + R[f][e]) % MOD;
                        long long total = 1, suffix = 0;  // the empty subsequence
                        for (int v = K - 1; v >= 0; --v) {
                            suffix = (suffix + first[v]) % MOD;  // right parts starting with a value >= v
                            total += last[v] * (1 + suffix) % MOD + first[v];  // left only or left + right; right only
                        }
                        ans[j] = total % MOD;
                    });
    return ans;
}

static long long nondec_brute(int K, const vector<int>& a, int l, int r) {
    vector<long long> end(K, 0);  // subsequences by last value
    for (int i = l; i <= r; ++i) {
        long long add = 1;
        for (int e = 0; e <= a[i]; ++e) add += end[e];
        end[a[i]] = (end[a[i]] + add) % MOD;
    }
    long long total = 1;
    for (long long x : end) total += x;
    return total % MOD;
}

int main() {
    mt19937_64 rng(997);
    template_demo_main();
    {  // q = 0, n = 1
        Knap k{10, {0, 3}, {0, 7}};
        assert(k.solve({}, {}, {}).empty());
        auto r = k.solve({1, 1}, {1, 1}, {2, 3});
        assert(r[0] == 0 && r[1] == 7);
    }
    for (int round = 0; round < 3000; ++round) {  // (1) knapsack, every query shape
        int n = 1 + (int)(rng() % 12), T = 1 + (int)(rng() % 15), q = (int)(rng() % 20);
        Knap k{T, vector<int>(n + 1), vector<int>(n + 1)};
        for (int i = 1; i <= n; ++i) k.h[i] = 1 + (int)(rng() % T), k.w[i] = 1 + (int)(rng() % 50);
        vector<int> ql, qr, qt;
        int shape = round % 4;
        for (int j = 0; j < q; ++j) {
            int l = 1 + (int)(rng() % n), r = 1 + (int)(rng() % n);
            if (l > r) swap(l, r);
            if (shape == 1) r = l;              // single elements
            if (shape == 2) l = 1, r = n;       // the whole array
            if (shape == 3) r = (1 + n) / 2, l = min(l, r);  // ends at the top midpoint
            ql.push_back(l), qr.push_back(r), qt.push_back(1 + (int)(rng() % T));
        }
        auto got = k.solve(ql, qr, qt);
        for (int j = 0; j < q; ++j) assert(got[j] == k.brute(ql[j], qr[j], qt[j]));
    }
    {  // USACO 997 sample (values shifted to 0..K-1): 3 4 20
        vector<int> a = {0, 0, 1, 0, 0, 1};
        auto got = nondec_dc(2, a, {2, 4, 1}, {3, 5, 5});
        assert(got[0] == 3 && got[1] == 4 && got[2] == 20);
    }
    for (int round = 0; round < 2000; ++round) {  // (2) non-decreasing subsequences
        int n = 1 + (int)(rng() % 14), K = 1 + (int)(rng() % 5), q = (int)(rng() % 20);
        vector<int> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (int)(rng() % K);
        vector<int> ql, qr;
        for (int j = 0; j < q; ++j) {
            int l = 1 + (int)(rng() % n), r = 1 + (int)(rng() % n);
            if (l > r) swap(l, r);
            ql.push_back(l), qr.push_back(r);
        }
        auto got = nondec_dc(K, a, ql, qr);
        for (int j = 0; j < q; ++j) assert(got[j] == nondec_brute(K, a, ql[j], qr[j]));
    }
    for (int round = 0; round < 1000; ++round) {  // (3) range sums
        int n = 1 + (int)(rng() % 40), q = (int)(rng() % 40);
        vector<long long> a(n + 1), pre(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % 2001) - 1000, pre[i] = pre[i - 1] + a[i];
        vector<int> ql, qr;
        for (int j = 0; j < q; ++j) {
            int l = 1 + (int)(rng() % n), r = 1 + (int)(rng() % n);
            if (l > r) swap(l, r);
            ql.push_back(l), qr.push_back(r);
        }
        vector<long long> got(q);
        auto pf = [&](long long& s, int i) { s += a[i]; };
        static_range_dc(n, ql, qr, 0LL, pf, pf, [&](long long L, long long R, int j) { got[j] = L + R; });
        for (int j = 0; j < q; ++j) assert(got[j] == pre[qr[j]] - pre[ql[j] - 1]);
    }
    {  // a larger knapsack run, checked on 200 of its queries
        int n = 20000, T = 100, q = 50000;
        Knap k{T, vector<int>(n + 1), vector<int>(n + 1)};
        for (int i = 1; i <= n; ++i) k.h[i] = 1 + (int)(rng() % T), k.w[i] = 1 + (int)(rng() % 10000000);
        vector<int> ql(q), qr(q), qt(q);
        for (int j = 0; j < q; ++j) {
            ql[j] = 1 + (int)(rng() % n), qr[j] = 1 + (int)(rng() % n);
            if (ql[j] > qr[j]) swap(ql[j], qr[j]);
            qt[j] = 1 + (int)(rng() % T);
        }
        auto got = k.solve(ql, qr, qt);
        for (int j = 0; j < 200; ++j) assert(got[j] == k.brute(ql[j], qr[j], qt[j]));
    }
    cout << "static-range-divide-conquer: all tests passed\n";
    return 0;
}
