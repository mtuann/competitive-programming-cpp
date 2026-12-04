// Stress test for gradient-descent.cpp: checks every theorem of the page on random instances.
//  1. Convex quadratics f(x) = 1/2 x^T A x - b^T x with known eigenvalues in [mu, L] (A = Q^T diag Q, Q random
//     orthogonal, d = 1..4, mu = 0 allowed), step 1/L: f(x_k) never increases; f(x_k) - f* <= L |x0 - x*|^2 / (2k);
//     if mu > 0, |x_k - x*|^2 <= (1 - mu/L)^k |x0 - x*|^2 (k = 1..300).
//  2. The same quadratics with step 2.2 / L: the distance to x* grows (divergence above 2/L).
//  3. Nonconvex f(x) = x^2/20 + sin x (L = 1.1, f >= -1): min_{i<k} f'(x_i)^2 <= 2L (f(x0) + 1) / k; and a start
//     from which gradient descent stops at a local minimum that is not the global one.
//  4. minimax_center against the exact smallest enclosing ball (brute force over all subsets of <= d+1 points,
//     d = 2 and 3, n <= 8, small integer coordinates with duplicates and collinear points):
//     |c_k - c*|^2 <= r*^2 / k and max_dist(c_k) <= (1 + 1/sqrt(k)) r* for k = 1..200.
#define main template_demo_main
#include "gradient-descent.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

mt19937_64 trng(20261203);
double urand(double lo, double hi) { return lo + (hi - lo) * (double)(trng() >> 11) / 9007199254740992.0; }
int irand(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

double dot(const Vec& a, const Vec& b) {
    double s = 0;
    for (size_t i = 0; i < a.size(); ++i) s += a[i] * b[i];
    return s;
}

// Random orthogonal matrix (rows) by Gram-Schmidt.
vector<Vec> random_orthogonal(int d) {
    vector<Vec> q;
    while ((int)q.size() < d) {
        Vec v(d);
        for (double& x : v) x = urand(-1, 1);
        for (const Vec& u : q) {
            double p = dot(v, u);
            for (int i = 0; i < d; ++i) v[i] -= p * u[i];
        }
        double nv = sqrt(dot(v, v));
        if (nv < 1e-3) continue;
        for (double& x : v) x /= nv;
        q.push_back(v);
    }
    return q;
}

void test_quadratics() {
    for (int trial = 0; trial < 600; ++trial) {
        int d = irand(1, 4);
        double L = urand(0.5, 20);
        bool strong = trial % 3 != 0;
        Vec lam(d);
        for (int i = 0; i < d; ++i) lam[i] = urand(strong ? 0.05 * L : 0.0, L);
        lam[0] = L;
        if (!strong && d > 1) lam[1] = 0;  // convex, not strongly convex: many minimizers
        double mu = *min_element(lam.begin(), lam.end());
        auto Q = random_orthogonal(d);
        vector<Vec> A(d, Vec(d, 0));
        for (int i = 0; i < d; ++i)
            for (int j = 0; j < d; ++j)
                for (int t = 0; t < d; ++t) A[i][j] += Q[t][i] * lam[t] * Q[t][j];
        Vec xs(d), x0(d);
        for (int i = 0; i < d; ++i) xs[i] = urand(-5, 5), x0[i] = urand(-5, 5);
        Vec b(d, 0);
        for (int i = 0; i < d; ++i)
            for (int j = 0; j < d; ++j) b[i] += A[i][j] * xs[j];
        auto Ax = [&](const Vec& x) {
            Vec r(d, 0);
            for (int i = 0; i < d; ++i)
                for (int j = 0; j < d; ++j) r[i] += A[i][j] * x[j];
            return r;
        };
        auto f = [&](const Vec& x) { return 0.5 * dot(x, Ax(x)) - dot(b, x); };
        auto grad = [&](const Vec& x) {
            Vec g = Ax(x);
            for (int i = 0; i < d; ++i) g[i] -= b[i];
            return g;
        };
        double fstar = f(xs), R2 = dist(x0, xs) * dist(x0, xs);
        Vec x = x0;
        double prev = f(x);
        for (int k = 1; k <= 300; ++k) {
            x = gradient_descent(grad, x, 1.0 / L, 1);
            double fk = f(x);
            assert(fk <= prev + 1e-9);
            prev = fk;
            assert(fk - fstar <= L * R2 / (2.0 * k) + 1e-9);
            if (mu > 0) {
                double e2 = dist(x, xs) * dist(x, xs);
                assert(e2 <= pow(1 - mu / L, k) * R2 * (1 + 1e-9) + 1e-12);
            }
        }
        // whole run at once gives the same point as one step at a time
        Vec y = gradient_descent(grad, x0, 1.0 / L, 300);
        assert(dist(x, y) <= 1e-9 * (1 + dist(y, xs)));
        // a step above 2/L diverges along the top eigenvector
        Vec z = gradient_descent(grad, x0, 2.2 / L, 60);
        double c0 = dot(Vec(Q[0]), Vec(x0)) - dot(Q[0], xs);
        if (fabs(c0) > 1e-3) assert(dist(z, xs) > dist(x0, xs));
    }
}

void test_nonconvex() {
    auto f = [](double x) { return x * x / 20 + sin(x); };
    auto fp = [](double x) { return x / 10 + cos(x); };
    const double L = 1.1, finf = -1;
    for (int trial = 0; trial < 300; ++trial) {
        double x0 = urand(-30, 30);
        Vec x{x0};
        double best = 1e300;
        for (int k = 1; k <= 400; ++k) {
            best = min(best, fp(x[0]) * fp(x[0]));
            assert(best <= 2 * L * (f(x0) - finf) / k + 1e-12);
            x = gradient_descent([&](const Vec& v) { return Vec{fp(v[0])}; }, x, 1 / L, 1);
        }
    }
    // from x0 = 8 the iterates settle at the local minimum near 4.27 (f about 0.008); the global minimum is near
    // -1.43 (f about -0.888): a stationary point, not the optimum.
    Vec x = gradient_descent([&](const Vec& v) { return Vec{fp(v[0])}; }, Vec{8.0}, 1 / L, 2000);
    assert(fabs(fp(x[0])) < 1e-9 && x[0] > 4.2 && x[0] < 4.3 && f(x[0]) > 0);
    Vec g = gradient_descent([&](const Vec& v) { return Vec{fp(v[0])}; }, Vec{0.0}, 1 / L, 2000);
    assert(fabs(fp(g[0])) < 1e-9 && f(g[0]) < -0.8);
}

// Smallest enclosing ball by brute force: the circumcenter (in the affine hull) of every subset of <= d+1 points.
pair<Vec, double> exact_ball(const vector<Vec>& p) {
    int n = p.size(), d = p[0].size();
    Vec bestc = p[0];
    double bestr = 1e300;
    auto consider = [&](const Vec& c) {
        double r = max_dist(p, c);
        if (r < bestr) bestr = r, bestc = c;
    };
    vector<int> idx;
    auto solve = [&]() {  // circumcenter of p[idx] within its affine hull
        int m = idx.size();
        const Vec& o = p[idx[0]];
        vector<Vec> u(m - 1, Vec(d));
        for (int i = 1; i < m; ++i)
            for (int j = 0; j < d; ++j) u[i - 1][j] = p[idx[i]][j] - o[j];
        int k = m - 1;
        vector<Vec> M(k, Vec(k + 1));
        for (int i = 0; i < k; ++i) {
            for (int j = 0; j < k; ++j) M[i][j] = dot(u[i], u[j]);
            M[i][k] = dot(u[i], u[i]) / 2;
        }
        for (int c = 0; c < k; ++c) {
            int piv = c;
            for (int r = c; r < k; ++r)
                if (fabs(M[r][c]) > fabs(M[piv][c])) piv = r;
            if (fabs(M[piv][c]) < 1e-9) return;  // degenerate subset
            swap(M[piv], M[c]);
            for (int r = 0; r < k; ++r)
                if (r != c) {
                    double t = M[r][c] / M[c][c];
                    for (int j = c; j <= k; ++j) M[r][j] -= t * M[c][j];
                }
        }
        Vec c = o;
        for (int i = 0; i < k; ++i)
            for (int j = 0; j < d; ++j) c[j] += M[i][k] / M[i][i] * u[i][j];
        consider(c);
    };
    for (int mask = 1; mask < (1 << n); ++mask) {
        if (__builtin_popcount(mask) > d + 1) continue;
        idx.clear();
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) idx.push_back(i);
        solve();
    }
    return {bestc, bestr};
}

void test_minimax() {
    for (int trial = 0; trial < 1500; ++trial) {
        int d = irand(2, 3), n = irand(1, 8), R = irand(1, 6);
        vector<Vec> p(n, Vec(d));
        for (auto& q : p)
            for (double& v : q) v = irand(-R, R);
        if (trial % 5 == 0)  // collinear points
            for (int i = 0; i < n; ++i) {
                int t = irand(-R, R);
                for (int j = 0; j < d; ++j) p[i][j] = t * (j + 1);
            }
        auto [cs, rs] = exact_ball(p);
        for (int k = 1; k <= 200; ++k) {
            Vec c = minimax_center(p, k);
            double dk = dist(c, cs);
            assert(dk * dk <= rs * rs / k * (1 + 1e-7) + 1e-9);
            assert(max_dist(p, c) <= (1 + 1 / sqrt((double)k)) * rs + 1e-7);
        }
    }
}

int main() {
    test_quadratics();
    test_nonconvex();
    test_minimax();
    // the template's own demo numbers: 5 points, the ball is centered at the origin with radius 5
    vector<Vec> s = {{5, 0, 0}, {-5, 0, 0}, {0, 3, 4}, {4, -3, 0}, {2, 2, -2}};
    assert(fabs(exact_ball(s).second - 5) < 1e-9);
    assert(max_dist(s, minimax_center(s, 10000)) <= 5 * (1 + 0.01));
    puts("gradient-descent: all tests passed");
    return 0;
}
