// Stress test: MoAlgorithm (mos-algorithm.cpp) against recounting every query: distinct count and sum of K_s^2 * s on
// random arrays (few values, many values, n = 1, q = 1, repeated queries), every window state checked against the
// query it is reported for, counts never negative; plus the move bound at n = q = 2 * 10^5.
#define main template_demo_main
#include "mos-algorithm.cpp"
#undef main

#include <cassert>
#include <random>

mt19937 rng(20261203);

int main() {
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(rng() % 30), q = 1 + (int)(rng() % 30);
        int span = round % 3 == 0 ? 2 : round % 3 == 1 ? 5 : 40;
        vector<int> a(n);
        for (int &x : a) x = 1 + (int)(rng() % span);
        vector<pair<int, int>> qs(q);
        for (auto &[l, r] : qs) {
            l = (int)(rng() % n), r = (int)(rng() % n);
            if (l > r) swap(l, r);
        }
        vector<long long> freq(span + 1, 0);
        long long power = 0;
        int distinct = 0, in_window = 0;
        auto add = [&](int i) {
            assert(0 <= i && i < n);
            long long f = freq[a[i]];
            power += (2 * f + 1) * a[i];
            distinct += f == 0;
            ++freq[a[i]], ++in_window;
        };
        auto remove = [&](int i) {
            assert(0 <= i && i < n && freq[a[i]] > 0);
            long long f = freq[a[i]];
            power -= (2 * f - 1) * a[i];
            distinct -= f == 1;
            --freq[a[i]], --in_window;
            assert(in_window >= 0);
        };
        MoAlgorithm mo(n);
        for (int i = 0; i < q; ++i) mo.add_query(qs[i].first, qs[i].second, i);
        vector<long long> got_p(q, -1), got_d(q, -1);
        mo.process(add, remove, [&](int idx) {
            assert(in_window == qs[idx].second - qs[idx].first + 1);
            got_p[idx] = power, got_d[idx] = distinct;
        });
        for (int i = 0; i < q; ++i) {
            vector<long long> cnt(span + 1, 0);
            for (int j = qs[i].first; j <= qs[i].second; ++j) ++cnt[a[j]];
            long long p = 0;
            int d = 0;
            for (int v = 1; v <= span; ++v) p += cnt[v] * cnt[v] * v, d += cnt[v] > 0;
            assert(got_p[i] == p && got_d[i] == d);
        }
    }
    {
        // Moves at n = q = 2 * 10^5: the bound n * sqrt(q) + q * block (about 1.8 * 10^8) with random queries.
        int n = 200000, q = 200000;
        MoAlgorithm mo(n);
        for (int i = 0; i < q; ++i) {
            int l = (int)(rng() % n), r = (int)(rng() % n);
            if (l > r) swap(l, r);
            mo.add_query(l, r, i);
        }
        long long moves = mo.process([](int) {}, [](int) {}, [](int) {});
        assert(moves <= 2LL * n * (long long)sqrt((double)q) + 2LL * q * mo.block);
        cout << "moves at n = q = 200000: " << moves << " (block " << mo.block << ")\n";
    }
    cout << "mos-algorithm: all tests passed\n";
    return 0;
}
