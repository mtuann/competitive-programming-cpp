// Problem: Mail Delivery
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1691
// Topic: Eulerian cycle, Hierholzer, degree parity
// Idea: an Eulerian cycle exists iff every degree is even and all streets are connected; the route must
// start at crossroad 1. Check the degrees, run iterative Hierholzer from 1 with one edge id per street,
// and accept only when the route has m + 1 crossroads (otherwise some street was never reached).
// Crossroads are 1..n, read directly.

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<pair<int, int>>> adj(n + 1);  // {neighbour, street id}
    vector<int> deg(n + 1, 0);
    for (int id = 0; id < m; ++id) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back({b, id});
        adj[b].push_back({a, id});
        ++deg[a], ++deg[b];
    }

    for (int v = 1; v <= n; ++v)
        if (deg[v] % 2) {
            cout << "IMPOSSIBLE\n";
            return 0;
        }

    vector<int> ptr(n + 1, 0), st = {1}, route;
    vector<char> used(m, 0);
    while (!st.empty()) {
        int v = st.back();
        while (ptr[v] < (int)adj[v].size() && used[adj[v][ptr[v]].second]) ++ptr[v];
        if (ptr[v] == (int)adj[v].size()) {
            route.push_back(v);
            st.pop_back();
        } else {
            auto [to, id] = adj[v][ptr[v]++];
            used[id] = 1;
            st.push_back(to);
        }
    }

    if ((int)route.size() != m + 1) {  // a street not connected to crossroad 1
        cout << "IMPOSSIBLE\n";
        return 0;
    }
    reverse(route.begin(), route.end());
    for (int i = 0; i <= m; ++i) cout << route[i] << (i == m ? '\n' : ' ');
    return 0;
}
