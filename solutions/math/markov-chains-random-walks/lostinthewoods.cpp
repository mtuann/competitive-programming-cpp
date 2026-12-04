// Problem: Lost In The Woods (BAPC preliminaries 2016)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/lostinthewoods
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/markov-chains-random-walks/lostinthewoods/
// Idea: a random walk on an undirected graph with the exit N-1 absorbing. h[v] = expected minutes from v:
//       h[N-1] = 0 and h[v] = 1 + (sum of h[w] over the neighbors w of v) / deg(v). Solve the linear system
//       (I - Q) h = 1 over the vertices that can reach the exit (the component of the friend); a vertex of another
//       component (or an isolated one) would make the system singular. O(N^3) with N <= 20.

#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include <utility>
#include <vector>

using namespace std;

using Matrix = vector<vector<double>>;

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

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int exitV = n - 1;

    // The friend's component: the exit is in it, and every vertex in it reaches the exit.
    vector<bool> seen(n, false);
    vector<int> stack = {0};
    seen[0] = true;
    while (!stack.empty()) {
        int v = stack.back();
        stack.pop_back();
        for (int w : adj[v])
            if (!seen[w]) seen[w] = true, stack.push_back(w);
    }

    // Unknowns: h[v] for the vertices of the component except the exit.
    vector<int> id(n, -1), var;
    for (int v = 0; v < n; ++v)
        if (seen[v] && v != exitV) id[v] = (int)var.size(), var.push_back(v);
    int k = (int)var.size();
    Matrix A(k, vector<double>(k, 0.0));
    vector<double> b(k, 1.0);  // h[v] - sum P(v, w) h[w] = 1
    for (int i = 0; i < k; ++i) {
        int v = var[i];
        A[i][i] += 1.0;
        for (int w : adj[v])
            if (w != exitV) A[i][id[w]] -= 1.0 / adj[v].size();  // h[exit] = 0 drops out
    }
    vector<double> h = solve_linear(A, b);
    cout << fixed << setprecision(6) << h[id[0]] << '\n';  // 0 != exit since N >= 2
    return 0;
}
