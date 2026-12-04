// Stress test for zero-sum-game.cpp.
// 1. Random small games (m, n <= 4; entries in [-3, 3] for many ties and degenerate pivots, or in [-1000, 1000])
//    against an exact brute force: the row player's LP  max v, sum p = 1, p >= 0, (p^T a)_j >= v  has its
//    optimum at a vertex; enumerate every choice of m tight inequalities and solve in rationals.
// 2. Every result (small and large) must carry its own certificate: p and q are probability vectors and
//    min_j (p^T a)_j >= v - tol, max_i (a q)_i <= v + tol. By weak duality this proves v optimal.
// 3. Fixed games: 1 x 1, 1 x n, m x 1, all entries equal, a saddle point, rock-paper-scissors, identity
//    matrices (value 1/n), random skew-symmetric matrices (value 0), 100 x 100 random games.
#define main template_demo_main
#include "zero-sum-game.cpp"
#undef main

#include <cassert>
#include <random>

using i128 = __int128;
i128 gcd128(i128 a, i128 b) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;
    while (b) { i128 t = a % b; a = b; b = t; }
    return a;
}
struct Q {                                     // exact rational p / q, q > 0
    i128 p = 0, q = 1;
    Q(long long v = 0) : p(v), q(1) {}
    Q(i128 a, i128 b) : p(a), q(b) {
        if (q < 0) p = -p, q = -q;
        i128 g = gcd128(p, q);
        if (g > 1) p /= g, q /= g;
    }
    Q operator+(const Q& o) const { return Q(p * o.q + o.p * q, q * o.q); }
    Q operator-(const Q& o) const { return Q(p * o.q - o.p * q, q * o.q); }
    Q operator*(const Q& o) const { return Q(p * o.p, q * o.q); }
    Q operator/(const Q& o) const { return Q(p * o.q, q * o.p); }
    bool operator<(const Q& o) const { return p * o.q < o.p * q; }
    bool zero() const { return p == 0; }
    ld val() const { return (ld)p / (ld)q; }
};

// Exact value of the game (the row player's maximin), by vertex enumeration.
Q brute_value(const vector<vector<long long>>& a) {
    int m = (int)a.size(), n = (int)a[0].size(), K = m + n;
    bool have = false;
    Q best;
    for (int mask = 0; mask < (1 << K); ++mask) {
        if (__builtin_popcount(mask) != m) continue;
        int N = m + 1;                          // unknowns p_0..p_{m-1}, v
        vector<vector<Q>> M;
        M.push_back(vector<Q>(N + 1, Q(1)));    // sum p = 1
        M[0][m] = Q(0);
        for (int k = 0; k < K; ++k) if (mask >> k & 1) {
            vector<Q> row(N + 1, Q(0));
            if (k < m) row[k] = Q(1);                                   // p_k = 0
            else { for (int i = 0; i < m; ++i) row[i] = Q(a[i][k - m]); row[m] = Q(-1); }   // column tight
            M.push_back(row);
        }
        bool ok = true;
        for (int c = 0; c < N && ok; ++c) {
            int piv = -1;
            for (int r = c; r < N; ++r) if (!M[r][c].zero()) { piv = r; break; }
            if (piv == -1) { ok = false; break; }
            swap(M[c], M[piv]);
            for (int r = 0; r < N; ++r)
                if (r != c && !M[r][c].zero()) {
                    Q f = M[r][c] / M[c][c];
                    for (int t = c; t <= N; ++t) M[r][t] = M[r][t] - f * M[c][t];
                }
        }
        if (!ok) continue;
        vector<Q> x(N);
        for (int r = 0; r < N; ++r) x[r] = M[r][N] / M[r][r];
        for (int i = 0; i < m; ++i) if (x[i] < Q(0)) ok = false;
        for (int j = 0; j < n && ok; ++j) {
            Q s(0);
            for (int i = 0; i < m; ++i) s = s + x[i] * Q(a[i][j]);
            if (s < x[m]) ok = false;
        }
        if (ok && (!have || best < x[m])) best = x[m], have = true;
    }
    assert(have);
    return best;
}

vector<vector<ld>> to_ld(const vector<vector<long long>>& a) {
    vector<vector<ld>> r(a.size());
    for (size_t i = 0; i < a.size(); ++i) r[i].assign(a[i].begin(), a[i].end());
    return r;
}

// Checks the certificate of the minimax theorem; returns the value.
ld check_certificate(const vector<vector<long long>>& a, const GameResult& g) {
    int m = (int)a.size(), n = (int)a[0].size();
    ld scale = 1;
    for (auto& r : a) for (long long v : r) scale = max(scale, (ld)llabs(v));
    ld tol = 1e-9L * scale;
    assert((int)g.p.size() == m && (int)g.q.size() == n);
    ld sp = 0, sq = 0;
    for (ld x : g.p) { assert(x >= -1e-12L); sp += x; }
    for (ld x : g.q) { assert(x >= -1e-12L); sq += x; }
    assert(fabsl(sp - 1) < 1e-9L && fabsl(sq - 1) < 1e-9L);
    for (int j = 0; j < n; ++j) {               // the row player guarantees v against every column
        ld s = 0;
        for (int i = 0; i < m; ++i) s += g.p[i] * a[i][j];
        assert(s >= g.value - tol);
    }
    for (int i = 0; i < m; ++i) {               // the column player concedes at most v against every row
        ld s = 0;
        for (int j = 0; j < n; ++j) s += a[i][j] * g.q[j];
        assert(s <= g.value + tol);
    }
    return g.value;
}

int main() {
    mt19937_64 rng(20261203);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    auto rand_game = [&](int m, int n, long long R) {
        vector<vector<long long>> a(m, vector<long long>(n));
        for (auto& r : a) for (auto& v : r) v = rnd(-R, R);
        return a;
    };
    auto check_exact = [&](const vector<vector<long long>>& a) {
        GameResult g = solve_game(to_ld(a));
        ld v = check_certificate(a, g);
        ld want = brute_value(a).val();
        ld scale = 1;
        for (auto& r : a) for (long long x : r) scale = max(scale, (ld)llabs(x));
        assert(fabsl(v - want) <= 1e-9L * scale);
    };

    // The page's examples.
    {
        vector<vector<long long>> a = {{2, -1, 3}, {-1, 1, -2}};
        GameResult g = solve_game(to_ld(a));
        check_certificate(a, g);
        assert(fabsl(g.value - 1.0L / 7) < 1e-12L);
        assert(fabsl(g.p[0] - 3.0L / 7) < 1e-12L && fabsl(g.q[0]) < 1e-12L && fabsl(g.q[1] - 5.0L / 7) < 1e-12L);
        check_exact({{3, -1}, {-2, 1}});
        check_exact({{0, -1, 2}, {1, 0, -1}, {-2, 1, 0}});
        check_exact({{0, -2, 3}, {3, 0, -4}, {-2, 4, 0}});
    }
    // Degenerate shapes.
    check_exact({{7}});
    check_exact({{-1000}});
    check_exact({{3, -2, 5, 0}});                       // 1 x n: the row player has no choice, v = min = -2
    assert(fabsl(solve_game({{3, -2, 5, 0}}).value + 2) < 1e-12L);
    check_exact({{3}, {-2}, {5}, {0}});                 // m x 1: v = max = 5
    assert(fabsl(solve_game({{3}, {-2}, {5}, {0}}).value - 5) < 1e-12L);
    check_exact({{4, 4, 4}, {4, 4, 4}});                // all equal
    check_exact({{1, 5}, {3, 4}});                      // saddle point at (1, 0): v = 3
    assert(fabsl(solve_game({{1, 5}, {3, 4}}).value - 3) < 1e-12L);
    check_exact({{0, 0}, {0, 0}});
    check_exact({{1000, -1000}, {-1000, 1000}});        // matching pennies at the limits

    // Random small games against the exact brute force.
    for (int it = 0; it < 4000; ++it) {
        int m = (int)rnd(1, 4), n = (int)rnd(1, 4);
        check_exact(rand_game(m, n, it % 4 == 3 ? 1000 : 3));
    }
    // Identity games: value 1/n, uniform strategies.
    for (int n = 1; n <= 60; ++n) {
        vector<vector<long long>> a(n, vector<long long>(n, 0));
        for (int i = 0; i < n; ++i) a[i][i] = 1;
        GameResult g = solve_game(to_ld(a));
        check_certificate(a, g);
        assert(fabsl(g.value - 1.0L / n) < 1e-12L);
    }
    // Skew-symmetric games are fair: value 0.
    for (int it = 0; it < 200; ++it) {
        int n = (int)rnd(1, 30);
        vector<vector<long long>> a(n, vector<long long>(n, 0));
        for (int i = 0; i < n; ++i) for (int j = i + 1; j < n; ++j) { a[i][j] = rnd(-1000, 1000); a[j][i] = -a[i][j]; }
        GameResult g = solve_game(to_ld(a));
        check_certificate(a, g);
        assert(fabsl(g.value) < 1e-9L * 1000);
    }
    // Large random games: the certificate alone proves optimality.
    for (int it = 0; it < 6; ++it) {
        int m = (int)rnd(60, 100), n = (int)rnd(60, 100);
        auto a = rand_game(m, n, 1000);
        check_certificate(a, solve_game(to_ld(a)));
    }
    puts("zero-sum-game: all tests passed");
    return 0;
}
