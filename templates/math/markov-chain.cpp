// Template: finite Markov chains with real (double) probabilities
// Signal: a random process with finitely many states (a random walk on a graph, a board game, a queue of people)
//         and the answer is the distribution after k steps, the expected number of steps until a target set is
//         hit, the probability of ending in each absorbing state, or the long-run share of time in each state.
// Assumes: states 0..m-1 (0-based: the row and column indices of the transition matrix); P[x][y] = probability
//          of the step x -> y, every row sums to 1 (give a closed state the self-loop P[x][x] = 1).
//          A distribution is a row vector p with p[x] = P(state = x).
// Exposes: step_distribution(p, P), walk_steps(p, P, k), distribution_after(p, P, k), solve_linear(A, b),
//          hitting_times(P, target), absorption_probabilities(P, absorbing), stationary_distribution(P).
// Complexity: one step O(m^2); walk_steps O(k m^2); distribution_after O(m^3 log k); hitting_times,
//             absorption_probabilities and stationary_distribution O(m^3) (one Gaussian elimination); O(m^2) memory.
// Main trap: a state that cannot reach the target has an infinite hitting time and makes I - Q singular;
//            hitting_times detects those states and returns +infinity for them instead of solving.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/markov-chains-random-walks/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/markov-chains-random-walks/lostinthewoods/

#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <utility>
#include <vector>

using namespace std;

using Matrix = vector<vector<double>>;

// One step of the chain: nxt[y] = sum over x of p[x] * P[x][y] (total probability).
vector<double> step_distribution(const vector<double>& p, const Matrix& P) {
    int m = (int)p.size();
    vector<double> nxt(m, 0.0);
    for (int x = 0; x < m; ++x) {
        if (p[x] == 0) continue;
        for (int y = 0; y < m; ++y) nxt[y] += p[x] * P[x][y];
    }
    return nxt;
}

// The distribution after k single steps, O(k m^2): the right tool when k * m^2 is small.
vector<double> walk_steps(vector<double> p, const Matrix& P, long long k) {
    for (long long t = 0; t < k; ++t) p = step_distribution(p, P);
    return p;
}

Matrix multiply(const Matrix& A, const Matrix& B) {
    int n = (int)A.size(), k = (int)B.size(), m = (int)B[0].size();
    Matrix C(n, vector<double>(m, 0.0));
    for (int i = 0; i < n; ++i)
        for (int t = 0; t < k; ++t) {
            if (A[i][t] == 0) continue;
            for (int j = 0; j < m; ++j) C[i][j] += A[i][t] * B[t][j];
        }
    return C;
}

// Rescales every row to sum 1. Without it, rounding errors of size 1e-16 per squaring are themselves raised
// to the power k: after 60 squarings (k near 10^18) the total mass drifts by a factor like e^100.
void normalize_rows(Matrix& A) {
    for (auto& row : A) {
        double s = 0;
        for (double v : row) s += v;
        if (s > 0)
            for (double& v : row) v /= s;
    }
}

// The distribution after k steps by repeated squaring of P, O(m^3 log k): for k up to 10^18.
vector<double> distribution_after(const vector<double>& p, Matrix P, long long k) {
    Matrix r(1, p);
    while (k > 0) {
        if (k & 1) r = multiply(r, P), normalize_rows(r);
        k >>= 1;
        if (k > 0) P = multiply(P, P), normalize_rows(P);
    }
    return r[0];
}

// Solves A x = b for a nonsingular n x n matrix A: forward elimination with partial pivoting (the largest
// |entry| of the column becomes the pivot), then back substitution. O(n^3).
vector<double> solve_linear(Matrix A, vector<double> b) {
    int n = (int)A.size();
    for (int c = 0; c < n; ++c) {
        int piv = c;
        for (int r = c + 1; r < n; ++r)
            if (fabs(A[r][c]) > fabs(A[piv][c])) piv = r;
        swap(A[c], A[piv]);
        swap(b[c], b[piv]);
        for (int r = c + 1; r < n; ++r) {
            double f = A[r][c] / A[c][c];
            if (f == 0) continue;
            for (int j = c; j < n; ++j) A[r][j] -= f * A[c][j];
            b[r] -= f * b[c];
        }
    }
    vector<double> x(n);
    for (int r = n - 1; r >= 0; --r) {
        double s = b[r];
        for (int j = r + 1; j < n; ++j) s -= A[r][j] * x[j];
        x[r] = s / A[r][r];
    }
    return x;
}

// Expected number of steps until the chain first enters a target state, from every start state:
// h[x] = 0 on targets, h[x] = 1 + sum_y P[x][y] h[y] elsewhere. A state from which the walk can get stuck
// (reach, before any target, a state that cannot reach a target) has h = +infinity; the other states form
// a nonsingular system I - Q.
vector<double> hitting_times(const Matrix& P, const vector<bool>& target) {
    int m = (int)P.size();
    const double INF = numeric_limits<double>::infinity();
    vector<vector<int>> pred(m);
    for (int x = 0; x < m; ++x)
        for (int y = 0; y < m; ++y)
            if (P[x][y] > 0) pred[y].push_back(x);
    vector<bool> canReach(m, false);  // some target is reachable from x
    vector<int> stack;
    for (int x = 0; x < m; ++x)
        if (target[x]) canReach[x] = true, stack.push_back(x);
    while (!stack.empty()) {
        int y = stack.back();
        stack.pop_back();
        for (int x : pred[y])
            if (!canReach[x]) canReach[x] = true, stack.push_back(x);
    }
    vector<bool> stuck(m, false);  // can reach a dead state without passing a target
    for (int x = 0; x < m; ++x)
        if (!canReach[x]) stuck[x] = true, stack.push_back(x);
    while (!stack.empty()) {
        int y = stack.back();
        stack.pop_back();
        for (int x : pred[y])
            if (!target[x] && !stuck[x]) stuck[x] = true, stack.push_back(x);
    }
    vector<int> id(m, -1), var;
    for (int x = 0; x < m; ++x)
        if (!target[x] && !stuck[x]) id[x] = (int)var.size(), var.push_back(x);
    int n = (int)var.size();
    Matrix A(n, vector<double>(n, 0.0));
    vector<double> b(n, 1.0);
    for (int i = 0; i < n; ++i) {
        A[i][i] += 1.0;
        for (int y = 0; y < m; ++y)
            if (id[y] >= 0) A[i][id[y]] -= P[var[i]][y];
    }
    vector<double> sol = n ? solve_linear(A, b) : vector<double>();
    vector<double> h(m);
    for (int x = 0; x < m; ++x) h[x] = target[x] ? 0.0 : stuck[x] ? INF : sol[id[x]];
    return h;
}

// B[x][a] = probability that the chain started at x is absorbed in a (absorbing[a] means P[a][a] = 1).
// A state that cannot reach any absorbing state gets a zero row; the rest solve (I - Q) B = R.
Matrix absorption_probabilities(const Matrix& P, const vector<bool>& absorbing) {
    int m = (int)P.size();
    vector<bool> canReach(m, false);
    vector<int> stack;
    for (int x = 0; x < m; ++x)
        if (absorbing[x]) canReach[x] = true, stack.push_back(x);
    while (!stack.empty()) {
        int y = stack.back();
        stack.pop_back();
        for (int x = 0; x < m; ++x)
            if (!canReach[x] && P[x][y] > 0) canReach[x] = true, stack.push_back(x);
    }
    vector<int> id(m, -1), var;
    for (int x = 0; x < m; ++x)
        if (!absorbing[x] && canReach[x]) id[x] = (int)var.size(), var.push_back(x);
    int n = (int)var.size();
    Matrix B(m, vector<double>(m, 0.0));
    for (int a = 0; a < m; ++a)
        if (absorbing[a]) B[a][a] = 1.0;
    if (n == 0) return B;
    Matrix A(n, vector<double>(n, 0.0));
    for (int i = 0; i < n; ++i) {
        A[i][i] += 1.0;
        for (int y = 0; y < m; ++y)
            if (id[y] >= 0) A[i][id[y]] -= P[var[i]][y];
    }
    for (int a = 0; a < m; ++a) {
        if (!absorbing[a]) continue;
        vector<double> rhs(n);
        for (int i = 0; i < n; ++i) rhs[i] = P[var[i]][a];
        vector<double> col = solve_linear(A, rhs);
        for (int i = 0; i < n; ++i) B[var[i]][a] = col[i];
    }
    return B;
}

// The stationary distribution pi (pi P = pi, sum pi = 1) of an irreducible chain: the equations
// sum_x pi[x] (P[x][y] - [x == y]) = 0 for y < m - 1, and sum_x pi[x] = 1 instead of the last one.
vector<double> stationary_distribution(const Matrix& P) {
    int m = (int)P.size();
    Matrix A(m, vector<double>(m, 0.0));
    vector<double> b(m, 0.0);
    for (int y = 0; y < m - 1; ++y)
        for (int x = 0; x < m; ++x) A[y][x] = P[x][y] - (x == y ? 1.0 : 0.0);
    for (int x = 0; x < m; ++x) A[m - 1][x] = 1.0;
    b[m - 1] = 1.0;
    return solve_linear(A, b);
}

int main() {
    // Demo: the walk on 0-1, 1-3, 3-0, 0-2 with exit 3 (absorbing), the worked example of the topic page.
    vector<vector<int>> adj = {{1, 3, 2}, {0, 3}, {0}, {1, 0}};
    int m = 4;
    Matrix P(m, vector<double>(m, 0.0));
    for (int v = 0; v < m - 1; ++v)
        for (int w : adj[v]) P[v][w] += 1.0 / adj[v].size();
    P[3][3] = 1.0;
    vector<bool> target = {false, false, false, true};
    vector<double> h = hitting_times(P, target);
    cout << fixed << setprecision(6) << h[0] << ' ' << h[1] << ' ' << h[2] << '\n';  // 10/3 8/3 13/3
    return 0;
}
