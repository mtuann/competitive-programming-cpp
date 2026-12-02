// Template: grid BFS (implicit grid graph)
// Signal: a map of cells with walls; moves to the 4 side neighbours, every move costs 1.
// Assumes: a cell is a vertex, a move between two free side-adjacent cells is an edge; nothing is stored
//          except the grid, neighbours are generated on the fly; rows 0..n-1 and columns 0..m-1 (0-based).
// Exposes: dist[r][c] = fewest moves from the start cell (-1 = unreachable or wall), from one BFS.
//          Push several start cells with dist 0 for multi-source BFS.
// Complexity: O(n * m) time and memory.
// Main trap: reading grid[nr][nc] before checking that (nr, nc) is inside the grid.
// Demo input: n m, n rows of '.' (free) and '#' (wall), then the start cell "r c" (0-based, free).
// Demo output: the dist grid, one row per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/graph-modeling/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/graph-modeling/countingrooms/

#include <iostream>
#include <queue>
#include <string>
#include <utility>
#include <vector>

using namespace std;

const int dr[4] = {-1, 1, 0, 0};
const int dc[4] = {0, 0, -1, 1};

vector<vector<int>> grid_bfs(const vector<string>& grid, int sr, int sc) {
    int n = static_cast<int>(grid.size());
    int m = static_cast<int>(grid[0].size());
    vector<vector<int>> dist(n, vector<int>(m, -1));
    queue<pair<int, int>> q;
    dist[sr][sc] = 0;
    q.push({sr, sc});
    while (!q.empty()) {
        auto [r, c] = q.front();
        q.pop();
        for (int dir = 0; dir < 4; ++dir) {
            int nr = r + dr[dir], nc = c + dc[dir];
            if (nr < 0 || nr >= n || nc < 0 || nc >= m) continue;  // outside: no such vertex
            if (grid[nr][nc] == '#' || dist[nr][nc] != -1) continue;  // wall or already found
            dist[nr][nc] = dist[r][c] + 1;
            q.push({nr, nc});
        }
    }
    return dist;
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<string> grid(n);
    for (auto& row : grid) cin >> row;
    int sr, sc;
    cin >> sr >> sc;
    vector<vector<int>> dist = grid_bfs(grid, sr, sc);
    for (int r = 0; r < n; ++r) {
        for (int c = 0; c < m; ++c) cout << dist[r][c] << (c + 1 < m ? ' ' : '\n');
    }
    return 0;
}
