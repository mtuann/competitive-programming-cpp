// Template: prefix sum 2D
// Use when a grid is static and you need many rectangle sums or rectangle counts.
// Signal: many static rectangle queries on a fixed grid, no updates between them.
// Assumes: 0-based grid g[0..n-1][0..m-1], inclusive rectangles rows [r1, r2] x columns [c1, c2];
//   pref[x][y] = sum of g[i][j] over 0 <= i < x, 0 <= j < y (row 0 and column 0 of pref are 0).
// Exposes: PrefixSum2D with sum(r1, c1, r2, c2) = sum over rows r1..r2 and columns c1..c2
//   (0-based, inclusive on both ends).
// Complexity: O(n * m) build and memory, O(1) per rectangle query.
// Main trap: forgetting to add back the top-left overlap, or shifting one index but not the other.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/prefix-sums/

#include <iostream>
#include <vector>

using namespace std;

struct PrefixSum2D {
    vector<vector<long long>> pref;

    explicit PrefixSum2D(const vector<vector<long long>> &g) {
        int n = static_cast<int>(g.size());
        int m = n == 0 ? 0 : static_cast<int>(g[0].size());
        pref.assign(n + 1, vector<long long>(m + 1, 0));
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < m; ++j) {
                pref[i + 1][j + 1] = g[i][j] + pref[i][j + 1] + pref[i + 1][j] - pref[i][j];
            }
        }
    }

    long long sum(int r1, int c1, int r2, int c2) const {
        return pref[r2 + 1][c2 + 1] - pref[r1][c2 + 1] - pref[r2 + 1][c1] + pref[r1][c1];
    }
};

int main() {
    vector<vector<long long>> g = {
        {3, 1, 4, 1},
        {5, 9, 2, 6},
        {5, 3, 5, 8},
    };
    PrefixSum2D pref(g);
    cout << pref.sum(1, 1, 2, 2) << '\n';
    return 0;
}
