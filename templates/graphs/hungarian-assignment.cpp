// Template: Hungarian algorithm for the assignment problem (minimum-cost perfect matching on a cost matrix)
// Signal: n workers, m >= n jobs, a full cost matrix, each worker gets exactly one job and each job at most one worker,
//         minimize (or, with negated costs, maximize) the total; n up to about 500 (n^2 m <= ~10^8..10^9).
// Assumes: rows 1..n, columns 1..m with n <= m (transpose otherwise); a[i][j] is the cost of row i in column j, read
//          directly from a 1-based input; index 0 is the algorithm's "virtual column". Forbidden cells: a large cost.
// Exposes: Hungarian h(n, m); h.a[i][j] = cost; h.solve() -> minimum total cost; h.assignment()[i] = column of row i;
//          h.p[j] = row in column j (0 = none); potentials h.u[1..n], h.v[1..m] with u[i] + v[j] <= a[i][j] on every
//          cell and equality on the chosen cells (a certificate: the total equals sum u + sum v). solve() may be called
//          again after a change of costs: it starts from zero.
// Complexity: O(n^2 * m) time (n row insertions, each at most n + 1 rounds of an O(m) scan); O(n * m) memory.
// Main trap: n > m loops forever (no free column is ever found); costs and potentials need long long when
//            n * max|a| exceeds 2^31.
// Demo input: n m, then n rows of m costs. Demo output: the minimum cost, then "i column" for every row.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/hungarian-assignment/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/hungarian-assignment/taskassignment/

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
        u.assign(n + 1, 0), v.assign(m + 1, 0);
        p.assign(m + 1, 0), way.assign(m + 1, 0);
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
    int n, m;
    if (!(cin >> n >> m)) return 0;
    Hungarian h(n, m);
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) cin >> h.a[i][j];
    cout << h.solve() << '\n';
    vector<int> ans = h.assignment();
    for (int i = 1; i <= n; ++i) cout << i << ' ' << ans[i] << '\n';
    return 0;
}
