// Brute force for CSES 1683 Planets and Kingdoms: transitive closure by Floyd-Warshall (O(n^3)); planets u and v
// share a kingdom iff each reaches the other. Kingdoms are numbered by their smallest planet, in increasing order.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<char>> r(n + 1, vector<char>(n + 1, 0));
    for (int v = 1; v <= n; ++v) r[v][v] = 1;
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        r[a][b] = 1;
    }
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j)
                if (r[i][k] && r[k][j]) r[i][j] = 1;
    vector<int> id(n + 1, 0);
    int cnt = 0;
    for (int v = 1; v <= n; ++v) {
        if (id[v]) continue;
        id[v] = ++cnt;
        for (int u = v + 1; u <= n; ++u)
            if (r[v][u] && r[u][v]) id[u] = cnt;
    }
    cout << cnt << '\n';
    for (int v = 1; v <= n; ++v) cout << id[v] << (v < n ? ' ' : '\n');
    return 0;
}
