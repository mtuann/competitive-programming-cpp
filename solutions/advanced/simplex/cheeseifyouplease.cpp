// Problem: Cheese, If You Please
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/cheeseifyouplease
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/simplex/cheeseifyouplease/
// Model: x_j = pounds of blend j (m variables); cheese i gives the row sum_j (p_ij / 100) x_j <= w_i (n rows);
// maximize sum_j t_j x_j. Every b_i = w_i >= 0, so x = 0 is feasible and phase 1 never runs.
// The simplex code below is templates/advanced/simplex-max-ax-le-b.cpp without its demo.

#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

using ld = long double;
const ld EPS = 1e-9L;

enum class LPStatus { OPTIMAL, INFEASIBLE, UNBOUNDED };

struct LPResult {
    LPStatus status;
    ld value;           // the optimum when OPTIMAL
    vector<ld> x;       // an optimal x when OPTIMAL
};

struct Simplex {
    int m, n;
    vector<int> B, N;        // B[i]: variable basic in row i; N[j]: variable nonbasic in column j
    vector<vector<ld>> D;    // row i: x_B[i] = D[i][n+1] - sum_j D[i][j] x_N[j]; row m: objective; row m+1: phase 1

    Simplex(const vector<vector<ld>>& A, const vector<ld>& b, const vector<ld>& c)
        : m((int)b.size()), n((int)c.size()), B(m), N(n + 1), D(m + 2, vector<ld>(n + 2, 0)) {
        for (int i = 0; i < m; ++i) {
            for (int j = 0; j < n; ++j) D[i][j] = A[i][j];
            D[i][n] = -1;                     // column n: the artificial variable x0
            D[i][n + 1] = b[i];
            B[i] = n + i;                     // the slack of row i starts basic
        }
        for (int j = 0; j < n; ++j) { N[j] = j; D[m][j] = -c[j]; }
        N[n] = -1;
        D[m + 1][n] = 1;                      // phase 1 objective: maximize -x0
    }

    void pivot(int r, int s) {                // x_N[s] enters, x_B[r] leaves
        ld inv = 1 / D[r][s];
        for (int i = 0; i < m + 2; ++i)
            if (i != r && fabsl(D[i][s]) > EPS) {
                ld f = D[i][s] * inv;
                for (int j = 0; j < n + 2; ++j) D[i][j] -= D[r][j] * f;
                D[i][s] = -f;
            }
        for (int j = 0; j < n + 2; ++j) if (j != s) D[r][j] *= inv;
        D[r][s] = inv;
        swap(B[r], N[s]);
    }

    // Runs the simplex method on objective row `obj`; returns false when it is unbounded.
    bool run(int obj) {
        while (true) {
            int s = -1;                       // entering column: Bland, smallest variable index
            for (int j = 0; j <= n; ++j)
                if (N[j] != -1 || obj == m + 1)
                    if (D[obj][j] < -EPS && (s == -1 || N[j] < N[s])) s = j;
            if (s == -1) return true;         // no improving column: optimal
            int r = -1;                       // leaving row: minimum ratio, ties by smallest index
            for (int i = 0; i < m; ++i) {
                if (D[i][s] <= EPS) continue;
                if (r == -1) { r = i; continue; }
                ld lhs = D[i][n + 1] / D[i][s], best = D[r][n + 1] / D[r][s];
                if (lhs < best - EPS || (lhs < best + EPS && B[i] < B[r])) r = i;
            }
            if (r == -1) return false;        // the entering variable can grow forever
            pivot(r, s);
        }
    }

    LPResult solve() {
        int r = 0;
        for (int i = 1; i < m; ++i) if (D[i][n + 1] < D[r][n + 1]) r = i;
        if (m > 0 && D[r][n + 1] < -EPS) {    // x = 0 is infeasible: phase 1
            pivot(r, n);                      // x0 enters on the most negative row: every b_i >= 0
            if (!run(m + 1) || D[m + 1][n + 1] < -EPS) return {LPStatus::INFEASIBLE, 0, {}};
            for (int i = 0; i < m; ++i)
                if (B[i] == -1) {             // x0 still basic (at 0): pivot it out if possible
                    int s = -1;
                    for (int j = 0; j <= n; ++j)
                        if (s == -1 || fabsl(D[i][j]) > fabsl(D[i][s])) s = j;
                    if (s != -1 && fabsl(D[i][s]) > EPS) pivot(i, s);
                }
        }
        if (!run(m)) return {LPStatus::UNBOUNDED, 0, {}};
        vector<ld> x(n, 0);
        for (int i = 0; i < m; ++i) if (B[i] >= 0 && B[i] < n) x[B[i]] = D[i][n + 1];
        return {LPStatus::OPTIMAL, D[m][n + 1], x};
    }
};

LPResult solve_lp(const vector<vector<ld>>& A, const vector<ld>& b, const vector<ld>& c) {
    return Simplex(A, b, c).solve();
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<ld> w(n);
    for (auto& v : w) { double t; scanf("%lf", &t); v = t; }
    vector<vector<ld>> A(n, vector<ld>(m));
    vector<ld> profit(m);
    for (int j = 0; j < m; ++j) {
        for (int i = 0; i < n; ++i) { double p; scanf("%lf", &p); A[i][j] = (ld)p / 100; }
        double t; scanf("%lf", &t); profit[j] = t;
    }
    LPResult r = solve_lp(A, w, profit);
    ld ans = r.status == LPStatus::OPTIMAL ? r.value : 0;
    if (ans < 0) ans = 0;                     // -0.00 guard: the optimum is never negative (x = 0 is feasible)
    printf("%.2Lf\n", ans);
}
