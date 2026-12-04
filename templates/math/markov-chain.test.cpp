// Stress test: markov-chain.cpp against independent computations (iterating the distribution step by step,
// closed forms for gambler's ruin and the coupon collector, deg(v) / 2m for random walks on graphs).
#define main template_demo_main
#include "markov-chain.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

static mt19937_64 rng(20261204);
static int rnd(int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); }

static bool close(double a, double b, double eps = 1e-8) { return fabs(a - b) <= eps * max(1.0, fabs(b)); }

// A random chain on m states: each row gets 1..3 positive entries (weights 1..4), normalized.
static Matrix random_chain(int m, int extraSelf = 0) {
    Matrix P(m, vector<double>(m, 0.0));
    for (int x = 0; x < m; ++x) {
        int k = rnd(1, 3);
        double total = 0;
        for (int t = 0; t < k; ++t) {
            int y = rnd(0, m - 1);
            double w = rnd(1, 4);
            P[x][y] += w;
            total += w;
        }
        if (extraSelf) P[x][x] += 1, total += 1;
        for (int y = 0; y < m; ++y) P[x][y] /= total;
    }
    return P;
}

// Brute force hitting times: the walk from x with targets made absorbing; E[T] = sum over t of P(T > t).
// Returns +infinity when the mass that never reaches a target stays above 1e-6.
static double brute_hit(const Matrix& P, const vector<bool>& target, int x) {
    int m = (int)P.size();
    if (target[x]) return 0;
    vector<double> p(m, 0.0);
    p[x] = 1;
    double E = 0;
    for (int t = 0; t < 1000000; ++t) {
        double alive = 0;
        for (int y = 0; y < m; ++y)
            if (!target[y]) alive += p[y];
        if (alive < 1e-15) return E;
        E += alive;
        vector<double> nxt(m, 0.0);
        for (int a = 0; a < m; ++a)
            if (!target[a] && p[a] > 0)
                for (int b = 0; b < m; ++b) nxt[b] += p[a] * P[a][b];
        for (int a = 0; a < m; ++a)
            if (target[a]) nxt[a] = 0;  // absorbed mass leaves
        p = nxt;
        if (t == 20000 && alive > 1e-6) return numeric_limits<double>::infinity();
    }
    return numeric_limits<double>::infinity();
}

int main() {
    // 1. The worked example: 10/3, 8/3, 13/3 and 0.
    {
        vector<vector<int>> adj = {{1, 3, 2}, {0, 3}, {0}, {1, 0}};
        Matrix P(4, vector<double>(4, 0.0));
        for (int v = 0; v < 3; ++v)
            for (int w : adj[v]) P[v][w] += 1.0 / adj[v].size();
        P[3][3] = 1;
        vector<double> h = hitting_times(P, {false, false, false, true});
        assert(close(h[0], 10.0 / 3) && close(h[1], 8.0 / 3) && close(h[2], 13.0 / 3) && h[3] == 0);
        // P(T > t) of the walk from 0: 1, 2/3, 1/2, 1/3, 1/4 (the step figures).
        vector<double> p = {1, 0, 0, 0};
        double want[] = {1, 2.0 / 3, 0.5, 1.0 / 3, 0.25};
        for (int t = 0; t < 5; ++t) {
            assert(close(1 - p[3], want[t]));
            p = step_distribution(p, P);
        }
    }
    // 2. solve_linear needs the row swap when the first pivot is 0.
    {
        vector<double> x = solve_linear({{0, 1}, {1, 1}}, {2, 5});
        assert(close(x[0], 3) && close(x[1], 2));
    }
    // 3. Random chains: hitting times (finite and infinite) against the step-by-step walk.
    for (int it = 0; it < 400; ++it) {
        int m = rnd(1, 7);
        Matrix P = random_chain(m, it % 2);
        vector<bool> target(m, false);
        int k = rnd(0, m);
        for (int t = 0; t < k; ++t) target[rnd(0, m - 1)] = true;
        for (int x = 0; x < m; ++x)
            if (target[x]) {
                for (int y = 0; y < m; ++y) P[x][y] = (x == y);
            }
        vector<double> h = hitting_times(P, target);
        for (int x = 0; x < m; ++x) {
            double b = brute_hit(P, target, x);
            if (std::isinf(b)) assert(std::isinf(h[x]));
            else assert(!std::isinf(h[x]) && close(h[x], b, 1e-7));
        }
    }
    // 4. Gambler's ruin on 0..n: fair h(k) = k (n - k), P(win) = k / n; biased with r = q / p.
    for (int n = 1; n <= 30; ++n) {
        for (double p : {0.5, 0.3, 0.6}) {
            int m = n + 1;
            Matrix P(m, vector<double>(m, 0.0));
            P[0][0] = P[n][n] = 1;
            for (int k = 1; k < n; ++k) P[k][k + 1] = p, P[k][k - 1] = 1 - p;
            vector<bool> ends(m, false);
            ends[0] = ends[n] = true;
            vector<double> h = hitting_times(P, ends);
            Matrix B = absorption_probabilities(P, ends);
            double q = 1 - p, r = q / p;
            for (int k = 0; k <= n; ++k) {
                if (p == 0.5) {
                    assert(close(h[k], (double)k * (n - k)));
                    assert(close(B[k][n], (double)k / n));
                } else {
                    double win = (1 - pow(r, k)) / (1 - pow(r, n));
                    assert(close(B[k][n], win));
                    assert(close(h[k], k / (q - p) - n / (q - p) * win, 1e-7));
                }
                assert(close(B[k][0] + B[k][n], 1));
            }
        }
    }
    // 5. Coupon collector as a chain on the number of distinct coupons: h(0) = n H_n.
    for (int n = 1; n <= 60; ++n) {
        Matrix P(n + 1, vector<double>(n + 1, 0.0));
        for (int k = 0; k < n; ++k) P[k][k] = (double)k / n, P[k][k + 1] = 1 - (double)k / n;
        P[n][n] = 1;
        vector<bool> full(n + 1, false);
        full[n] = true;
        double H = 0;
        for (int i = 1; i <= n; ++i) H += 1.0 / i;
        assert(close(hitting_times(P, full)[0], n * H));
    }
    // 6. Random walks on connected graphs: pi(v) = deg(v) / 2m, return time 2m / deg(v).
    for (int it = 0; it < 200; ++it) {
        int n = rnd(2, 9);
        vector<vector<int>> adj(n);
        int edges = 0;
        auto add = [&](int a, int b) { adj[a].push_back(b), adj[b].push_back(a), ++edges; };
        for (int v = 1; v < n; ++v) add(v, rnd(0, v - 1));  // a random tree keeps it connected
        int extra = rnd(0, n);
        for (int t = 0; t < extra; ++t) {
            int a = rnd(0, n - 1), b = rnd(0, n - 1);
            if (a != b) add(a, b);  // parallel edges allowed: deg counts them
        }
        Matrix P(n, vector<double>(n, 0.0));
        for (int v = 0; v < n; ++v)
            for (int w : adj[v]) P[v][w] += 1.0 / adj[v].size();
        vector<double> pi = stationary_distribution(P);
        for (int v = 0; v < n; ++v) assert(close(pi[v], adj[v].size() / (2.0 * edges)));
        int v = rnd(0, n - 1);
        vector<bool> tv(n, false);
        tv[v] = true;
        vector<double> h = hitting_times(P, tv);
        double ret = 1;
        for (int w = 0; w < n; ++w) ret += P[v][w] * h[w];
        assert(close(ret, 2.0 * edges / adj[v].size()));
    }
    // 7. distribution_after (squaring) against walk_steps; a long walk on an aperiodic chain nears pi.
    for (int it = 0; it < 200; ++it) {
        int m = rnd(1, 6);
        Matrix P = random_chain(m, 1);
        vector<double> p(m, 0.0);
        p[rnd(0, m - 1)] = 1;
        long long k = rnd(0, 60);
        vector<double> a = distribution_after(p, P, k), b = walk_steps(p, P, k);
        for (int x = 0; x < m; ++x) assert(fabs(a[x] - b[x]) < 1e-12);
        double total = 0;
        for (double v : a) total += v;
        assert(fabs(total - 1) < 1e-12);
    }
    {
        // Irreducible and aperiodic (self-loops): P^k p -> pi for k = 10^18.
        Matrix P = {{0.5, 0.5, 0}, {0.25, 0.25, 0.5}, {0, 0.5, 0.5}};
        vector<double> pi = stationary_distribution(P);
        vector<double> far = distribution_after({1, 0, 0}, P, 1000000000000000000LL);
        for (int x = 0; x < 3; ++x) assert(fabs(far[x] - pi[x]) < 1e-9);
        assert(close(pi[0], 0.2) && close(pi[1], 0.4) && close(pi[2], 0.4));
    }
    // 8. Absorption probabilities against a long walk (rows of P^T for large T).
    for (int it = 0; it < 200; ++it) {
        int m = rnd(2, 7);
        Matrix P = random_chain(m, 1);
        vector<bool> abs(m, false);
        abs[rnd(0, m - 1)] = true;
        if (rnd(0, 1)) abs[rnd(0, m - 1)] = true;
        for (int a = 0; a < m; ++a)
            if (abs[a])
                for (int y = 0; y < m; ++y) P[a][y] = (a == y);
        Matrix B = absorption_probabilities(P, abs);
        for (int x = 0; x < m; ++x) {
            vector<double> p(m, 0.0);
            p[x] = 1;
            p = distribution_after(p, P, 1LL << 40);
            for (int a = 0; a < m; ++a)
                if (abs[a]) assert(fabs(B[x][a] - p[a]) < 1e-7);
        }
    }
    puts("markov-chain: all tests passed");
    return 0;
}
