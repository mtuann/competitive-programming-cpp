// Template: prefix sum 2D
// Use when a grid is static and you need many rectangle sums or rectangle counts.
// Signal: many static rectangle queries on a fixed grid, no updates between them.
// Assumes: 1-based grid g[1..n][1..m] (row 0 and column 0 are unused), inclusive rectangles rows [r1, r2] x
//   columns [c1, c2]; P[i][j] = sum of g[x][y] over 1 <= x <= i, 1 <= y <= j (row 0 and column 0 of P are 0).
// Exposes: PrefixSum2D with sum(r1, c1, r2, c2) = sum over rows r1..r2 and columns c1..c2
//   = P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1] (1-based, inclusive on both ends).
// Complexity: O(n * m) build and memory, O(1) per rectangle query.
// Main trap: forgetting to add back the top-left overlap P[r1 - 1][c1 - 1], or a -1 on one index but not the other.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/prefix-sums/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/prefix-sums/forestqueries/

#include <iostream>
#include <vector>

using namespace std;

struct PrefixSum2D {
    vector<vector<long long>> P;  // P[0..n][0..m]

    explicit PrefixSum2D(const vector<vector<long long>> &g) {  // g[1..n][1..m], size (n + 1) x (m + 1), n, m >= 0
        int n = static_cast<int>(g.size()) - 1;
        int m = static_cast<int>(g[0].size()) - 1;
        P.assign(n + 1, vector<long long>(m + 1, 0));
        for (int i = 1; i <= n; ++i) {
            for (int j = 1; j <= m; ++j) {
                P[i][j] = g[i][j] + P[i - 1][j] + P[i][j - 1] - P[i - 1][j - 1];
            }
        }
    }

    long long sum(int r1, int c1, int r2, int c2) const {
        return P[r2][c2] - P[r1 - 1][c2] - P[r2][c1 - 1] + P[r1 - 1][c1 - 1];
    }
};

int main() {
    vector<vector<long long>> g = {
        {0, 0, 0, 0, 0},
        {0, 3, 1, 4, 1},
        {0, 5, 9, 2, 6},
        {0, 5, 3, 5, 8},
    };
    PrefixSum2D ps(g);
    cout << ps.sum(2, 2, 3, 3) << '\n';  // 9 + 2 + 3 + 5 = 19
    return 0;
}
