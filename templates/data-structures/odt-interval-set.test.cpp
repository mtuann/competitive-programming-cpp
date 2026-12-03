// Stress test: ODTIntervalSet (odt-interval-set.cpp) against a plain vector: random add / assign / k-th smallest /
// power sum mod y on small arrays (few values, large values, n = 1, mod 1), checking after every operation that the
// intervals partition [1, n] with no gap or overlap; plus the interval count on the CF 896C random process.
#define main template_demo_main
#include "odt-interval-set.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 rng(20261203);

long long brute_pow(long long b, long long e, long long mod) {
    long long r = 1 % mod;
    b %= mod;
    for (; e > 0; e >>= 1, b = (long long)((__int128)b * b % mod))
        if (e & 1) r = (long long)((__int128)r * b % mod);
    return r;
}

void check_partition(const ODTIntervalSet &t) {
    int expect = 1;
    for (const auto &seg : t.segments) {
        assert(seg.l == expect && seg.l <= seg.r);
        expect = seg.r + 1;
    }
    assert(expect == t.n + 1);
}

int main() {
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + (int)(rng() % 15);
        long long vmax = round % 3 == 0 ? 3 : round % 3 == 1 ? 50 : 1000000000;
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = 1 + (long long)(rng() % vmax);
        ODTIntervalSet t(a);
        check_partition(t);
        for (int op = 0; op < 40; ++op) {
            int type = 1 + (int)(rng() % 4);
            int l = 1 + (int)(rng() % n), r = 1 + (int)(rng() % n);
            if (l > r) swap(l, r);
            if (type == 1) {
                long long x = 1 + (long long)(rng() % vmax);
                t.add_range(l, r, x);
                for (int i = l; i <= r; ++i) a[i] += x;
            } else if (type == 2) {
                long long x = 1 + (long long)(rng() % vmax);
                t.assign_range(l, r, x);
                for (int i = l; i <= r; ++i) a[i] = x;
            } else if (type == 3) {
                long long k = 1 + (long long)(rng() % (r - l + 1));
                vector<long long> b(a.begin() + l, a.begin() + r + 1);
                sort(b.begin(), b.end());
                assert(t.kth_smallest(l, r, k) == b[k - 1]);
            } else {
                long long x = 1 + (long long)(rng() % vmax), y = 1 + (long long)(rng() % vmax);
                long long s = 0;
                for (int i = l; i <= r; ++i) s = (s + brute_pow(a[i], x, y)) % y;
                assert(t.range_pow_sum(l, r, x, y) == s);
            }
            check_partition(t);
        }
    }
    {
        // The CF 896C process at n = m = 10^5: after the first few thousand operations only tens of intervals remain.
        long long seed = 7, n = 100000, m = 100000, vmax = 1000000000;
        auto rnd = [&]() { long long ret = seed; seed = (seed * 7 + 13) % 1000000007LL; return ret; };
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = rnd() % vmax + 1;
        ODTIntervalSet t(a);
        size_t most_late = 0;
        for (int i = 1; i <= m; ++i) {
            long long op = rnd() % 4 + 1, l = rnd() % n + 1, r = rnd() % n + 1, x;
            if (l > r) swap(l, r);
            x = op == 3 ? rnd() % (r - l + 1) + 1 : rnd() % vmax + 1;
            if (op == 1) t.add_range((int)l, (int)r, x);
            else if (op == 2) t.assign_range((int)l, (int)r, x);
            else if (op == 3) t.kth_smallest((int)l, (int)r, x);
            else t.range_pow_sum((int)l, (int)r, x, rnd() % vmax + 1);
            if (i > 10000) most_late = max(most_late, t.segments.size());
        }
        check_partition(t);
        cout << "intervals after op 10000, at most: " << most_late << '\n';
        assert(most_late < 1000);
    }
    cout << "odt-interval-set: all tests passed\n";
    return 0;
}
