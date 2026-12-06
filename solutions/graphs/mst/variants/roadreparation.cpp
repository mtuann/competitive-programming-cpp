// Problem: Road Reparation
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1675
// Topic: MST, Prim with a binary heap (variant of the Kruskal solution)
// Idea: grow one tree from city 1; key[v] = the cheapest road from the tree to v, kept in a lazy min-heap (stale
// entries are skipped). Each step adds the city with the smallest key, which is the lightest road across the cut
// (tree, rest), so it belongs to a minimum spanning tree. If fewer than n cities were reached, IMPOSSIBLE.
// Cities 1..n read directly; the total reaches (n - 1) * 1e9 ~ 1e14, so long long. O(m log m) time.
// prim() is templates/graphs/prim.cpp unchanged.

#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

const long long INF = numeric_limits<long long>::max() / 4;

struct Edge {
    int to;
    long long weight;
};

struct PrimResult {
    long long total;
    vector<int> parent;
    bool connected;
};

PrimResult prim(const vector<vector<Edge>> &graph, int root) {
    int n = static_cast<int>(graph.size()) - 1;  // vertices 1..n
    vector<long long> key(n + 1, INF);
    vector<int> parent(n + 1, 0);
    vector<char> in_tree(n + 1, 0);
    priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<pair<long long, int>>> pq;
    key[root] = 0;
    pq.push({0, root});
    long long total = 0;
    int taken = 0;
    while (!pq.empty()) {
        auto [k, u] = pq.top();
        pq.pop();
        if (in_tree[u]) continue;  // stale entry: u joined the tree already
        in_tree[u] = 1;
        total += k;
        ++taken;
        for (const Edge &e : graph[u]) {
            if (!in_tree[e.to] && e.weight < key[e.to]) {
                key[e.to] = e.weight;  // the edge itself, not key[u] + weight
                parent[e.to] = u;
                pq.push({key[e.to], e.to});
            }
        }
    }
    return {total, parent, taken == n};
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<vector<Edge>> graph(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        long long c;
        cin >> a >> b >> c;
        graph[a].push_back({b, c});  // two-way road: both lists
        graph[b].push_back({a, c});
    }
    PrimResult r = prim(graph, 1);
    if (r.connected) cout << r.total << '\n';
    else cout << "IMPOSSIBLE\n";
    return 0;
}
