// Brute force for Journeys: list every road (x, y) of every line in an adjacency matrix, then a plain BFS from P.
// O(m n^2 + n^2); for n <= 50.
#include <cstdio>
#include <queue>
#include <vector>
using namespace std;

int main() {
    int n, m, P;
    scanf("%d %d %d", &n, &m, &P);
    vector<vector<bool>> road(n + 1, vector<bool>(n + 1, false));
    for (int i = 0; i < m; ++i) {
        int a, b, c, d;
        scanf("%d %d %d %d", &a, &b, &c, &d);
        for (int x = a; x <= b; ++x)
            for (int y = c; y <= d; ++y) road[x][y] = road[y][x] = true;
    }
    vector<int> dist(n + 1, -1);
    queue<int> q;
    dist[P] = 0, q.push(P);
    while (!q.empty()) {
        int x = q.front();
        q.pop();
        for (int y = 1; y <= n; ++y)
            if (road[x][y] && dist[y] < 0) dist[y] = dist[x] + 1, q.push(y);
    }
    for (int v = 1; v <= n; ++v) printf("%d\n", dist[v]);
    return 0;
}
