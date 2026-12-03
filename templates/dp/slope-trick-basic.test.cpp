// Stress test: SlopeTrick against an explicit function table on integer x in [-R, R]:
// random sequences of add_x_minus_a, add_a_minus_x, add_abs and expand_argmin_by (f(x) <- min over |y - x| <= d of f(y));
// min_value() and argmin_interval() (clipped to the table range) are compared after every operation; the demo example.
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
        // f = |x-4| + |x-1| (min 3 on [1,4]); widened by 2 -> min 3 on [-1,6]; + max(0, x-5) -> min 3 on [-1,5]
        assert(st.min_value() == 3);
        assert(st.argmin_interval() == make_pair(-1LL, 5LL));
    }
    const int R = 200, A = 20;  // breakpoints stay in [-A - shifts, A + shifts], far inside the table
    for (int it = 0; it < 3000; ++it) {
        SlopeTrick st;
        vector<long long> f(2 * R + 1, 0);
        auto at = [&](int x) -> long long& { return f[x + R]; };
        int ops = (int)rnd(1, 12);
        for (int o = 0; o < ops; ++o) {
            int type = (int)rnd(0, 3);
            long long a = rnd(-A, A);
            if (type == 0) { st.add_x_minus_a(a); for (int x = -R; x <= R; ++x) at(x) += max(0LL, x - a); }
            if (type == 1) { st.add_a_minus_x(a); for (int x = -R; x <= R; ++x) at(x) += max(0LL, a - x); }
            if (type == 2) { st.add_abs(a); for (int x = -R; x <= R; ++x) at(x) += llabs(x - a); }
            if (type == 3) {
                long long d = rnd(0, 3);
                st.expand_argmin_by(d);
                vector<long long> g(f.size());
                for (int x = -R; x <= R; ++x) {
                    long long best = LLONG_MAX;
                    for (int y = max(-R, (int)(x - d)); y <= min(R, (int)(x + d)); ++y) best = min(best, at(y));
                    g[x + R] = best;
                }
                f = g;
            }
            long long mn = *min_element(f.begin(), f.end());
            int lo = R, hi = -R;
            for (int x = -R; x <= R; ++x)
                if (at(x) == mn) lo = min(lo, x), hi = max(hi, x);
            auto [l, r] = st.argmin_interval();
            if (st.min_value() != mn || max<long long>(l, -R) != lo || min<long long>(r, R) != hi) {
                cerr << "mismatch it=" << it << " op=" << o << '\n';
                return 1;
            }
        }
    }
    cout << "ok\n";
    return 0;
}
