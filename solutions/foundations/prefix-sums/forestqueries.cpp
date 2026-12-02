// CSES 1652 Forest Queries: an n x n grid of '.' (empty) and '*' (tree), q queries "y1 x1 y2 x2" asking how
// many trees lie in the rectangle of rows y1..y2 and columns x1..x2 (1-based, inclusive).
// Idea: 2D prefix sums over the indicator grid (1 for a tree), 1-based like templates/foundations/prefix-sum-2d.cpp.
// P[y][x] = trees in rows 1..y, columns 1..x, with row 0 and column 0 equal to 0;
// a rectangle is P[y2][x2] - P[y1-1][x2] - P[y2][x1-1] + P[y1-1][x1-1].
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
    for (int y = 1; y <= n; ++y) {
        string row;  // row[0..n-1] is a std::string, so column x is row[x - 1]
        cin >> row;
        for (int x = 1; x <= n; ++x) {
            int tree = row[x - 1] == '*' ? 1 : 0;
            P[y][x] = tree + P[y - 1][x] + P[y][x - 1] - P[y - 1][x - 1];
        }
    }

    while (q--) {
        int y1, x1, y2, x2;
        cin >> y1 >> x1 >> y2 >> x2;
        cout << P[y2][x2] - P[y1 - 1][x2] - P[y2][x1 - 1] + P[y1 - 1][x1 - 1] << '\n';
    }

    return 0;
}
