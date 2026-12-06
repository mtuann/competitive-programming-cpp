// Problem: Necessary Roads (covering-count version, no low-link)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2076
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/necessaryroads/
// Idea: in a DFS tree of an undirected graph every non-tree road joins a vertex to one of its ancestors and
// covers the tree path between them. A road is necessary iff it is a tree road covered by no non-tree road.
// Count with a difference on the tree: cnt[lower end] += 1, cnt[upper end] -= 1 for each non-tree road, then
// cover[v] = the sum of cnt over the subtree of v = the number of non-tree roads passing over the road
// parent(v) - v. Cities are 1..n, read directly; bridges are printed as "a b" with a < b, sorted.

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
    vector<pair<int, int>> road(m);
    vector<vector<pair<int, int>>> adj(n + 1);  // {neighbor, road id}
    for (int id = 0; id < m; ++id) {
        auto &[a, b] = road[id];
        cin >> a >> b;
        adj[a].push_back({b, id});
        adj[b].push_back({a, id});
    }

    // iterative DFS from city 1 (the graph is connected): parent, parent_edge, depth, preorder
    vector<int> parent(n + 1, 0), parent_edge(n + 1, -1), depth(n + 1, -1), it(n + 1, 0), order, st{1};
    depth[1] = 0;
    order.push_back(1);
    while (!st.empty()) {
        int v = st.back();
        if (it[v] < (int)adj[v].size()) {
            auto [to, id] = adj[v][it[v]++];
            if (depth[to] == -1) {
                depth[to] = depth[v] + 1;
                parent[to] = v;
                parent_edge[to] = id;
                order.push_back(to);
                st.push_back(to);
            }
            continue;
        }
        st.pop_back();
    }

    vector<long long> cover(n + 1, 0);
    for (int id = 0; id < m; ++id) {
        auto [a, b] = road[id];
        if (parent_edge[a] == id || parent_edge[b] == id) continue;  // a tree road
        if (depth[a] < depth[b]) swap(a, b);                        // a is the lower end
        ++cover[a];
        --cover[b];
    }
    for (int i = n - 1; i > 0; --i) cover[parent[order[i]]] += cover[order[i]];  // children before parents

    vector<pair<int, int>> bridges;
    for (int v = 2; v <= n; ++v)
        if (cover[v] == 0) bridges.push_back({min(v, parent[v]), max(v, parent[v])});
    sort(bridges.begin(), bridges.end());
    cout << bridges.size() << '\n';
    for (auto [a, b] : bridges) cout << a << ' ' << b << '\n';
    return 0;
}
