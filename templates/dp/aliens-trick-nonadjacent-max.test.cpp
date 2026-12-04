// Stress test for the Aliens trick template.
// 1. aliens_max on random concave integer sequences f(0..M) with many equal slopes (plateaus), every k, against f(k).
// 2. max_exact_k_nonadjacent against an O(nk) DP (exactly k non-adjacent picks) on random arrays with negative
//    weights, many ties and every feasible k; the DP values are also checked to be concave (the page's proof).
// 3. The page's non-concave counterexample f = 0 10 6 9 returns 10 for k = 2, not 6 (the trick needs concavity).
// 4. The demo, the trace of the relaxed DP at lambda = 5, and a run at n = 2 * 10^5.
#define main template_demo_main
#include "aliens-trick-nonadjacent-max.cpp"
#undef main

#include <random>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// relaxed answer of an explicit table: max of f(k) - lambda k, largest k on ties
Relaxed table_solve(const vector<long long>& f, long long lambda) {
    Relaxed best{f[0], 0};
    for (long long k = 1; k < (long long)f.size(); ++k) {
        Relaxed c{(__int128)f[k] - (__int128)lambda * k, k};
        if (better(c, best)) best = c;
    }
    return best;
}

// exactly k non-adjacent picks, O(nk)
vector<__int128> exact_all(const vector<long long>& w) {
    const __int128 NEG = -((__int128)1 << 100);
    int n = w.size(), M = (n + 1) / 2;
    vector<vector<__int128>> skip(n + 1, vector<__int128>(M + 1, NEG)), take = skip;
    skip[0][0] = 0;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j <= M; ++j) {
            skip[i + 1][j] = max(skip[i][j], take[i][j]);
            if (j > 0 && skip[i][j - 1] > NEG) take[i + 1][j] = skip[i][j - 1] + w[i];
        }
    vector<__int128> f(M + 1);
    for (int j = 0; j <= M; ++j) f[j] = max(skip[n][j], take[n][j]);
    return f;
}

int main() {
    // 1. generic search on concave tables
    for (int it = 0; it < 3000; ++it) {
        int M = (int)rnd(0, 8);
        vector<long long> d(M);
        long long s = rnd(-5, 5);
        for (auto& x : d) x = s, s -= rnd(0, 2) == 0 ? rnd(1, 3) : 0;  // non-increasing slopes, many equal
        vector<long long> f(M + 1, rnd(-10, 10));
        for (int k = 1; k <= M; ++k) f[k] = f[k - 1] + d[k - 1];
        for (int k = 0; k <= M; ++k) {
            __int128 got = aliens_max(k, -100, 100, [&](long long l) { return table_solve(f, l); });
            if (got != f[k]) { cerr << "table mismatch it=" << it << " k=" << k << '\n'; return 1; }
        }
    }
    // 2. the instance against the O(nk) DP
    assert(max_exact_k_nonadjacent({3, 4, 5, 5, 6, 5}, 2) == 11);
    assert(max_exact_k_nonadjacent({7}, 1) == 7);
    assert(max_exact_k_nonadjacent({-5, -1, -5}, 2) == -10);  // forced: the two ends
    assert(max_exact_k_nonadjacent({5, 5, 5, 5}, 2) == 10);   // all ties
    for (int it = 0; it < 4000; ++it) {
        int n = (int)rnd(1, 12);
        long long V = it % 3 == 0 ? 3 : (it % 3 == 1 ? 1000 : 1000000000000LL);
        vector<long long> w(n);
        for (auto& x : w) x = rnd(it % 2 ? -V : 0, V);
        vector<__int128> f = exact_all(w);
        for (size_t k = 1; k + 1 < f.size(); ++k)
            if (f[k - 1] + f[k + 1] > 2 * f[k]) { cerr << "not concave it=" << it << '\n'; return 1; }
        for (int k = 0; k < (int)f.size(); ++k)
            if (max_exact_k_nonadjacent(w, k) != f[k]) { cerr << "mismatch n=" << n << " k=" << k << '\n'; return 1; }
    }
    // 3. non-concave: exactly k items of total size <= 6, items (6, 10), (2, 3) x 3: f = 0 10 6 9
    {
        vector<long long> f = {0, 10, 6, 9};
        __int128 got = aliens_max(2, -100, 100, [&](long long l) { return table_solve(f, l); });
        assert(got == 10);  // the hull value at k = 2 rounded to an integer slope, not f(2) = 6
    }
    // 4. the relaxed DP at lambda = 5 on the demo: (value, count) = (1, 2)
    {
        Relaxed r = relaxed_nonadjacent({3, 4, 5, 5, 6, 5}, 5);
        assert(r.value == 1 && r.count == 2);
        Relaxed r6 = relaxed_nonadjacent({3, 4, 5, 5, 6, 5}, 6);
        assert(r6.value == 0 && r6.count == 1);  // k = 0 and k = 1 tie at lambda = 6: the larger count wins
    }
    vector<long long> big(200000);
    for (auto& x : big) x = rnd(0, 1000000000LL);
    assert(max_exact_k_nonadjacent(big, 50000) > 0);
    cout << "ok\n";
    return 0;
}
