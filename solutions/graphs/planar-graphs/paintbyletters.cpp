// Problem: Paint by Letters (USACO 2021 January Contest, Platinum, problem 3)
// Judge: USACO
// Source URL: https://usaco.org/index.php?page=viewproblem2&cpid=1094
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/planar-graphs/paintbyletters/
// An N x M canvas of letters (N, M <= 1000); each of Q <= 1000 queries asks for the number of connected regions of
// equal letters inside a rectangle (cells outside the rectangle ignored).
// Idea (Euler's formula, F = E - V + C + 1): draw the borders. Vertices are the cell corners of the rectangle, edges
// are the unit segments between two different letters and the rectangle's own border. Every bounded face is one
// region, so regions = E - V + C. The rectangle's border has as many corners as segments and they cancel: only the
// corners and segments strictly inside count (two prefix sums). C = 1 for everything joined to the border, plus the
// border components of the whole canvas that lie strictly inside the rectangle: count the components whose first corner
// is strictly inside (a third prefix sum), then walk the border and take away those that reach it.
// Complexity: O(N M + Q (N + M)) time, O(N M) memory (about 30 MB).

#include <algorithm>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

static const int S = 1002;
static char a[S][S];                  // cells (1..N, 1..M)
static int comp[S][S];                // corner (i, j), 0 <= i <= N, 0 <= j <= M: below row i, right of column j
static int hor[S][S], ver[S][S];      // prefix sums: segment under cell (i, j); segment to the right of cell (i, j)
static int firsts[S][S];              // prefix sums: corners that are the first one of their component
static pair<int, int> first_corner[S * S];
static int seen[S * S];               // seen[c] = last query that took component c away

static int sum(const int (&s)[S][S], int r1, int c1, int r2, int c2) {  // r1, c1 >= 1; 0 when the range is empty
    if (r1 > r2 || c1 > c2) return 0;
    return s[r2][c2] - s[r1 - 1][c2] - s[r2][c1 - 1] + s[r1 - 1][c1 - 1];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    for (int i = 1; i <= n; ++i) {
        string s;
        cin >> s;
        for (int j = 1; j <= m; ++j) a[i][j] = s[j - 1];
    }
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) {
            hor[i][j] = i < n && a[i][j] != a[i + 1][j];  // joins corners (i, j - 1) and (i, j)
            ver[i][j] = j < m && a[i][j] != a[i][j + 1];  // joins corners (i - 1, j) and (i, j)
        }
    int comps = 0;
    vector<pair<int, int>> st;
    for (int i = 0; i <= n; ++i)
        for (int j = 0; j <= m; ++j) {
            if (comp[i][j]) continue;
            comp[i][j] = ++comps;
            first_corner[comps] = {i, j};
            firsts[i][j] = 1;
            st.push_back({i, j});
            auto go = [&](int r, int c) {
                if (!comp[r][c]) comp[r][c] = comps, st.push_back({r, c});
            };
            while (!st.empty()) {
                auto [r, c] = st.back();
                st.pop_back();
                if (r >= 1 && c >= 1 && hor[r][c]) go(r, c - 1);
                if (r >= 1 && c < m && hor[r][c + 1]) go(r, c + 1);
                if (r >= 1 && c >= 1 && ver[r][c]) go(r - 1, c);
                if (r < n && c >= 1 && ver[r + 1][c]) go(r + 1, c);
            }
        }
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) {
            hor[i][j] += hor[i - 1][j] + hor[i][j - 1] - hor[i - 1][j - 1];
            ver[i][j] += ver[i - 1][j] + ver[i][j - 1] - ver[i - 1][j - 1];
        }
    for (int j = 0; j <= m; ++j) firsts[0][j] = 0;  // corners on the canvas border are never strictly inside
    for (int i = 0; i <= n; ++i) firsts[i][0] = 0;
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j) firsts[i][j] += firsts[i - 1][j] + firsts[i][j - 1] - firsts[i - 1][j - 1];

    for (int t = 1; t <= q; ++t) {
        int x1, y1, x2, y2;
        cin >> x1 >> y1 >> x2 >> y2;
        int V = (x2 - x1) * (y2 - y1);                                          // corners strictly inside
        int E = sum(hor, x1, y1, x2 - 1, y2) + sum(ver, x1, y1, x2, y2 - 1);    // segments inside
        int C = 1 + sum(firsts, x1, y1, x2 - 1, y2 - 1);                        // 1 = all that touches the border
        auto remove = [&](int r, int c) {
            int k = comp[r][c];
            auto [fr, fc] = first_corner[k];
            if (seen[k] == t || fr < x1 || fr >= x2 || fc < y1 || fc >= y2) return;
            seen[k] = t;
            --C;
        };
        for (int c = y1 - 1; c <= y2; ++c) remove(x1 - 1, c), remove(x2, c);
        for (int r = x1 - 1; r <= x2; ++r) remove(r, y1 - 1), remove(r, y2);
        cout << E - V + C << '\n';
    }
    return 0;
}
