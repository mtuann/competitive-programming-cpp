// Stress test: grid_bfs vs distance repair (Bellman-Ford with unit costs) on random grids,
// including 1 x 1, one row, one column, all free and all walls except the start.
#define main template_demo_main
#include "grid-bfs.cpp"
#undef main

#include <cassert>
#include <random>

static void check(const vector<string> &g, int sr, int sc) {
    int n = g.size(), m = g[0].size();
    auto got = grid_bfs(g, sr, sc);
    const int INF = 1 << 29;
    vector<vector<int>> d(n, vector<int>(m, INF));
    d[sr][sc] = 0;
    for (bool changed = true; changed;) {
        changed = false;
        for (int r = 0; r < n; ++r)
            for (int c = 0; c < m; ++c) {
                if (g[r][c] == '#' || d[r][c] == INF) continue;
                for (int k = 0; k < 4; ++k) {
                    int a = r + dr[k], b = c + dc[k];
                    if (a < 0 || a >= n || b < 0 || b >= m || g[a][b] == '#') continue;
                    if (d[r][c] + 1 < d[a][b]) d[a][b] = d[r][c] + 1, changed = true;
                }
            }
    }
    for (int r = 0; r < n; ++r)
        for (int c = 0; c < m; ++c) assert(got[r][c] == (d[r][c] == INF ? -1 : d[r][c]));
}

int main() {
    check({"."}, 0, 0);
    check({"....."}, 0, 2);
    check({".", ".", "#", "."}, 0, 0);
    check({"..#..", ".##.#", "#..#."}, 0, 0);   // the worked example of the topic page
    check({"...", "...", "..."}, 1, 1);
    mt19937 rng(20261204);
    for (int round = 0; round < 500; ++round) {
        int n = 1 + rng() % 7, m = 1 + rng() % 7;
        int wall = rng() % 60;
        vector<string> g(n, string(m, '.'));
        for (auto &row : g)
            for (auto &ch : row) ch = (int)(rng() % 100) < wall ? '#' : '.';
        int sr = rng() % n, sc = rng() % m;
        g[sr][sc] = '.';
        check(g, sr, sc);
    }
    // 1000 x 1000 all free from a corner: the far corner is at distance 1998.
    {
        vector<string> g(1000, string(1000, '.'));
        auto d = grid_bfs(g, 0, 0);
        assert(d[999][999] == 1998);
    }
    cout << "grid-bfs: ok\n";
    return 0;
}
