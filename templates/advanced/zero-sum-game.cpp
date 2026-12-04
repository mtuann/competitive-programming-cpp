// Template: value and optimal mixed strategies of a two-player zero-sum matrix game, by one LP and its dual.
// Signal: "both players play optimally (randomized)", a payoff matrix, "expected payoff", "the value of the game".
// Assumes: 0-based payoff matrix a (m x n, m, n >= 1): if the row player picks row i and the column player picks
//   column j, the column player pays a[i][j] to the row player (negative = the row player pays).
//   long double with EPS = 1e-9; entries of moderate size (up to ~1e4 in absolute value).
// Exposes: GameResult solve_game(a) -> value v, row strategy p (m probabilities), column strategy q (n).
//   Certificate (minimax theorem): min_j sum_i p_i a_ij = v = max_i sum_j a_ij q_j, up to rounding.
// Method: shift every entry by K = 1 - min a so that all entries b_ij = a_ij + K are >= 1. The column player's
//   LP  max sum_j x_j  s.t.  sum_j b_ij x_j <= 1 (each row), x >= 0  is in standard form with b = 1 >= 0 (no
//   phase 1) and bounded (x_j <= 1). Its optimum S gives value 1/S - K and q = x / S; the optimal dual
//   prices y (read from the objective row under the slack columns) give p = y / S.
// Pivot rule: Bland's rule (smallest index enters; minimum ratio, ties by smallest basic index): never cycles.
// Complexity: O(mn) per pivot, few pivots in practice (exponential worst case, as for any simplex).
// Main trap: forgetting that the dual prices are the OTHER player's strategy; reading p from the primal x.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/optimization-and-duality/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/optimization-and-duality/matrixgame/

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>
using namespace std;

using ld = long double;
const ld EPS = 1e-9L;

struct GameResult {
    ld value;
    vector<ld> p, q;    // optimal mixed strategies of the row player and of the column player
};

// Phase-2 simplex for  max 1^T x,  Bx <= 1,  x >= 0  (the layout of simplex-max-ax-le-b.cpp without phase 1).
struct GameLP {
    int m, n;
    vector<int> B, N;        // B[i]: variable basic in row i; N[j]: nonbasic in column j (0..n-1 = x, n+i = slack i)
    vector<vector<ld>> D;    // row i: x_B[i] = D[i][n] - sum_j D[i][j] x_N[j]; row m: objective (negated costs)

    GameLP(const vector<vector<ld>>& b) : m((int)b.size()), n((int)b[0].size()), B(m), N(n), D(m + 1, vector<ld>(n + 1, 0)) {
        for (int i = 0; i < m; ++i) {
            for (int j = 0; j < n; ++j) D[i][j] = b[i][j];
            D[i][n] = 1;
            B[i] = n + i;
        }
        for (int j = 0; j < n; ++j) { N[j] = j; D[m][j] = -1; }
    }

    void pivot(int r, int s) {
        ld inv = 1 / D[r][s];
        for (int i = 0; i <= m; ++i)
            if (i != r && D[i][s] != 0) {    // no EPS here: entries near 1e-9 are real at this scale
                ld f = D[i][s] * inv;
                for (int j = 0; j <= n; ++j) D[i][j] -= D[r][j] * f;
                D[i][s] = -f;
            }
        for (int j = 0; j <= n; ++j) if (j != s) D[r][j] *= inv;
        D[r][s] = inv;
        swap(B[r], N[s]);
    }

    void run() {                     // always bounded here: every entry of b is >= 1
        while (true) {
            int s = -1;
            for (int j = 0; j < n; ++j)
                if (D[m][j] < -EPS && (s == -1 || N[j] < N[s])) s = j;
            if (s == -1) return;
            int r = -1;
            for (int i = 0; i < m; ++i) {
                if (D[i][s] <= EPS) continue;
                if (r == -1) { r = i; continue; }
                ld lhs = D[i][n] / D[i][s], best = D[r][n] / D[r][s];
                if (lhs < best - EPS || (lhs < best + EPS && B[i] < B[r])) r = i;
            }
            pivot(r, s);
        }
    }
};

GameResult solve_game(const vector<vector<ld>>& a) {
    int m = (int)a.size(), n = (int)a[0].size();
    ld lo = a[0][0];
    for (auto& row : a) for (ld v : row) lo = min(lo, v);
    ld K = 1 - lo;                                    // b = a + K has every entry >= 1
    vector<vector<ld>> b(m, vector<ld>(n));
    for (int i = 0; i < m; ++i) for (int j = 0; j < n; ++j) b[i][j] = a[i][j] + K;

    GameLP lp(b);
    lp.run();
    ld S = lp.D[m][n];                                // optimum of sum x = 1 / (value of the shifted game)
    GameResult res{1 / S - K, vector<ld>(m, 0), vector<ld>(n, 0)};
    for (int i = 0; i < m; ++i)                       // primal: the column player's strategy
        if (lp.B[i] < n) res.q[lp.B[i]] = lp.D[i][n] / S;
    for (int j = 0; j < n; ++j)                       // dual prices of the rows: the row player's strategy
        if (lp.N[j] >= n) res.p[lp.N[j] - n] = lp.D[m][j] / S;
    return res;
}

int main() {
    // Row player shows row i, column player shows column j; the column player pays a[i][j].
    GameResult g = solve_game({{2, -1, 3}, {-1, 1, -2}});
    printf("%.6Lf\n", g.value);                                           // 0.142857 (= 1/7)
    printf("p = %.4Lf %.4Lf\n", g.p[0], g.p[1]);                          // p = 0.4286 0.5714 (3/7, 4/7)
    printf("q = %.4Lf %.4Lf %.4Lf\n", g.q[0], g.q[1], g.q[2]);            // q = 0.0000 0.7143 0.2857 (0, 5/7, 2/7)

    GameResult rps = solve_game({{0, -1, 1}, {1, 0, -1}, {-1, 1, 0}});    // rock, paper, scissors
    printf("%.6Lf %.4Lf\n", fabsl(rps.value), rps.p[0]);                  // 0.000000 0.3333
    return 0;
}
