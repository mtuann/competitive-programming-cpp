// Template: Bridges, articulation points and biconnected components (low-link, iterative DFS)
// Signal: undirected graph; "critical road / city", "still connected after removing one edge / vertex",
//   2-edge / 2-vertex connectivity, bridge tree or block-cut tree.
// Assumes: undirected graph, vertices 1..n (arrays of size n + 1, index 0 unused), edges read directly;
//   edges get ids 0..m-1 in input order, so parallel edges are handled; self-loops are ignored;
//   the graph may be disconnected (one DFS per component).
// Exposes: Lowlink(n), add_edge(u, v), build(); then tin[v], low[v] (DFS times from 0), bridges (edge ids),
//   is_cut[v], blocks (vertex lists of the vertex-biconnected components that contain an edge).
// Complexity: O(n + m) time, O(n + m) memory; iterative, so a path of 10^6 vertices cannot overflow the stack.
// Main trap: bridge test is low[child] > tin[v] (strict); cut test is low[child] >= tin[v] for a non-root v;
//   the root is a cut vertex only when it has at least two DFS children.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bridges-articulation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/bridges-articulation/necessaryroads/

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct Lowlink {
    int n;
    vector<vector<pair<int, int>>> adj;  // adj[v] = {neighbour, edge id}
    vector<pair<int, int>> edges;
    vector<int> tin, low, bridges;
    vector<char> is_cut;
    vector<vector<int>> blocks;

    explicit Lowlink(int n) : n(n), adj(n + 1) {}

    void add_edge(int u, int v) {
        adj[u].push_back({v, (int)edges.size()});
        adj[v].push_back({u, (int)edges.size()});
        edges.push_back({u, v});
    }

    void build() {
        tin.assign(n + 1, -1);
        low.assign(n + 1, -1);
        is_cut.assign(n + 1, 0);
        bridges.clear();
        blocks.clear();
        seen.assign(n + 1, -1);
        vector<int> parent_edge(n + 1, -1), it(n + 1, 0), children(n + 1, 0), st, edge_st;
        int timer = 0;
        for (int root = 1; root <= n; ++root) {
            if (tin[root] != -1) continue;
            tin[root] = low[root] = timer++;
            st.push_back(root);
            while (!st.empty()) {
                int v = st.back();
                if (it[v] < (int)adj[v].size()) {
                    auto [to, id] = adj[v][it[v]++];
                    if (id == parent_edge[v]) continue;      // the edge we came down by
                    if (tin[to] == -1) {                      // tree edge: go down
                        parent_edge[to] = id;
                        ++children[v];
                        edge_st.push_back(id);
                        tin[to] = low[to] = timer++;
                        st.push_back(to);
                    } else if (tin[to] < tin[v]) {            // back edge to an ancestor
                        low[v] = min(low[v], tin[to]);
                        edge_st.push_back(id);
                    }
                    continue;
                }
                st.pop_back();                                // v is finished: low[v] is final
                if (st.empty()) {                             // v is the root
                    if (children[v] >= 2) is_cut[v] = 1;
                    continue;
                }
                int p = st.back();                            // the DFS parent of v
                low[p] = min(low[p], low[v]);
                if (low[v] > tin[p]) bridges.push_back(parent_edge[v]);
                if (low[v] >= tin[p]) {
                    if (p != root) is_cut[p] = 1;
                    pop_block(edge_st, parent_edge[v]);
                }
            }
        }
    }

private:
    vector<int> seen;

    // Pops the edges of one block, down to and including the tree edge `stop`.
    void pop_block(vector<int>& edge_st, int stop) {
        int stamp = (int)blocks.size();
        vector<int> block;
        while (true) {
            int e = edge_st.back();
            edge_st.pop_back();
            for (int x : {edges[e].first, edges[e].second}) {
                if (seen[x] != stamp) {
                    seen[x] = stamp;
                    block.push_back(x);
                }
            }
            if (e == stop) break;
        }
        blocks.push_back(block);
    }
};

// Demo: reads "n m" and m edges "u v"; prints the bridges, the cut vertices and the blocks.
int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    Lowlink g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g.add_edge(u, v);
    }
    g.build();
    cout << "bridges " << g.bridges.size() << '\n';
    for (int id : g.bridges) cout << g.edges[id].first << ' ' << g.edges[id].second << '\n';
    cout << "cut vertices:";
    for (int v = 1; v <= n; ++v)
        if (g.is_cut[v]) cout << ' ' << v;
    cout << "\nblocks " << g.blocks.size() << '\n';
    for (auto block : g.blocks) {
        sort(block.begin(), block.end());
        for (size_t i = 0; i < block.size(); ++i) cout << block[i] << (i + 1 < block.size() ? ' ' : '\n');
    }
    return 0;
}
