// Stress test for metric-tsp-k-center.cpp on small random metrics (Euclidean points with integer coordinates, and
// shortest-path closures of random weighted graphs, which are metrics but not Euclidean):
//  1. mst_doubling_tour returns a permutation starting at 0; MST <= OPT (Held-Karp bitmask DP) and
//     tour <= 2 MST <= 2 OPT;
//  2. two_opt keeps a permutation and never makes the tour longer;
//  3. k_center_greedy: radius <= 2 OPT_k (brute force over all k-subsets of vertices), centers distinct, the
//     radius is the true largest nearest-center distance;
//  4. the tight k-center example on a line (-1, 0, 1, k = 1): greedy from -1 gives radius 2 = 2 OPT.
#define main template_demo_main
#include "metric-tsp-k-center.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261203);
int rnd(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

double held_karp(int n, const vector<vector<double>>& d) {
    if (n == 1) return 0;
    const double INF = 1e18;
    vector<vector<double>> f(1 << n, vector<double>(n, INF));
    f[1][0] = 0;
    for (int m = 1; m < (1 << n); ++m)
        if (m & 1)
            for (int v = 0; v < n; ++v)
                if (f[m][v] < INF)
                    for (int w = 0; w < n; ++w)
                        if (!(m >> w & 1)) f[m | 1 << w][w] = min(f[m | 1 << w][w], f[m][v] + d[v][w]);
    double best = INF;
    for (int v = 0; v < n; ++v) best = min(best, f[(1 << n) - 1][v] + d[v][0]);
    return best;
}

double mst_weight(int n, const vector<vector<double>>& d) {
    vector<double> key(n, 1e18);
    vector<bool> in(n);
    key[0] = 0;
    double s = 0;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!in[i] && (v < 0 || key[i] < key[v])) v = i;
        in[v] = true, s += key[v];
        for (int i = 0; i < n; ++i) key[i] = min(key[i], d[v][i]);
    }
    return s;
}

bool is_perm(const vector<int>& t, int n) {
    vector<int> c(n);
    for (int v : t) {
        if (v < 0 || v >= n || c[v]++) return false;
    }
    return (int)t.size() == n;
}

int main() {
    const double EPS = 1e-7;
    for (int it = 0; it < 4000; ++it) {
        int n = rnd(1, 10);
        vector<vector<double>> d(n, vector<double>(n));
        if (it % 2 == 0) {   // Euclidean, small integer grid (ties, collinear, duplicates)
            int r = rnd(1, 6);
            vector<int> x(n), y(n);
            for (int i = 0; i < n; ++i) x[i] = rnd(-r, r), y[i] = rnd(-r, r);
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < n; ++j) d[i][j] = hypot(x[i] - x[j], y[i] - y[j]);
        } else {             // graph metric: random weights, then Floyd-Warshall closure
            for (int i = 0; i < n; ++i)
                for (int j = 0; j < i; ++j) d[i][j] = d[j][i] = rnd(1, 20);
            for (int k = 0; k < n; ++k)
                for (int i = 0; i < n; ++i)
                    for (int j = 0; j < n; ++j) d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
        }
        auto dist = [&](int i, int j) { return d[i][j]; };
        vector<int> t = mst_doubling_tour(n, dist);
        assert(is_perm(t, n) && t[0] == 0);
        double L = tour_length(t, dist), M = mst_weight(n, d), opt = held_karp(n, d);
        assert(M <= opt + EPS && L <= 2 * M + EPS && L >= opt - EPS);
        vector<int> t2 = t;
        two_opt(t2, dist);
        assert(is_perm(t2, n) && tour_length(t2, dist) <= L + EPS && tour_length(t2, dist) >= opt - EPS);
        for (int k = 1; k <= n; ++k) {
            auto [centers, radius] = k_center_greedy(n, k, dist);
            vector<bool> seen(n);
            double real = 0;
            for (int c : centers) assert(!seen[c]), seen[c] = true;
            for (int i = 0; i < n; ++i) {
                double nd = 1e18;
                for (int c : centers) nd = min(nd, d[c][i]);
                real = max(real, nd);
            }
            assert((int)centers.size() == k && fabs(real - radius) < EPS);
            double best = 1e18;
            for (int m = 0; m < (1 << n); ++m)
                if (__builtin_popcount(m) == k) {
                    double r = 0;
                    for (int i = 0; i < n; ++i) {
                        double nd = 1e18;
                        for (int c = 0; c < n; ++c)
                            if (m >> c & 1) nd = min(nd, d[c][i]);
                        r = max(r, nd);
                    }
                    best = min(best, r);
                }
            assert(radius <= 2 * best + EPS);
        }
    }
    {
        double xs[3] = {-1, 0, 1};
        auto dist = [&](int i, int j) { return fabs(xs[i] - xs[j]); };
        auto [c, r] = k_center_greedy(3, 1, dist);
        assert(c[0] == 0 && r == 2);
    }
    puts("metric-tsp-k-center: all tests passed");
    return 0;
}
