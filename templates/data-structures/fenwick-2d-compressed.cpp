// Template: compressed (offline) 2D Fenwick tree, point add and rectangle sum
// Signal: point updates and rectangle sums where the columns are too large for a grid, and every point that
//   will be updated is known in advance.
// Assumes: rows 1..n (compress them first if they are large too), columns are any long long; inclusive
//   rectangles rows [r1, r2] x columns [c1, c2] with integer columns (c1 > LLONG_MIN). Queries need no
//   registration. Every add(r, c, delta) must use a point passed to reserve(r, c) before build().
// Exposes: Fenwick2DCompressed(n), reserve(r, c), build(), add(r, c, delta), sum(r, c) (rows 1..r, columns <= c),
//   sum(r1, c1, r2, c2).
// Complexity: O(log^2) per add or sum (binary search included); O(P log n) memory for P reserved points.
// Main trap: a query counts columns <= c with upper_bound; lower_bound(c) + 1 would take one column too many.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/2d-range-queries/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Fenwick2DCompressed {
    int n;
    vector<vector<long long>> cols, bit;  // row node i: its sorted columns, and a 1D Fenwick tree over them

    Fenwick2DCompressed(int n) : n(n), cols(n + 1), bit(n + 1) {}

    void reserve(int r, long long c) {  // the dry run: record c on the up path of row r
        for (int i = r; i <= n; i += i & -i) cols[i].push_back(c);
    }

    void build() {  // once, after the last reserve and before the first add
        for (int i = 1; i <= n; ++i) {
            sort(cols[i].begin(), cols[i].end());
            cols[i].erase(unique(cols[i].begin(), cols[i].end()), cols[i].end());
            bit[i].assign(cols[i].size() + 1, 0);
        }
    }

    void add(int r, long long c, long long delta) {  // (r, c) must have been reserved
        for (int i = r; i <= n; i += i & -i) {
            int j = lower_bound(cols[i].begin(), cols[i].end(), c) - cols[i].begin() + 1;  // rank of c, 1-based
            for (; j < (int)bit[i].size(); j += j & -j) bit[i][j] += delta;
        }
    }

    long long sum(int r, long long c) const {  // rows 1..r, columns <= c
        long long s = 0;
        for (int i = r; i > 0; i -= i & -i) {
            int j = upper_bound(cols[i].begin(), cols[i].end(), c) - cols[i].begin();  // recorded columns <= c
            for (; j > 0; j -= j & -j) s += bit[i][j];
        }
        return s;
    }

    long long sum(int r1, long long c1, int r2, long long c2) const {
        return sum(r2, c2) - sum(r1 - 1, c2) - sum(r2, c1 - 1) + sum(r1 - 1, c1 - 1);
    }
};

int main() {
    Fenwick2DCompressed f(4);
    f.reserve(2, 1000000000);
    f.reserve(3, 7);
    f.build();
    f.add(2, 1000000000, 5);
    f.add(3, 7, 2);
    cout << f.sum(1, 0, 4, 1000000000) << '\n';  // 7
    cout << f.sum(3, 8, 4, 2000000000) << '\n';  // 0: the point of row 3 is in column 7
    return 0;
}
