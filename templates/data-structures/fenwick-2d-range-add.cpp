// Template: 2D Fenwick tree with rectangle add and rectangle sum (four trees over the 2D difference array)
// Signal: "add x to every cell of a rectangle" and "sum of a rectangle", interleaved, on an n x m grid.
// Assumes: 1-based grid a[1..n][1..m], r = row, c = column, inclusive rectangles rows [r1, r2] x columns
//   [c1, c2]; D is the 2D difference array (a[r][c] = sum of D over rows 1..r, columns 1..c), and
//   sum over rows 1..r, columns 1..c of a = sum over k <= r, l <= c of (r + 1 - k)(c + 1 - l) D[k][l].
// Exposes: Fenwick2DRange(n, m), add(r1, c1, r2, c2, x), sum(r, c) (prefix), sum(r1, c1, r2, c2).
// Complexity: O(log n log m) per operation (4 point updates or 4 prefix sums, each on 4 trees);
//   4 (n + 1)(m + 1) numbers of memory.
// Main trap: the products r * c * x overflow int; keep everything in long long.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/2d-range-queries/

#include <iostream>
#include <vector>

using namespace std;

struct Fenwick2DRange {
    int n, m;
    vector<vector<long long>> t[4];  // Fenwick trees of D, r * D, c * D, r * c * D

    Fenwick2DRange(int n, int m) : n(n), m(m) {
        for (auto &tree : t) tree.assign(n + 1, vector<long long>(m + 1, 0));
    }

    void point(int r, int c, long long x) {  // D[r][c] += x; r = n + 1 or c = m + 1 does nothing
        for (int i = r; i <= n; i += i & -i)
            for (int j = c; j <= m; j += j & -j) {
                t[0][i][j] += x;
                t[1][i][j] += x * r;
                t[2][i][j] += x * c;
                t[3][i][j] += x * r * c;
            }
    }

    void add(int r1, int c1, int r2, int c2, long long x) {  // a[r1..r2][c1..c2] += x
        point(r1, c1, x);
        point(r1, c2 + 1, -x);
        point(r2 + 1, c1, -x);
        point(r2 + 1, c2 + 1, x);
    }

    long long sum(int r, int c) const {  // rows 1..r, columns 1..c
        long long s[4] = {0, 0, 0, 0};
        for (int i = r; i > 0; i -= i & -i)
            for (int j = c; j > 0; j -= j & -j)
                for (int k = 0; k < 4; ++k) s[k] += t[k][i][j];
        return s[0] * (r + 1) * (c + 1) - s[1] * (c + 1) - s[2] * (r + 1) + s[3];
    }

    long long sum(int r1, int c1, int r2, int c2) const {
        return sum(r2, c2) - sum(r1 - 1, c2) - sum(r2, c1 - 1) + sum(r1 - 1, c1 - 1);
    }
};

int main() {
    Fenwick2DRange f(4, 5);
    f.add(2, 2, 3, 4, 5);                   // a 2 x 3 block of 5
    f.add(1, 1, 4, 5, 1);                   // +1 everywhere
    cout << f.sum(1, 1, 4, 5) << '\n';      // 30 + 20 = 50
    cout << f.sum(3, 3, 4, 5) << '\n';      // 6 cells of 1, plus (3,3) and (3,4) of 5: 16
    return 0;
}
