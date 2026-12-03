// Problem: Minimum Path Cover (最小路径覆盖问题)
// Judge: Luogu P2764 (special judge)
// Source URL: https://www.luogu.com.cn/problem/P2764
// Topic: minimum vertex-disjoint path cover of a DAG = n - maximum bipartite matching
// Idea: split every vertex v into an "out" copy (left) and an "in" copy (right); an edge u -> v of the DAG becomes
// left u - right v. A set of path edges is exactly a matching (each vertex leaves once and is entered once), and
// every chosen edge joins two paths into one, so paths = n - matched edges. Kuhn's augmenting paths find a maximum
// matching; the paths start at the vertices nobody enters (prv[v] == 0) and follow nxt.
// Vertices are 1..n and read directly. O(n * (n + m)) time, O(n + m) memory; n <= 150, m <= 6000.
// Output: one path per line, then the number of paths (any minimum cover is accepted).

#include <iostream>
#include <vector>

using namespace std;

struct PathCover {
    vector<int> nxt, prv;
    vector<vector<int>> paths;
};

bool augment(int u, const vector<vector<int>>& adj, vector<int>& nxt, vector<int>& prv, vector<int>& seen, int stamp) {
    for (int v : adj[u]) {
        if (seen[v] == stamp) continue;
        seen[v] = stamp;
        if (prv[v] == 0 || augment(prv[v], adj, nxt, prv, seen, stamp)) {
            nxt[u] = v;
            prv[v] = u;
            return true;
        }
    }
    return false;
}

PathCover min_path_cover(const vector<vector<int>>& adj) {
    int n = static_cast<int>(adj.size()) - 1;
    PathCover r;
    r.nxt.assign(n + 1, 0);
    r.prv.assign(n + 1, 0);
    vector<int> seen(n + 1, 0);
    for (int u = 1; u <= n; ++u) augment(u, adj, r.nxt, r.prv, seen, u);
    for (int s = 1; s <= n; ++s) {
        if (r.prv[s] != 0) continue;
        vector<int> path;
        for (int v = s; v != 0; v = r.nxt[v]) path.push_back(v);
        r.paths.push_back(path);
    }
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
    }
    PathCover r = min_path_cover(adj);
    for (const auto& p : r.paths) {
        for (size_t i = 0; i < p.size(); ++i) cout << p[i] << (i + 1 < p.size() ? ' ' : '\n');
    }
    cout << r.paths.size() << '\n';
    return 0;
}
