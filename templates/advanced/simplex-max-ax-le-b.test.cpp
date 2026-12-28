// Stress test for simplex-max-ax-le-b.cpp: random small LPs (n <= 4 variables, m <= 5 rows, small integers,
// many zero right-hand sides for degeneracy, negative b for phase 1) against an exact brute force that
// enumerates every vertex in rational arithmetic; plus fixed cases: Chvatal's cycling example, Klee-Minty
// cubes, redundant and duplicated rows, equalities written as two rows, m = 0, and the UOJ 179 samples.
#define main template_demo_main
#include "simplex-max-ax-le-b.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cstdlib>
#include <random>

using i128 = __int128;
i128 gcd128(i128 a, i128 b) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;
    while (b) { i128 t = a % b; a = b; b = t; }
    return a;
}
struct Q {                                     // exact rational num / den, den > 0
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
    bool operator<=(const Q& o) const { return p * o.q <= o.p * q; }
    bool zero() const { return p == 0; }
    ld val() const { return (ld)p / (ld)q; }
};

// max c.x over {Ax <= b, x >= 0, x_j <= K}: every vertex is n tight rows of the (m + 2n)-row system.
// Returns false when the region is empty.
bool vertex_max(const vector<vector<long long>>& A, const vector<long long>& b, const vector<long long>& c,
                long long K, Q& best) {
    int m = (int)A.size(), n = (int)c.size();
    vector<vector<Q>> R;
    vector<Q> rhs;
    for (int i = 0; i < m; ++i) { vector<Q> row; for (long long v : A[i]) row.push_back(Q(v)); R.push_back(row); rhs.push_back(Q(b[i])); }
    for (int j = 0; j < n; ++j) { vector<Q> row(n, Q(0)); row[j] = Q(-1); R.push_back(row); rhs.push_back(Q(0)); }
    for (int j = 0; j < n; ++j) { vector<Q> row(n, Q(0)); row[j] = Q(1); R.push_back(row); rhs.push_back(Q(K)); }
    int rows = (int)R.size();
    bool found = false;
    vector<int> pick(rows, 0);
    fill(pick.end() - n, pick.end(), 1);
    do {
        vector<vector<Q>> M;
        for (int i = 0; i < rows; ++i) if (pick[i]) { vector<Q> row = R[i]; row.push_back(rhs[i]); M.push_back(row); }
        bool singular = false;
        for (int col = 0; col < n && !singular; ++col) {
            int piv = -1;
            for (int i = col; i < n; ++i) if (!M[i][col].zero()) { piv = i; break; }
            if (piv == -1) { singular = true; break; }
            swap(M[col], M[piv]);
            for (int i = 0; i < n; ++i)
                if (i != col && !M[i][col].zero()) {
                    Q f = M[i][col] / M[col][col];
                    for (int k = col; k <= n; ++k) M[i][k] = M[i][k] - f * M[col][k];
                }
        }
        if (singular) continue;
        vector<Q> x(n);
        for (int j = 0; j < n; ++j) x[j] = M[j][n] / M[j][j];
        bool ok = true;
        for (int i = 0; i < rows && ok; ++i) {
            Q s(0);
            for (int j = 0; j < n; ++j) s = s + R[i][j] * x[j];
            if (rhs[i] < s) ok = false;
        }
        if (!ok) continue;
        Q v(0);
        for (int j = 0; j < n; ++j) v = v + Q(c[j]) * x[j];
        if (!found || best < v) best = v, found = true;
    } while (next_permutation(pick.begin(), pick.end()));
    return found;
}

// Exact status and value. Integers below 10 in absolute value, n <= 4: vertices of the LP have coordinates
// below 4! * 10^4 (Cramer, Hadamard), so the boxes K = 10^6 and 2 * 10^6 contain every vertex.
LPStatus brute(const vector<vector<long long>>& A, const vector<long long>& b, const vector<long long>& c, Q& value) {
    Q v1, v2;
    if (!vertex_max(A, b, c, 1000000, v1)) return LPStatus::INFEASIBLE;
    vertex_max(A, b, c, 2000000, v2);
    if (v1 < v2) return LPStatus::UNBOUNDED;
    value = v1;
    return LPStatus::OPTIMAL;
}

void check(const vector<vector<long long>>& A, const vector<long long>& b, const vector<long long>& c) {
    vector<vector<ld>> Ad(A.size());
    for (size_t i = 0; i < A.size(); ++i) for (long long v : A[i]) Ad[i].push_back((ld)v);
    vector<ld> bd(b.begin(), b.end()), cd(c.begin(), c.end());
    LPResult r = solve_lp(Ad, bd, cd);
    Q want;
    LPStatus st = brute(A, b, c, want);
    if (r.status != st) {
        fprintf(stderr, "status mismatch: got %d want %d (n=%zu m=%zu)\n", (int)r.status, (int)st, c.size(), A.size());
        exit(1);
    }
    if (st != LPStatus::OPTIMAL) return;
    ld w = want.val();
    assert(fabsl(r.value - w) <= 1e-6L * max((ld)1, fabsl(w)));
    ld obj = 0;
    for (size_t j = 0; j < c.size(); ++j) { assert(r.x[j] >= -1e-7L); obj += cd[j] * r.x[j]; }
    assert(fabsl(obj - r.value) <= 1e-6L * max((ld)1, fabsl(w)));
    for (size_t i = 0; i < A.size(); ++i) {
        ld s = 0;
        for (size_t j = 0; j < c.size(); ++j) s += Ad[i][j] * r.x[j];
        assert(s <= bd[i] + 1e-6L);
    }
}

int main() {
    mt19937_64 rng(20261203);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // Chvatal (Linear Programming, 1983, ch. 3): the largest-coefficient rule cycles here; Bland must stop at 1.
    {
        vector<vector<ld>> A = {{0.5L, -5.5L, -2.5L, 9}, {0.5L, -1.5L, -0.5L, 1}, {1, 0, 0, 0}};
        LPResult r = solve_lp(A, {0, 0, 1}, {10, -57, -9, -24});
        assert(r.status == LPStatus::OPTIMAL && fabsl(r.value - 1) < 1e-9L);
    }
    // Breaking ratio ties by the first row instead of the smallest basic variable cycles here (7 degenerate pivots).
    assert(solve_lp({{-4, 0, -2, 4, -2}, {1, -1, 1, 2, -2}}, {0, 0}, {1, -4, 3, -1, -3}).status == LPStatus::UNBOUNDED);
    // Klee-Minty cubes: max sum 2^(n-j) x_j, 2 sum_{j<i} 2^(i-j) x_j + x_i <= 5^i; optimum 5^n.
    for (int n = 1; n <= 8; ++n) {
        vector<vector<ld>> A(n, vector<ld>(n, 0));
        vector<ld> b(n), c(n);
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < i; ++j) A[i][j] = 2 * powl(2, i - j);
            A[i][i] = 1;
            b[i] = powl(5, i + 1);
            c[i] = powl(2, n - 1 - i);
        }
        LPResult r = solve_lp(A, b, c);
        assert(r.status == LPStatus::OPTIMAL && fabsl(r.value - powl(5, n)) < 1e-6L);
    }
    // UOJ 179 samples (statuses and optima).
    check({{2, 1}, {-1, 2}}, {6, 3}, {1, 1});                     // 4.2
    check({{1, 1}, {-1, -2}}, {4, -2}, {1, -1});                  // 4
    check({{-2, 1, 0}, {1, 1, 0}, {1, -2, 0}}, {-4, 4, -4}, {0, 0, 1});   // Infeasible
    check({{1, 0}}, {1}, {0, 1});                                 // Unbounded
    // m = 0, zero objective, duplicated rows, an equality as two rows, a redundant row with x0 left basic.
    check({}, {}, {0, 0});
    check({}, {}, {1, -1});
    check({{1, 1}, {1, 1}, {-1, -1}}, {3, 3, -3}, {2, 1});
    check({{1, 2}, {-1, -2}, {1, 0}}, {4, -4, 3}, {1, 1});
    check({{1, 1}, {-1, -1}, {2, 2}, {-2, -2}}, {2, -2, 4, -4}, {1, 0});
    check({{-1, 0}, {0, -1}, {1, 1}}, {-1, -1, 2}, {1, 1});      // the only feasible point is (1, 1)

    for (int it = 0; it < 6000; ++it) {
        int n = (int)rnd(1, 4), m = (int)rnd(0, 5);
        int range = it % 3 == 0 ? 2 : 4;
        vector<vector<long long>> A(m, vector<long long>(n));
        vector<long long> b(m), c(n);
        for (auto& row : A) for (auto& v : row) v = rnd(-range, range);
        for (auto& v : b) {
            long long k = rnd(0, 9);
            v = k < 3 ? 0 : (it % 2 ? rnd(-6, 9) : rnd(0, 9));   // zeros: degenerate vertices
        }
        for (auto& v : c) v = rnd(-range, range);
        check(A, b, c);
    }
    puts("simplex: all tests passed");
}
