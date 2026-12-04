// Matrix Game (repo benchmark, topic Optimization And Duality): the value of a zero-sum matrix game and
// optimal mixed strategies of both players. The column player's strategy is the primal solution of one LP and
// the row player's strategy is its dual, read from the final tableau (templates/advanced/zero-sum-game.cpp).
// Input: m n, then m rows of n integers a_ij (1 <= m, n <= 100, |a_ij| <= 1000); the column player pays a_ij.
// Output: the value; then p_1..p_m; then q_1..q_n, each with 12 decimals.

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
    int m, n;
    if (scanf("%d %d", &m, &n) != 2) return 0;
    vector<vector<ld>> a(m, vector<ld>(n));
    for (auto& row : a)
        for (auto& v : row) { long long x; scanf("%lld", &x); v = (ld)x; }
    GameResult g = solve_game(a);
    auto clean = [](ld x) { return fabsl(x) < 5e-13L ? (ld)0 : x; };   // no "-0.000000000000"
    printf("%.12Lf\n", clean(g.value));
    for (int i = 0; i < m; ++i) printf("%.12Lf%c", clean(g.p[i]), i + 1 == m ? '\n' : ' ');
    for (int j = 0; j < n; ++j) printf("%.12Lf%c", clean(g.q[j]), j + 1 == n ? '\n' : ' ');
    return 0;
}
