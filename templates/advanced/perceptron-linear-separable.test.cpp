// Stress test for perceptron-linear-separable.cpp.
//  1. Random separable data (d = 1..4, |x| <= 20, an integer (u, c) with |u_j|, |c| <= 3 and y (u . x + c) >= 1):
//     training stops; every training point ends strictly on its side; updates <= |(u, c)|^2 * R^2 with
//     R^2 = max |(x, 1)|^2 (Novikoff with gamma = 1 / |(u, c)|); and the bound with the real margin of (u, c).
//  2. Training again from the trained model makes no update (the stopping pass is clean).
//  3. XOR in the plane (not separable): train_perceptron returns false after exactly max_updates updates.
//  4. The tie rules: on a point with score 0, predict gives +1 and training counts it as a mistake.
//  5. The page's worked example: 5 updates in 3 passes, final w = (-4, 3), b = 1.
#define main template_demo_main
#include "perceptron-linear-separable.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <random>

mt19937_64 trng(20261203);
ll irand(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    ll max_seen = 0;
    for (int trial = 0; trial < 20000; ++trial) {
        int d = irand(1, 4), n = irand(1, trial % 10 == 0 ? 200 : 12);
        int C = trial % 3 == 0 ? 20 : 4;
        vector<ll> u(d);
        ll c;
        do {
            for (ll& v : u) v = irand(-3, 3);
            c = irand(-3, 3);
        } while (c == 0 && all_of(u.begin(), u.end(), [](ll v) { return v == 0; }));
        vector<vector<ll>> xs;
        vector<int> ys;
        while ((int)xs.size() < n) {
            vector<ll> x(d);
            for (ll& v : x) v = irand(-C, C);
            ll s = c;
            for (int j = 0; j < d; ++j) s += u[j] * x[j];
            if (s == 0) continue;
            xs.push_back(x);
            ys.push_back(s > 0 ? 1 : -1);
        }
        ll R2 = 0, U2 = c * c;
        double gamma = 1e18;
        for (ll v : u) U2 += v * v;
        for (int i = 0; i < n; ++i) {
            ll r = 1, s = c;
            for (int j = 0; j < d; ++j) r += xs[i][j] * xs[i][j], s += u[j] * xs[i][j];
            R2 = max(R2, r);
            gamma = min(gamma, ys[i] * s / sqrt((double)U2));
        }
        Perceptron m(d);
        assert(train_perceptron(xs, ys, m, 100000000));
        for (int i = 0; i < n; ++i) assert(ys[i] * m.score(xs[i]) > 0);
        assert(m.updates <= U2 * R2);
        assert(m.updates <= R2 / (gamma * gamma) + 1e-6);
        assert(m.passes <= m.updates + 1);
        max_seen = max(max_seen, m.updates);
        ll before = m.updates;
        assert(train_perceptron(xs, ys, m, 100000000) && m.updates == before);
    }
    // XOR is not separable
    vector<vector<ll>> xs = {{0, 0}, {1, 1}, {0, 1}, {1, 0}};
    vector<int> ys = {1, 1, -1, -1};
    Perceptron x(2);
    assert(!train_perceptron(xs, ys, x, 1000) && x.updates == 1000);
    // ties
    Perceptron z(2);
    assert(z.predict({5, -7}) == 1);
    assert(train_perceptron({{0, 0}}, {-1}, z, 10) && z.updates == 1 && z.b == -1);
    // worked example of the page: positives (1, 2), (-2, -1), (-5, 4); negatives (2, 1), (4, -2), (-1, -4)
    Perceptron w(2);
    assert(train_perceptron({{1, 2}, {-2, -1}, {-5, 4}, {2, 1}, {4, -2}, {-1, -4}}, {1, 1, 1, -1, -1, -1}, w, 1000));
    assert(w.updates == 5 && w.passes == 3 && w.w[0] == -4 && w.w[1] == 3 && w.b == 1);
    printf("perceptron: all tests passed (largest update count %lld)\n", max_seen);
    return 0;
}
