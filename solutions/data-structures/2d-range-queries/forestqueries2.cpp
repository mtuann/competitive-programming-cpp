// Problem: Forest Queries II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1739
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/2d-range-queries/forestqueries2/
// Template: templates/data-structures/fenwick-2d.cpp (unchanged: add, rectangle sum, O(n^2) build).
// Convention: 1-based grid, row y = 1..n, column x = 1..n; the judge's "y x" and "y1 x1 y2 x2" are used as read.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct Fenwick2D {
    int n, m;
    vector<vector<long long>> bit;  // bit[0..n][0..m], row 0 and column 0 unused

    Fenwick2D(int n, int m) : n(n), m(m), bit(n + 1, vector<long long>(m + 1, 0)) {}

    void add(int r, int c, long long delta) {
        for (int i = r; i <= n; i += i & -i)
            for (int j = c; j <= m; j += j & -j) bit[i][j] += delta;
    }

    long long sum(int r, int c) const {
        long long s = 0;
        for (int i = r; i > 0; i -= i & -i)
            for (int j = c; j > 0; j -= j & -j) s += bit[i][j];
        return s;
    }

    long long sum(int r1, int c1, int r2, int c2) const {
        return sum(r2, c2) - sum(r1 - 1, c2) - sum(r2, c1 - 1) + sum(r1 - 1, c1 - 1);
    }

    void build(const vector<vector<long long>> &a) {
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j) bit[i][j] = a[i][j];
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= m; ++j)
                if (int p = j + (j & -j); p <= m) bit[i][p] += bit[i][j];
        for (int i = 1; i <= n; ++i)
            if (int p = i + (i & -i); p <= n)
                for (int j = 1; j <= m; ++j) bit[p][j] += bit[i][j];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<vector<long long>> tree(n + 1, vector<long long>(n + 1, 0));  // tree[y][x] = 1 if (y, x) has a tree
    for (int y = 1; y <= n; ++y) {
        string row;
        cin >> row;
        for (int x = 1; x <= n; ++x) tree[y][x] = row[x - 1] == '*';
    }
    Fenwick2D fw(n, n);
    fw.build(tree);
    string out;
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int y, x;
            cin >> y >> x;
            long long delta = tree[y][x] ? -1 : +1;  // toggle: remove or plant a tree
            tree[y][x] += delta;
            fw.add(y, x, delta);
        } else {
            int y1, x1, y2, x2;
            cin >> y1 >> x1 >> y2 >> x2;
            out += to_string(fw.sum(y1, x1, y2, x2));
            out += '\n';
        }
    }
    cout << out;
    return 0;
}
