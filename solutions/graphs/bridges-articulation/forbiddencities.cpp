// Problem: Forbidden Cities
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1705
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/forbiddencities/
// Limits: 1 <= n <= 1e5, 1 <= m <= 2e5, 1 <= q <= 1e5; the graph is connected; print YES / NO per query.
// Idea: build the block-cut tree (vertex nodes 1..n, block nodes n + 1 ...). Some a-b route avoids c unless the
// vertex node c lies on the tree path from a to b, that is dist(a, c) + dist(c, b) == dist(a, b); this also
// covers c = a and c = b (distance 0).
// Distances in the tree come from binary-lifting LCA. BlockCutTree is templates/graphs/block-cut-tree.cpp.

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct BlockCutTree {
    int n, m = 0;
    vector<vector<pair<int, int>>> adj;  // adj[v] = {neighbor, edge id}
    vector<int> tin, low;
    vector<char> is_cut;
    vector<vector<int>> blocks;  // vertex lists
    vector<vector<int>> tree;    // 1..n vertices, n + 1 + b block b

    explicit BlockCutTree(int n) : n(n), adj(n + 1) {}

    void add_edge(int u, int v) {
        if (u != v) {
            adj[u].push_back({v, m});
            adj[v].push_back({u, m});
        }
        ++m;  // a self-loop still uses an id, so ids stay the input order
    }

    int nodes() const { return n + 1 + (int)blocks.size(); }

    void build() {
        tin.assign(n + 1, -1);
        low.assign(n + 1, -1);
        is_cut.assign(n + 1, 0);
        blocks.clear();
        vector<int> parent_edge(n + 1, -1), it(n + 1, 0), children(n + 1, 0), st, vst;
        int timer = 0;
        for (int root = 1; root <= n; ++root) {
            if (tin[root] != -1) continue;
            tin[root] = low[root] = timer++;
            st.push_back(root);
            vst.push_back(root);
            while (!st.empty()) {
                int v = st.back();
                if (it[v] < (int)adj[v].size()) {
                    auto [to, id] = adj[v][it[v]++];
                    if (id == parent_edge[v]) continue;       // the edge we came down by
                    if (tin[to] == -1) {                       // tree edge: go down
                        parent_edge[to] = id;
                        ++children[v];
                        tin[to] = low[to] = timer++;
                        st.push_back(to);
                        vst.push_back(to);
                    } else {
                        low[v] = min(low[v], tin[to]);         // back edge (or the same edge seen from above)
                    }
                    continue;
                }
                st.pop_back();                                 // v is finished: low[v] is final
                if (st.empty()) {                              // v is the root
                    if (children[v] >= 2) is_cut[v] = 1;
                    vst.pop_back();                            // only the root is left on vst
                    continue;
                }
                int p = st.back();
                low[p] = min(low[p], low[v]);
                if (low[v] >= tin[p]) {                        // p separates the subtree of v: one block
                    if (p != root) is_cut[p] = 1;
                    vector<int> block;
                    while (true) {
                        int x = vst.back();
                        vst.pop_back();
                        block.push_back(x);
                        if (x == v) break;
                    }
                    block.push_back(p);                        // p stays on vst
                    blocks.push_back(block);
                }
            }
        }
        tree.assign(nodes(), {});
        for (int b = 0; b < (int)blocks.size(); ++b)
            for (int x : blocks[b]) {
                tree[n + 1 + b].push_back(x);
                tree[x].push_back(n + 1 + b);
            }
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    BlockCutTree g(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        g.add_edge(a, b);
    }
    g.build();

    // binary lifting on the tree, rooted at vertex node 1 (the graph is connected, so the tree is too)
    int N = g.nodes(), LOG = 1;
    while ((1 << LOG) < N) ++LOG;
    vector<vector<int>> up(LOG, vector<int>(N, 1));
    vector<int> depth(N, -1), order{1};
    depth[1] = 0;
    for (size_t h = 0; h < order.size(); ++h) {
        int x = order[h];
        for (int y : g.tree[x])
            if (depth[y] == -1) {
                depth[y] = depth[x] + 1;
                up[0][y] = x;
                order.push_back(y);
            }
    }
    for (int j = 1; j < LOG; ++j)
        for (int x = 1; x < N; ++x) up[j][x] = up[j - 1][up[j - 1][x]];
    auto lca = [&](int x, int y) {
        if (depth[x] < depth[y]) swap(x, y);
        for (int j = LOG - 1; j >= 0; --j)
            if (depth[x] - (1 << j) >= depth[y]) x = up[j][x];
        if (x == y) return x;
        for (int j = LOG - 1; j >= 0; --j)
            if (up[j][x] != up[j][y]) x = up[j][x], y = up[j][y];
        return up[0][x];
    };
    auto dist = [&](int x, int y) { return depth[x] + depth[y] - 2 * depth[lca(x, y)]; };

    while (q--) {
        int a, b, c;
        cin >> a >> b >> c;
        // c on the tree path (c = a or c = b included): every route visits c
        bool ok = dist(a, c) + dist(c, b) != dist(a, b);
        cout << (ok ? "YES" : "NO") << '\n';
    }
    return 0;
}
