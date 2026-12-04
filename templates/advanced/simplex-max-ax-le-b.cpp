// Template: dense tableau simplex for  maximize c^T x  subject to  Ax <= b, x >= 0.
// Signal: one small continuous LP (linear objective, linear constraints, real-valued variables).
// Assumes: 0-based vectors: A is m x n (row i = constraint i), b has m entries, c has n entries, the answer
//   x[0..n-1]; every constraint already in the form a_i^T x <= b_i (see the topic page to convert >=, =,
//   free variables); long double arithmetic with EPS = 1e-9 (inputs of moderate size, |entries| up to ~1e6).
// Exposes: LPResult solve_lp(A, b, c) -> status OPTIMAL / INFEASIBLE / UNBOUNDED, value, x.
// Pivot rule: Bland's rule. Entering: the nonbasic variable with the smallest index whose reduced cost is
//   < -EPS. Leaving: the minimum ratio b_i / a_is over rows with a_is > EPS; ratios within EPS of the minimum
//   are ties, broken by the smallest basic-variable index. Bland's rule never cycles.
// Phase 1 (only when some b_i < 0): one artificial variable x0 (index -1) is subtracted from every row;
//   maximize -x0; the LP is feasible iff that optimum is 0 (CLRS INITIALIZE-SIMPLEX).
// Variable indices: 0..n-1 the x_j, n..n+m-1 the slacks of the rows, -1 the artificial x0.
// Complexity: O(mn) per pivot; the number of pivots is small in practice but exponential in the worst case.
//   Memory (m + 2) x (n + 2) long doubles.
// Main trap: a model that is not yet in the form Ax <= b, x >= 0 (a >= row not negated, a free variable).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/simplex/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/simplex/cheeseifyouplease/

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
    // The worked example: Cheese, If You Please, sample 1 (x1, x2 = pounds of the two blends).
    vector<vector<ld>> A = {{0.5L, 0}, {0.5L, 0.5L}, {0, 0.5L}};
    LPResult r = solve_lp(A, {100, 150, 100}, {3.2L, 2.8L});
    printf("%.2Lf at x = (%.2Lf, %.2Lf)\n", r.value, r.x[0], r.x[1]);   // 920.00 at x = (200.00, 100.00)

    // Needs phase 1 (x = 0 violates x1 + x2 >= 2, written as -x1 - x2 <= -2): minimize x1 + 2 x2.
    LPResult p = solve_lp({{-1, -1}, {1, 0}}, {-2, 1}, {-1, -2});
    printf("%.2Lf\n", -p.value);                                         // 3.00 (x = (1, 1))

    LPResult inf = solve_lp({{1}, {-1}}, {1, -2}, {1});                  // x <= 1 and x >= 2
    LPResult unb = solve_lp({{-1}}, {0}, {1});                           // x >= 0 only
    printf("%d %d\n", inf.status == LPStatus::INFEASIBLE, unb.status == LPStatus::UNBOUNDED);   // 1 1
    return 0;
}
