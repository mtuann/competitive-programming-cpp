// Brute force for Library Checker "Chromatic Number": for k = 1, 2, ... try to color the vertices in order of
// decreasing degree by backtracking (a new color only as the next unused one). Independent of inclusion-exclusion.
#include <algorithm>
#include <cstdio>
#include <numeric>
#include <vector>
using namespace std;

int n;
vector<vector<int>> g;
vector<int> order, col;

bool dfs(int i, int k, int used) {
    if (i == n) return true;
    int v = order[i];
    for (int c = 0; c < k && c <= used; ++c) {
        bool ok = true;
        for (int u : g[v])
            if (col[u] == c) { ok = false; break; }
        if (!ok) continue;
        col[v] = c;
        if (dfs(i + 1, k, max(used, c + 1))) return true;
        col[v] = -1;
    }
    return false;
}

int main() {
    int m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    g.assign(n, {});
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        g[u].push_back(v), g[v].push_back(u);
    }
    order.resize(n);
    iota(order.begin(), order.end(), 0);
    stable_sort(order.begin(), order.end(), [](int a, int b) { return g[a].size() > g[b].size(); });
    for (int k = 1; k <= n; ++k) {
        col.assign(n, -1);
        if (dfs(0, k, 0)) {
            printf("%d\n", k);
            return 0;
        }
    }
    return 0;
}
