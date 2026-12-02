// CSES 1652 Forest Queries: an n x n grid of '.' (empty) and '*' (tree), q queries "y1 x1 y2 x2" asking how
// many trees lie in the rectangle of rows y1..y2 and columns x1..x2 (1-based, inclusive).
// Idea: 2D prefix sums over the 0-based indicator grid (1 for a tree). P[i][j] = trees in rows 0..i-1, columns
// 0..j-1 (row 0 and column 0 of P are 0). Each query is converted once to 0-based inclusive rows r1..r2,
// columns c1..c2 (subtract 1 from every coordinate); the count is
// P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1], the same formula as templates/foundations/prefix-sum-2d.cpp.
// Complexity: O(n^2 + q) time, O(n^2) memory. Counts are at most n^2 = 1e6, so int is enough.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/patterns/prefix-sums/
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;

    vector<vector<int>> P(n + 1, vector<int>(n + 1, 0));
    for (int i = 0; i < n; ++i) {
        string row;
        cin >> row;
        for (int j = 0; j < n; ++j) {
            int tree = row[j] == '*' ? 1 : 0;
            P[i + 1][j + 1] = tree + P[i][j + 1] + P[i + 1][j] - P[i][j];
        }
    }

    while (q--) {
        int y1, x1, y2, x2;
        cin >> y1 >> x1 >> y2 >> x2;
        int r1 = y1 - 1, c1 = x1 - 1, r2 = y2 - 1, c2 = x2 - 1;  // 1-based -> 0-based, still inclusive
        cout << P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1] << '\n';
    }

    return 0;
}
