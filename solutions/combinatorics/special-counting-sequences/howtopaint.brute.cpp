// Brute force for Kattis How to Paint?: count the painting orders directly by a DP over the sets of
// painted cells (N * M <= 20). A cell may be painted (in its final color) when the picture stays
// valid: blue cells fill each column from the bottom with non-increasing heights, red cells from the
// top with non-decreasing heights. The exact count is then written as 100003^X * Y.
#include <cstdio>
#include <vector>
using namespace std;

int n, m;  // n columns, m rows
vector<int> c;

int id(int row, int col) { return row * n + col; }  // row 0 = bottom

bool valid(int mask) {
    vector<int> b(n), r(n);
    for (int col = 0; col < n; ++col) {
        int k = 0;
        while (k < m && (mask >> id(k, col) & 1) && k < c[col]) ++k;
        b[col] = k;
        int t = 0;
        while (t < m && (mask >> id(m - 1 - t, col) & 1) && m - 1 - t >= c[col]) ++t;
        r[col] = t;
        int painted = 0;
        for (int row = 0; row < m; ++row) painted += mask >> id(row, col) & 1;
        if (painted != b[col] + r[col]) return false;  // a painted cell not attached to its staircase
    }
    for (int col = 1; col < n; ++col)
        if (b[col] > b[col - 1] || r[col] < r[col - 1]) return false;
    return true;
}

int main() {
    if (scanf("%d %d", &n, &m) != 2) return 1;
    c.resize(n);
    for (auto &x : c) scanf("%d", &x);
    int cells = n * m;
    if (cells > 20) { fprintf(stderr, "brute: too many cells\n"); return 2; }
    int start = (1 << id(0, 0)) | (1 << id(m - 1, n - 1));
    vector<unsigned long long> ways(1 << cells, 0);
    ways[start] = 1;
    for (int mask = start; mask < (1 << cells); ++mask) {
        if (!ways[mask] || (mask & start) != start) continue;
        for (int cell = 0; cell < cells; ++cell)
            if (!(mask >> cell & 1) && valid(mask | 1 << cell)) ways[mask | 1 << cell] += ways[mask];
    }
    unsigned long long total = ways[(1 << cells) - 1];
    int X = 0;
    while (total % 100003 == 0) total /= 100003, ++X;
    printf("%d %llu\n", X, total % 100003);
    return 0;
}
