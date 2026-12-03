// Template: 2D Fenwick tree (point add, rectangle sum)
// Signal: a grid whose cells change one at a time, with rectangle sums or counts in between.
// Assumes: 1-based grid a[1..n][1..m] (row 0 and column 0 unused), r = row, c = column, inclusive
//   rectangles rows [r1, r2] x columns [c1, c2]; bit[i][j] = sum of a[r][c] over i - lowbit(i) < r <= i,
//   j - lowbit(j) < c <= j.
// Exposes: Fenwick2D(n, m), add(r, c, delta), sum(r, c) = sum over rows 1..r and columns 1..c,
//   sum(r1, c1, r2, c2) = sum(r2, c2) - sum(r1 - 1, c2) - sum(r2, c1 - 1) + sum(r1 - 1, c1 - 1).
// Complexity: O(log n * log m) per add or sum, (n + 1)(m + 1) numbers of memory; build by n * m adds in
//   O(n m log n log m), or in O(n m) with build() from a full grid.
// Main trap: calling add(0, ...) (the loop never ends), forgetting the + corner term, or a type too small
//   for the sums.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/2d-range-queries/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/2d-range-queries/forestqueries2/

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick2D {
    int n, m;
    vector<vector<long long>> bit;  // bit[0..n][0..m], row 0 and column 0 unused

    Fenwick2D(int n, int m) : n(n), m(m), bit(n + 1, vector<long long>(m + 1, 0)) {}

    void add(int r, int c, long long delta) {  // a[r][c] += delta, 1 <= r <= n, 1 <= c <= m
        for (int i = r; i <= n; i += i & -i)
            for (int j = c; j <= m; j += j & -j) bit[i][j] += delta;
    }

    long long sum(int r, int c) const {  // rows 1..r, columns 1..c; 0 when r == 0 or c == 0
        long long s = 0;
        for (int i = r; i > 0; i -= i & -i)
            for (int j = c; j > 0; j -= j & -j) s += bit[i][j];
        return s;
    }

    long long sum(int r1, int c1, int r2, int c2) const {  // 1 <= r1 <= r2 <= n, 1 <= c1 <= c2 <= m
        return sum(r2, c2) - sum(r1 - 1, c2) - sum(r2, c1 - 1) + sum(r1 - 1, c1 - 1);
    }

    void build(const vector<vector<long long>> &a) {  // a[1..n][1..m]; O(n m): push each cell to its parent once
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j) bit[i][j] = a[i][j];
        for (int i = 1; i <= n; ++i)  // finish every row as a 1D Fenwick tree
            for (int j = 1; j <= m; ++j)
                if (int p = j + (j & -j); p <= m) bit[i][p] += bit[i][j];
        for (int i = 1; i <= n; ++i)  // then add finished rows into their parent rows
            if (int p = i + (i & -i); p <= n)
                for (int j = 1; j <= m; ++j) bit[p][j] += bit[i][j];
    }
};

int main() {
    Fenwick2D fw(3, 4);
    vector<vector<long long>> a = {{0, 0, 0, 0, 0}, {0, 3, 1, 4, 1}, {0, 5, 9, 2, 6}, {0, 5, 3, 5, 8}};
    fw.build(a);
    cout << fw.sum(2, 2, 3, 3) << '\n';  // 9 + 2 + 3 + 5 = 19
    fw.add(2, 3, 10);                    // a[2][3] = 12
    cout << fw.sum(2, 2, 3, 3) << '\n';  // 29
    return 0;
}
