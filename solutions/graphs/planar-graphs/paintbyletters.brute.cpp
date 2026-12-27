// Brute force for USACO "Paint by Letters" (small canvases): for every query, flood-fills the cells of the rectangle
// that share a letter and counts the fills. O(N * M) per query; no Euler's formula, no borders.
#include <iostream>
#include <string>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<string> a(n);
    for (auto& s : a) cin >> s;
    while (q--) {
        int x1, y1, x2, y2;
        cin >> x1 >> y1 >> x2 >> y2;
        --x1, --y1, --x2, --y2;
        vector<vector<char>> seen(n, vector<char>(m, 0));
        int regions = 0;
        for (int i = x1; i <= x2; ++i)
            for (int j = y1; j <= y2; ++j) {
                if (seen[i][j]) continue;
                ++regions;
                vector<pair<int, int>> st = {{i, j}};
                seen[i][j] = 1;
                while (!st.empty()) {
                    auto [r, c] = st.back();
                    st.pop_back();
                    const int dr[4] = {-1, 1, 0, 0}, dc[4] = {0, 0, -1, 1};
                    for (int k = 0; k < 4; ++k) {
                        int x = r + dr[k], y = c + dc[k];
                        if (x < x1 || x > x2 || y < y1 || y > y2 || seen[x][y] || a[x][y] != a[r][c]) continue;
                        seen[x][y] = 1;
                        st.push_back({x, y});
                    }
                }
            }
        cout << regions << '\n';
    }
}
