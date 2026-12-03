// Brute force for CSES 2077 Necessary Cities: delete each city in turn (with its roads) and check with a
// BFS whether the other n - 1 cities are still connected. O(n * (n + m)). Prints the cities in increasing order.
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
    vector<int> ans;
    for (int x = 1; x <= n; ++x) {
        vector<vector<int>> adj(n + 1);
        for (auto [a, b] : e)
            if (a != x && b != x) adj[a].push_back(b), adj[b].push_back(a);
        int s = x == 1 ? 2 : 1;
        vector<char> seen(n + 1, 0);
        queue<int> q;
        q.push(s), seen[s] = 1;
        int cnt = 1;
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            for (int w : adj[v])
                if (!seen[w]) seen[w] = 1, ++cnt, q.push(w);
        }
        if (cnt < n - 1) ans.push_back(x);
    }
    cout << ans.size() << '\n';
    for (size_t i = 0; i < ans.size(); ++i) cout << ans[i] << (i + 1 < ans.size() ? ' ' : '\n');
    if (ans.empty()) cout << '\n';
    return 0;
}
