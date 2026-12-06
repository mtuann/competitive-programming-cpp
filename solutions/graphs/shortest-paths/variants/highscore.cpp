// Problem: High Score
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1673
// Topic: shortest paths, Bellman-Ford after a reachability filter (variant of the propagation solution)
// Idea: only rooms that room 1 can reach AND that can reach room n matter: a walk from 1 to n can use exactly those.
// Two BFS (from 1 on the tunnels, from n on the reversed tunnels) mark them; keep only tunnels between useful rooms.
// On the kept tunnels every negative cycle (positive score cycle) is reachable from 1 and reaches n, so it makes the
// answer unbounded. Run Bellman-Ford on weights -x: if some tunnel still improves in round n, print -1.
// Rooms 1..n read directly; O(n m) time, O(n + m) memory.

#include <iostream>
#include <tuple>
#include <vector>

using namespace std;

vector<char> bfs(const vector<vector<int>>& g, int s) {
    vector<char> seen(g.size(), 0);
    vector<int> q = {s};
    seen[s] = 1;
    for (size_t h = 0; h < q.size(); ++h)
        for (int v : g[q[h]])
            if (!seen[v]) seen[v] = 1, q.push_back(v);
    return seen;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<tuple<int, int, long long>> edges(m);
    vector<vector<int>> fwd(n + 1), rev(n + 1);
    for (auto &[a, b, x] : edges) {
        cin >> a >> b >> x;
        x = -x;  // maximum score = minus the shortest distance
        fwd[a].push_back(b);
        rev[b].push_back(a);
    }
    vector<char> from1 = bfs(fwd, 1), toN = bfs(rev, n);
    vector<tuple<int, int, long long>> useful;
    for (auto [a, b, w] : edges)
        if (from1[a] && toN[a] && from1[b] && toN[b]) useful.push_back({a, b, w});

    const long long INF = 4e18;
    vector<long long> dist(n + 1, INF);
    dist[1] = 0;
    for (int round = 1; round <= n; ++round) {
        bool changed = false;
        for (auto [a, b, w] : useful)
            if (dist[a] != INF && dist[a] + w < dist[b]) dist[b] = dist[a] + w, changed = true;
        if (!changed) break;
        if (round == n) {  // still improving after n - 1 rounds: a useful positive-score cycle
            cout << -1 << '\n';
            return 0;
        }
    }
    cout << -dist[n] << '\n';
    return 0;
}
