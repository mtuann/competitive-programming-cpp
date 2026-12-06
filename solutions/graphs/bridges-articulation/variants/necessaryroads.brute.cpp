// Brute force for CSES 2076 Necessary Roads: delete each road in turn and check with a BFS whether every
// city is still reachable from city 1. O(m * (n + m)). Prints the same format as the solution
// (bridges as "a b" with a < b, sorted).
#include <algorithm>
#include <iostream>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<pair<int, int>> e(m);
    for (auto &[a, b] : e) cin >> a >> b;
    vector<pair<int, int>> ans;
    for (int skip = 0; skip < m; ++skip) {
        vector<vector<int>> adj(n + 1);
        for (int i = 0; i < m; ++i)
            if (i != skip) adj[e[i].first].push_back(e[i].second), adj[e[i].second].push_back(e[i].first);
        vector<char> seen(n + 1, 0);
        queue<int> q;
        q.push(1), seen[1] = 1;
        int cnt = 1;
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            for (int w : adj[v])
                if (!seen[w]) seen[w] = 1, ++cnt, q.push(w);
        }
        if (cnt < n) ans.push_back({min(e[skip].first, e[skip].second), max(e[skip].first, e[skip].second)});
    }
    sort(ans.begin(), ans.end());
    cout << ans.size() << '\n';
    for (auto [a, b] : ans) cout << a << ' ' << b << '\n';
    return 0;
}
