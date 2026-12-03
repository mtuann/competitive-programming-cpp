// Stress test: keep_nonneg_prefix and choose_under_caps against every subset (n <= 12), including the
// invariant the page proves: after every prefix, the best total of k items (for each k up to the size of the
// kept set) equals the sum of the k best kept values. Plus the page's numbers.
#define main template_demo_main
#include "prefix-heap-repair.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <random>

// best[k] = largest sum of a k-subset of a[0..p-1] keeping start + prefix sums >= 0 (LLONG_MIN = none)
vector<long long> brute_nonneg(const vector<long long>& a, int p, long long start) {
    vector<long long> best(p + 1, LLONG_MIN);
    for (int m = 0; m < (1 << p); m++) {
        long long s = start;
        bool ok = true;
        for (int i = 0; i < p && ok; i++)
            if (m >> i & 1) ok = (s += a[i]) >= 0;
        if (ok) best[__builtin_popcount(m)] = max(best[__builtin_popcount(m)], s - start);
    }
    return best;
}

// best[k] = smallest cost of a k-subset of the first p items obeying every cap[q], q <= p (LLONG_MAX = none)
vector<long long> brute_caps(const vector<long long>& c, const vector<int>& cap, int p) {
    vector<long long> best(p + 1, LLONG_MAX);
    for (int m = 0; m < (1 << p); m++) {
        int cnt = 0;
        long long s = 0;
        bool ok = true;
        for (int i = 0; i < p && ok; i++) {
            if (m >> i & 1) cnt++, s += c[i];
            ok = cnt <= cap[i + 1];
        }
        if (ok) best[cnt] = min(best[cnt], s);
    }
    return best;
}

int main() {
    // the page's numbers: Potions sample (5 kept), the naive trap 2 -2 -1 -1 (greedy keeps 3)
    vector<long long> s1 = {4, -4, 1, -3, 1, -3};
    vector<char> k1 = keep_nonneg_prefix(s1);
    assert(count(k1.begin(), k1.end(), 1) == 5 && k1[1] == 0);
    vector<char> k2 = keep_nonneg_prefix({2, -2, -1, -1});
    assert(count(k2.begin(), k2.end(), 1) == 3 && k2[1] == 0);
    // caps floor(p / 2) on costs 5 1 4 2: items 1 and 3, total 3
    vector<char> c1 = choose_under_caps({5, 1, 4, 2}, {0, 0, 1, 1, 2});
    assert((c1 == vector<char>{0, 1, 0, 1}));
    // sums beyond 2^31: 2e5 potions of +1e9 / -1e9 alternating keep everything
    vector<long long> big(200000);
    for (int i = 0; i < 200000; i++) big[i] = i % 2 ? -1000000000LL : 1000000000LL;
    vector<char> kb = keep_nonneg_prefix(big);
    assert(count(kb.begin(), kb.end(), 1) == 200000);

    mt19937_64 rng(2026);
    for (int it = 0; it < 4000; it++) {
        int n = rng() % 13;
        long long hi = it % 2 ? 5 : 1000000000;
        vector<long long> a(n);
        for (auto& x : a) x = (long long)(rng() % (2 * hi + 1)) - hi;
        long long start = it % 4 == 0 ? (long long)(rng() % 4) : 0;
        for (int p = 0; p <= n; p++) {
            vector<long long> pre(a.begin(), a.begin() + p);
            vector<char> kept = keep_nonneg_prefix(pre, start);
            vector<long long> vals;
            long long s = start;
            for (int i = 0; i < p; i++)
                if (kept[i]) {
                    vals.push_back(pre[i]);
                    s += pre[i];
                    assert(s >= 0);  // the kept set itself is feasible
                }
            vector<long long> best = brute_nonneg(a, p, start);
            int m = vals.size();
            for (int k = m + 1; k <= p; k++) assert(best[k] == LLONG_MIN);  // no larger feasible set
            sort(vals.rbegin(), vals.rend());
            long long top = 0;
            for (int k = 0; k <= m; k++) {
                assert(best[k] == top);  // best k items = the k largest kept values
                if (k < m) top += vals[k];
            }
        }

        vector<long long> c(n);
        for (auto& x : c) x = (long long)(rng() % (hi + 1));
        vector<int> cap(n + 1, 0);
        for (int p = 1; p <= n; p++) cap[p] = it % 3 == 0 ? p / 2 : (int)(rng() % (p + 1));
        for (int p = 0; p <= n; p++) {
            vector<long long> cp(c.begin(), c.begin() + p);
            vector<int> capp(cap.begin(), cap.begin() + p + 1);
            vector<char> ch = choose_under_caps(cp, capp);
            vector<long long> vals;
            int cnt = 0;
            for (int i = 0; i < p; i++) {
                if (ch[i]) vals.push_back(cp[i]), cnt++;
                assert(cnt <= capp[i + 1]);  // feasible
            }
            vector<long long> best = brute_caps(c, cap, p);
            int m = vals.size();
            for (int k = m + 1; k <= p; k++) assert(best[k] == LLONG_MAX);
            sort(vals.begin(), vals.end());
            long long low = 0;
            for (int k = 0; k <= m; k++) {
                assert(best[k] == low);  // cheapest k items = the k cheapest chosen
                if (k < m) low += vals[k];
            }
        }
    }
    cout << "prefix-heap-repair: all tests passed\n";
    return 0;
}
