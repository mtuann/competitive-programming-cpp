// Stress test: PiecewiseLinearSum against direct evaluation on random sums of linear, ramp and |x - h|
// terms (breakpoints inside and outside the domain), then the three problems of the page's
// Discrete Derivatives section against their samples and brute forces:
// SPOJ KOPC12A (and the VNOI example), AtCoder ARC 077 E (guruguru), AtCoder ABC 268 E.
#define main template_demo_main
#include "discrete-derivative.cpp"
#undef main

#include <algorithm>
#include <array>
#include <cassert>
#include <random>

static mt19937_64 rng(2026);
static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// KOPC12A: min over integer k of sum c_i |k - h_i|; the optimum lies in [min h, max h].
static long long kopc(const vector<long long> &h, const vector<long long> &c) {
    long long lo = *min_element(h.begin(), h.end()), hi = *max_element(h.begin(), h.end());
    PiecewiseLinearSum s(lo, hi);
    for (size_t i = 0; i < h.size(); ++i) s.add_abs(h[i], c[i]);
    vector<long long> v = s.values();
    return *min_element(v.begin(), v.end());
}

// ARC 077 E: total presses = sum of forward distances minus the best saving over the favorite x.
// A move a -> b (forward distance d) saves t - 1 when x is t >= 2 steps after a, t <= d.
// Unroll the circle to x' in [1, 2m]: saving(x') = x' - a - 1 on [a + 1, a + d], 0 elsewhere;
// the drop after a + d is two slope changes: -d at a + d and +(d - 1) at a + d + 1.
static long long guruguru(int m, const vector<int> &a) {
    PiecewiseLinearSum s(1, 2LL * m);
    long long total = 0;
    for (size_t i = 0; i + 1 < a.size(); ++i) {
        long long d = ((a[i + 1] - a[i]) % m + m) % m;
        long long b = a[i] + d;  // unrolled target, at most 2m - 1
        total += d;
        s.add_ramp(a[i] + 1, 1);
        s.add_ramp(b, -d);
        s.add_ramp(b + 1, d - 1);
    }
    vector<long long> v = s.values();
    long long best = 0;
    for (int x = 1; x <= m; ++x) best = max(best, v[x - 1] + v[x + m - 1]);
    return total - best;
}

static long long guruguru_brute(int m, const vector<int> &a) {
    long long best = -1;
    for (int x = 1; x <= m; ++x) {
        long long t = 0;
        for (size_t i = 0; i + 1 < a.size(); ++i) {
            long long direct = ((a[i + 1] - a[i]) % m + m) % m;
            long long via = 1 + ((a[i + 1] - x) % m + m) % m;
            t += min(direct, via);
        }
        if (best < 0 || t < best) best = t;
    }
    return best;
}

// ABC 268 E: after r rotations dish p_i is in front of person (i + r) mod N; person p_i pays the
// circular distance min(u mod N, N - u mod N) with u = s_i + r, s_i = (i - p_i) mod N, u in [0, 2N).
// On [0, 2N): h(u) = u - R(fl) - R(ce) + 2R(N) - R(N + fl) - R(N + ce), R(p) = max(0, u - p),
// fl = floor(N/2), ce = ceil(N/2); in r the ramps move left by s_i.
static long long abc268e(const vector<int> &p) {
    long long n = (long long)p.size(), fl = n / 2, ce = (n + 1) / 2;
    PiecewiseLinearSum s(0, n - 1);
    for (long long i = 0; i < n; ++i) {
        long long si = ((i - p[i]) % n + n) % n;
        s.add_linear(1, si);
        s.add_ramp(fl - si, -1);
        s.add_ramp(ce - si, -1);
        s.add_ramp(n - si, 2);
        s.add_ramp(n + fl - si, -1);
        s.add_ramp(n + ce - si, -1);
    }
    vector<long long> v = s.values();
    return *min_element(v.begin(), v.end());
}

static long long abc268e_brute(const vector<int> &p) {
    long long n = (long long)p.size(), best = -1;
    for (long long r = 0; r < n; ++r) {
        long long t = 0;
        for (long long i = 0; i < n; ++i) {
            long long u = ((i + r - p[i]) % n + n) % n;
            t += min(u, n - u);
        }
        if (best < 0 || t < best) best = t;
    }
    return best;
}

int main() {
    // 1) Random sums of terms against direct evaluation.
    for (int round = 0; round < 20000; ++round) {
        long long lo = rnd(-30, 30), hi = lo + rnd(0, 40);
        int terms = (int)rnd(0, 8);
        vector<array<long long, 3>> t(terms);  // kind, parameter, coefficient
        PiecewiseLinearSum s(lo, hi);
        for (auto &e : t) {
            e = {rnd(0, 2), rnd(lo - 10, hi + 10), rnd(-50, 50)};
            if (e[0] == 0) s.add_linear(e[2], e[1]);
            if (e[0] == 1) s.add_ramp(e[1], e[2]);
            if (e[0] == 2) s.add_abs(e[1], e[2]);
        }
        vector<long long> v = s.values();
        assert((long long)v.size() == hi - lo + 1);
        for (long long x = lo; x <= hi; ++x) {
            long long f = 0;
            for (auto &e : t) {
                if (e[0] == 0) f += e[2] * x + e[1];
                if (e[0] == 1) f += e[2] * max(0LL, x - e[1]);
                if (e[0] == 2) f += e[2] * (x > e[1] ? x - e[1] : e[1] - x);
            }
            assert(v[x - lo] == f);
        }
    }

    // 2) KOPC12A sample, the VNOI example, and a brute force.
    assert(kopc({1, 2, 3}, {10, 100, 1000}) == 120);
    assert(kopc({10, 20, 15}, {1000, 1, 2}) == 20);
    for (int round = 0; round < 3000; ++round) {
        int n = (int)rnd(1, 8);
        vector<long long> h(n), c(n);
        for (int i = 0; i < n; ++i) h[i] = rnd(0, 30), c[i] = rnd(0, 100);
        long long best = -1;
        for (long long k = -5; k <= 35; ++k) {
            long long f = 0;
            for (int i = 0; i < n; ++i) f += c[i] * (k > h[i] ? k - h[i] : h[i] - k);
            if (best < 0 || f < best) best = f;
        }
        assert(kopc(h, c) == best);
    }

    // 3) ARC 077 E samples and a brute force.
    assert(guruguru(6, {1, 5, 1, 4}) == 5);
    assert(guruguru(10, {10, 9, 8, 7, 6, 5, 4, 3, 2, 1}) == 45);
    for (int round = 0; round < 3000; ++round) {
        int m = (int)rnd(2, 12), n = (int)rnd(2, 10);
        vector<int> a(n);
        a[0] = (int)rnd(1, m);
        for (int i = 1; i < n; ++i) {
            do a[i] = (int)rnd(1, m);
            while (a[i] == a[i - 1]);
        }
        assert(guruguru(m, a) == guruguru_brute(m, a));
    }

    // 4) ABC 268 E samples and a brute force (random permutations).
    assert(abc268e({1, 2, 0, 3}) == 2);
    assert(abc268e({0, 1, 2}) == 0);
    assert(abc268e({3, 9, 6, 1, 7, 2, 8, 0, 5, 4}) == 20);
    for (int round = 0; round < 3000; ++round) {
        int n = (int)rnd(3, 12);
        vector<int> p(n);
        for (int i = 0; i < n; ++i) p[i] = i;
        shuffle(p.begin(), p.end(), rng);
        assert(abc268e(p) == abc268e_brute(p));
    }

    cout << "discrete-derivative: all tests passed\n";
}
