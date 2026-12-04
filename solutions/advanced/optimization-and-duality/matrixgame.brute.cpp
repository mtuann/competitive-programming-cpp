// Brute force for Matrix Game: the exact value of the game in rational arithmetic (only the value is printed;
// the checker verifies the strategies). The row player's LP  max v, sum p = 1, p >= 0, sum_i p_i a_ij >= v
// for every column j  has its optimum at a vertex: choose which m of the m + n inequalities are tight, solve
// the (m + 1) x (m + 1) system exactly, keep the feasible solutions, take the largest v.
// C(m + n, m) systems: for m + n <= 14 (the small and edge tests).
#include <cassert>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;
using i128 = __int128;

i128 gcd128(i128 a, i128 b) {
    if (a < 0) a = -a;
    if (b < 0) b = -b;
    while (b) { i128 t = a % b; a = b; b = t; }
    return a;
}
struct Q {
    i128 p = 0, q = 1;
    Q(long long v = 0) : p(v), q(1) {}
    Q(i128 a, i128 b) : p(a), q(b) {
        if (q < 0) p = -p, q = -q;
        i128 g = gcd128(p, q);
        if (g > 1) p /= g, q /= g;
    }
    Q operator-(const Q& o) const { return Q(p * o.q - o.p * q, q * o.q); }
    Q operator+(const Q& o) const { return Q(p * o.q + o.p * q, q * o.q); }
    Q operator*(const Q& o) const { return Q(p * o.p, q * o.q); }
    Q operator/(const Q& o) const { return Q(p * o.q, q * o.p); }
    bool operator<(const Q& o) const { return p * o.q < o.p * q; }
    bool zero() const { return p == 0; }
};

int main() {
    int m, n;
    if (scanf("%d %d", &m, &n) != 2) return 0;
    vector<vector<long long>> a(m, vector<long long>(n));
    for (auto& r : a) for (auto& v : r) scanf("%lld", &v);
    int K = m + n, N = m + 1;
    bool have = false;
    Q best;
    vector<int> pick;
    // iterate over all m-subsets of the K inequalities
    vector<int> idx(m);
    for (int i = 0; i < m; ++i) idx[i] = i;
    while (true) {
        vector<vector<Q>> M(N, vector<Q>(N + 1, Q(0)));
        for (int i = 0; i < m; ++i) M[0][i] = Q(1);
        M[0][N] = Q(1);                                  // sum p = 1
        for (int t = 0; t < m; ++t) {
            int k = idx[t];
            if (k < m) M[t + 1][k] = Q(1);               // p_k = 0
            else {                                        // column k - m is tight: sum_i p_i a_ij - v = 0
                for (int i = 0; i < m; ++i) M[t + 1][i] = Q(a[i][k - m]);
                M[t + 1][m] = Q(-1);
            }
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
        if (ok) {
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
        int t = m - 1;                                    // next combination
        while (t >= 0 && idx[t] == K - m + t) --t;
        if (t < 0) break;
        ++idx[t];
        for (int u = t + 1; u < m; ++u) idx[u] = idx[u - 1] + 1;
    }
    assert(have);
    printf("%.12Lf\n", (long double)best.p / (long double)best.q);
    return 0;
}
