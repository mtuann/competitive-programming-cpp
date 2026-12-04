// Stress test: SlopeTrick against an explicit function table on integer x in [-R, R].
// Random sequences of add_const, add_x_minus_a, add_a_minus_x, add_abs, prefix_min, suffix_min and
// shift_min(dl, dr) (f(x) <- min over y in [x - dr, x - dl] of f(y)); after every operation min_value(),
// argmin_interval() (clipped to the table) and value_at(x) for every x are compared with the table.
// A second part seeds a start point (f = 0 at x0, +inf elsewhere) and checks the reachable values; a third part
// checks isotonic_l1_fit (cost, order and the cost of the returned sequence) against a DP; the demo.
#define main template_demo_main
#include "slope-trick-basic.cpp"
#undef main

#include <climits>
#include <random>
#include <vector>

mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    {
        SlopeTrick st;
        st.add_abs(4);
        st.add_abs(1);
        st.expand_argmin_by(2);
        st.add_x_minus_a(5);
        // |x-4| + |x-1| has min 3 on [1,4]; widened by 2: min 3 on [-1,6]; + max(0, x-5): min 3 on [-1,5]
        assert(st.min_value() == 3);
        assert(st.argmin_interval() == make_pair(-1LL, 5LL));
        assert(st.value_at(6) == 4 && st.value_at(-2) == 5);
    }
    const int R = 200, A = 20;  // breakpoints stay within [-A - shifts, A + shifts], far inside the table
    const long long BIG = LLONG_MAX / 4;
    for (int it = 0; it < 3000; ++it) {
        SlopeTrick st;
        vector<long long> f(2 * R + 1, 0);
        auto at = [&](int x) -> long long& { return f[x + R]; };
        int ops = (int)rnd(1, 12);
        for (int o = 0; o < ops; ++o) {
            int type = (int)rnd(0, 6);
            long long a = rnd(-A, A);
            if (type == 0) { st.add_x_minus_a(a); for (int x = -R; x <= R; ++x) at(x) += max(0LL, x - a); }
            if (type == 1) { st.add_a_minus_x(a); for (int x = -R; x <= R; ++x) at(x) += max(0LL, a - x); }
            if (type == 2) { st.add_abs(a); for (int x = -R; x <= R; ++x) at(x) += llabs(x - a); }
            if (type == 3) {
                long long dl = rnd(-3, 3), dr = rnd(dl, 3);
                st.shift_min(dl, dr);
                vector<long long> g(f.size());
                for (int x = -R; x <= R; ++x) {
                    long long best = BIG;
                    for (long long y = max<long long>(-R, x - dr); y <= min<long long>(R, x - dl); ++y) best = min(best, at((int)y));
                    if (best == BIG) best = x - dr > R ? at(R) : at(-R);  // the window left the table: keep the edge (far from every check)
                    g[x + R] = best;
                }
                f = g;
            }
            if (type == 4) { st.prefix_min(); for (int x = -R + 1; x <= R; ++x) at(x) = min(at(x), at(x - 1)); }
            if (type == 5) { st.suffix_min(); for (int x = R - 1; x >= -R; --x) at(x) = min(at(x), at(x + 1)); }
            if (type == 6) { long long c = rnd(-5, 5); st.add_const(c); for (auto& v : f) v += c; }
            long long mn = *min_element(f.begin() + 50, f.end() - 50);
            int lo = R, hi = -R;
            for (int x = -R + 50; x <= R - 50; ++x)
                if (at(x) == mn) lo = min(lo, x), hi = max(hi, x);
            auto [l, r] = st.argmin_interval();
            bool ok = st.min_value() == mn && max<long long>(l, -R + 50) == lo && min<long long>(r, R - 50) == hi;
            for (int x = -60; x <= 60 && ok; ++x) ok = st.value_at(x) == at(x);
            if (!ok) {
                cerr << "mismatch it=" << it << " op=" << o << " type=" << type << '\n';
                return 1;
            }
        }
    }
    // start at x0 (f = 0 there, +inf elsewhere), then widen / hinge: compare on the reachable interval
    for (int it = 0; it < 2000; ++it) {
        int ops = (int)rnd(1, 10);
        long long x0 = rnd(-5, 5);
        SlopeTrick st;
        st.seed_argmin_point(x0, ops + 1);
        vector<long long> f(2 * R + 1, BIG);
        auto at = [&](int x) -> long long& { return f[x + R]; };
        at((int)x0) = 0;
        long long reach = 0;
        for (int o = 0; o < ops; ++o) {
            int type = (int)rnd(0, 2);
            long long a = rnd(-A, A);
            if (type == 0) { st.add_x_minus_a(a); for (int x = -R; x <= R; ++x) if (at(x) < BIG) at(x) += max(0LL, x - a); }
            if (type == 1) { st.add_a_minus_x(a); for (int x = -R; x <= R; ++x) if (at(x) < BIG) at(x) += max(0LL, a - x); }
            if (type == 2) {
                long long d = rnd(0, 3);
                st.expand_argmin_by(d);
                reach += d;
                vector<long long> g(f.size(), BIG);
                for (int x = -R + 10; x <= R - 10; ++x)
                    for (long long y = x - d; y <= x + d; ++y) g[x + R] = min(g[x + R], at((int)y));
                f = g;
            }
            long long mn = *min_element(f.begin(), f.end());
            if (st.min_value() != mn) { cerr << "seeded mismatch it=" << it << '\n'; return 1; }
            for (long long x = x0 - reach; x <= x0 + reach; ++x)
                if (st.value_at(x) != at((int)x)) { cerr << "seeded value mismatch it=" << it << '\n'; return 1; }
        }
    }
    // isotonic_l1_fit against a DP over the candidate values (an optimal b uses only input values)
    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(1, 9);
        vector<long long> a(n);
        for (auto& x : a) x = rnd(-6, 6);
        vector<long long> vals = a;
        sort(vals.begin(), vals.end());
        vals.erase(unique(vals.begin(), vals.end()), vals.end());
        int V = (int)vals.size();
        vector<long long> dp(V);
        for (int v = 0; v < V; ++v) dp[v] = llabs(a[0] - vals[v]);
        for (int i = 1; i < n; ++i) {
            long long best = BIG;
            for (int v = 0; v < V; ++v) best = min(best, dp[v]), dp[v] = best + llabs(a[i] - vals[v]);
        }
        long long want = *min_element(dp.begin(), dp.end());
        auto [cost, b] = isotonic_l1_fit(a);
        long long sum = 0;
        for (int i = 0; i < n; ++i) sum += llabs(a[i] - b[i]);
        bool ok = cost == want && sum == want;
        for (int i = 0; i + 1 < n; ++i) ok = ok && b[i] <= b[i + 1];
        if (!ok) { cerr << "isotonic mismatch it=" << it << '\n'; return 1; }
    }
    {
        // Luogu P4331 sample: t = 9 4 8 20 14 15 18, strictly increasing: fit t_i - i, cost 13
        vector<long long> t = {9, 4, 8, 20, 14, 15, 18}, a(7);
        for (int i = 0; i < 7; ++i) a[i] = t[i] - i;
        assert(isotonic_l1_fit(a).first == 13);
    }
    cout << "ok\n";
    return 0;
}
