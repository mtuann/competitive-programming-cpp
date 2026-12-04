// Template: Block-cut tree (biconnected components with a vertex stack, iterative DFS)
// Signal: undirected graph; "every route from a to b passes through c", "can a reach b avoiding city c?",
//   path queries over cut vertices / blocks, DP or LCA on the structure of the 2-vertex-connected pieces.
// Assumes: undirected graph, vertices 1..n (arrays of size n + 1, index 0 unused); parallel edges allowed;
//   self-loops are ignored; the graph may be disconnected (one DFS per component, the result is a forest).
// Exposes: BlockCutTree(n), add_edge(u, v), build(); then is_cut[v], blocks (vertex list of every block = every
//   biconnected component with at least one edge), and tree: nodes 1..n are the vertices, node n + 1 + b is
//   block b, with an edge between a vertex node and every block that contains it (nodes() = n + 1 + blocks).
// Complexity: O(n + m) time and memory; iterative, so a path of 10^6 vertices cannot overflow the stack.
// Main trap: when a child v of p finishes with low[v] >= tin[p], pop the vertex stack down to v (inclusive)
//   and add p WITHOUT popping it: p is also in the blocks above it. Popping p loses it there.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bridges-articulation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/forbiddencities/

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

// Demo: reads "n m" and m edges "u v"; prints the cut vertices, the blocks and the tree edges.
int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    BlockCutTree g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g.add_edge(u, v);
    }
    g.build();
    cout << "cut vertices:";
    for (int v = 1; v <= n; ++v)
        if (g.is_cut[v]) cout << ' ' << v;
    cout << "\nblocks " << g.blocks.size() << '\n';
    for (auto block : g.blocks) {
        sort(block.begin(), block.end());
        for (size_t i = 0; i < block.size(); ++i) cout << block[i] << (i + 1 < block.size() ? ' ' : '\n');
    }
    cout << "tree edges:\n";
    for (int b = 0; b < (int)g.blocks.size(); ++b)
        for (int x : g.tree[n + 1 + b]) cout << 'B' << b + 1 << ' ' << x << '\n';
    return 0;
}
