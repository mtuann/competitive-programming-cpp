// Problem: Task Assignment
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2129
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/hungarian-assignment/taskassignment/
// Idea: rows = employees 1..n, columns = tasks 1..n, cost matrix as given; the Hungarian algorithm (templates/graphs/
//       hungarian-assignment.cpp) returns the minimum total and one optimal assignment. O(n^3) = 8 * 10^6 for n = 200.

#include <iostream>
#include <limits>
#include <vector>

using namespace std;

struct Hungarian {
    static constexpr long long INF = numeric_limits<long long>::max() / 4;
    int n, m;
    vector<vector<long long>> a;  // a[1..n][1..m]
    vector<long long> u, v;       // potentials: u[i] + v[j] <= a[i][j]
    vector<int> p, way;           // p[j] = row in column j (0 = free); way[j] = previous column on the path

    Hungarian(int n, int m) : n(n), m(m), a(n + 1, vector<long long>(m + 1, 0)), u(n + 1, 0), v(m + 1, 0), p(m + 1, 0), way(m + 1, 0) {}

    long long solve() {
        for (int i = 1; i <= n; ++i) {
            p[0] = i;  // row i waits in the virtual column 0
            int j0 = 0;
            vector<long long> minv(m + 1, INF);  // minv[j] = smallest reduced cost from a visited row to column j
            vector<char> used(m + 1, 0);
            do {
                used[j0] = 1;
                int i0 = p[j0], j1 = 0;
                long long delta = INF;
                for (int j = 1; j <= m; ++j) {
                    if (used[j]) continue;
                    long long cur = a[i0][j] - u[i0] - v[j];
                    if (cur < minv[j]) minv[j] = cur, way[j] = j0;
                    if (minv[j] < delta) delta = minv[j], j1 = j;
                }
                for (int j = 0; j <= m; ++j) {
                    if (used[j]) u[p[j]] += delta, v[j] -= delta;  // visited rows up, visited columns down
                    else minv[j] -= delta;
                }
                j0 = j1;  // column j1 is now tight
            } while (p[j0] != 0);
            do {  // flip the alternating path back to column 0
                int j1 = way[j0];
                p[j0] = p[j1];
                j0 = j1;
            } while (j0 != 0);
        }
        return -v[0];  // = sum of u[i] + v[j] over the chosen cells
    }

    vector<int> assignment() const {
        vector<int> ans(n + 1, 0);
        for (int j = 1; j <= m; ++j)
            if (p[j]) ans[p[j]] = j;
        return ans;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    Hungarian h(n, n);  // employees = rows, tasks = columns, both 1..n
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) cin >> h.a[i][j];
    cout << h.solve() << '\n';
    vector<int> task = h.assignment();
    for (int i = 1; i <= n; ++i) cout << i << ' ' << task[i] << '\n';
    return 0;
}
