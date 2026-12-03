// Brute force for Library Checker Dominator Tree, O(n * (n + m)): for every vertex d != s, delete it and search from
// s; the vertices that were reachable and are not any more are the ones d dominates. Then idom(v) is the strict
// dominator of v that is dominated by all the others, i.e. the one with the most strict dominators itself.
// Vertices 0..n-1 as in the statement; unreachable -1, the root prints itself.
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m, s;
    cin >> n >> m >> s;
    vector<vector<int>> g(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        g[a].push_back(b);
    }
    auto reach = [&](int banned) {
        vector<char> vis(n, 0);
        vector<int> q;
        if (s != banned) vis[s] = 1, q.push_back(s);
        for (size_t i = 0; i < q.size(); ++i)
            for (int w : g[q[i]])
                if (w != banned && !vis[w]) vis[w] = 1, q.push_back(w);
        return vis;
    };
    vector<char> all = reach(-1);
    vector<vector<char>> dom(n, vector<char>(n, 0));  // dom[d][v] = d strictly dominates v
    for (int v = 0; v < n; ++v)
        if (all[v] && v != s) dom[s][v] = 1;
    for (int d = 0; d < n; ++d) {
        if (d == s || !all[d]) continue;
        vector<char> without = reach(d);
        for (int v = 0; v < n; ++v)
            if (v != d && all[v] && !without[v]) dom[d][v] = 1;
    }
    vector<int> cnt(n, 0);
    for (int d = 0; d < n; ++d)
        for (int v = 0; v < n; ++v) cnt[v] += dom[d][v];
    for (int v = 0; v < n; ++v) {
        int p = -1;
        if (v == s) p = s;
        else if (all[v])
            for (int d = 0; d < n; ++d)
                if (dom[d][v] && (p < 0 || cnt[d] > cnt[p])) p = d;
        cout << p << (v + 1 < n ? ' ' : '\n');
    }
}
