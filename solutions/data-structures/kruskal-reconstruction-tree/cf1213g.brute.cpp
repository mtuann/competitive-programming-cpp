// Brute force for CF 1213G Path Queries: a DFS from every vertex gives the largest edge on the path to
// every other vertex; count the pairs per query. O(n^2 + m * n^2); small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> g(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int u, v, w;
        cin >> u >> v >> w;
        g[u].push_back({v, w});
        g[v].push_back({u, w});
    }
    vector<int> mx;  // path maxima of all pairs u < v
    for (int s = 1; s <= n; ++s) {
        vector<int> best(n + 1, -1), st = {s};
        best[s] = 0;
        while (!st.empty()) {
            int u = st.back();
            st.pop_back();
            for (auto [v, w] : g[u])
                if (best[v] < 0) best[v] = max(best[u], w), st.push_back(v);
        }
        for (int t = s + 1; t <= n; ++t) mx.push_back(best[t]);
    }
    for (int i = 0; i < m; ++i) {
        int q;
        cin >> q;
        long long c = 0;
        for (int x : mx) c += x <= q;
        cout << c << (i + 1 < m ? ' ' : '\n');
    }
    return 0;
}
