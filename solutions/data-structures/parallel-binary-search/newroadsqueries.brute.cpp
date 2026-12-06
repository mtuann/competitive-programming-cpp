// Brute force for CSES 2101 New Roads Queries: for each query, rebuild the components after each day
// (BFS over the roads of days 1..t) until a and b are connected. O(q * m * (n + m)); small tests only.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m, q;
    cin >> n >> m >> q;
    vector<int> ra(m + 1), rb(m + 1);
    for (int t = 1; t <= m; ++t) cin >> ra[t] >> rb[t];
    while (q--) {
        int a, b;
        cin >> a >> b;
        int ans = -1;
        for (int t = 0; t <= m && ans < 0; ++t) {
            vector<vector<int>> g(n + 1);
            for (int s = 1; s <= t; ++s) g[ra[s]].push_back(rb[s]), g[rb[s]].push_back(ra[s]);
            vector<int> seen(n + 1, 0), st = {a};
            seen[a] = 1;
            while (!st.empty()) {
                int u = st.back();
                st.pop_back();
                for (int v : g[u])
                    if (!seen[v]) seen[v] = 1, st.push_back(v);
            }
            if (seen[b]) ans = t;
        }
        cout << ans << '\n';
    }
    return 0;
}
