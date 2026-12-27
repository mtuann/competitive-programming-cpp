// Template: Floyd-Warshall
// Signal: all-pairs shortest paths on a small graph (n up to about 500), or closure-style DP over "allowed middle vertices".
// Assumes: vertices 1..n; dist is an (n + 1) x (n + 1) matrix (row and column 0 unused) with dist[i][i] = 0,
//          dist[i][j] = the lightest edge i -> j, INF when there is none; negative edges allowed.
// Exposes: floyd_warshall(dist): afterwards dist[i][j] is the shortest i -> j distance (INF = unreachable);
//          some dist[i][i] < 0 exactly when the graph has a negative cycle (then entries through it mean nothing).
// Complexity: O(n^3) time, O(n^2) memory.
// Main trap: k must be the OUTER loop; and the INF guards stop INF + INF and INF + (negative) from looking like a path.
// Demo input: n m, then m directed edges "a b w" (1 <= a, b <= n).
// Demo output: the n x n distance matrix (INF = unreachable), then 1 if some vertex lies on a negative cycle, else 0.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/shortest-paths/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/shortest-paths/shortestroutesii/

#include <iostream>
#include <limits>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

void floyd_warshall(vector<vector<long long>> &dist) {
    int n = static_cast<int>(dist.size()) - 1;  // vertices 1..n
    for (int k = 1; k <= n; ++k) {              // now k may be used as a middle vertex
        for (int i = 1; i <= n; ++i) {
            if (dist[i][k] == INF) continue;
            for (int j = 1; j <= n; ++j) {
                if (dist[k][j] == INF) continue;
                long long through_k = dist[i][k] + dist[k][j];
                if (through_k < dist[i][j]) dist[i][j] = through_k < -INF ? -INF : through_k;  // clamp: no overflow
            }
        }
    }
}

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<long long>> dist(n + 1, vector<long long>(n + 1, INF));
    for (int v = 1; v <= n; ++v) dist[v][v] = 0;
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long w;
        cin >> a >> b >> w;
        if (w < dist[a][b]) dist[a][b] = w;  // keep the lightest of parallel edges
    }
    floyd_warshall(dist);
    bool negative_cycle = false;
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= n; ++j) {
            if (dist[i][j] == INF) cout << "INF";
            else cout << dist[i][j];
            cout << (j < n ? ' ' : '\n');
        }
        if (dist[i][i] < 0) negative_cycle = true;
    }
    cout << negative_cycle << '\n';
    return 0;
}
