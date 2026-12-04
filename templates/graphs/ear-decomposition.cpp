// Template: chain decomposition (J. M. Schmidt 2013): bridges, 2-edge- and 2-vertex-connectivity, (open) ear decompositions
// Signal: "build the graph from a cycle by adding paths", "is every edge / vertex on a cycle with ...", a proof or
//         an algorithm that handles a 2-edge-connected graph one cycle or one path at a time (IOI 2017 Simurgh),
//         st-numberings and bipolar orientations, strong orientations (Robbins).
// Assumes: a SIMPLE undirected graph (no loops, no parallel edges), vertices 1..n. Definitions as in Schmidt's paper:
//          2-edge-connected = connected, at least 2 vertices, no bridge; 2-connected = connected, at least 3 vertices,
//          no cut vertex.
// Exposes: EarDecomp g(n); g.add_edge(u, v) (edge ids 0..m-1 in order); g.build() runs one DFS and fills
//          tin (preorder, -1 if not reached from vertex 1), par, par_edge, and chains: chain i is a list of vertices
//          v0, v1, ..., vk (v0 is the vertex the back edge starts from, vk the first vertex already visited) with
//          chain_edges[i] its k edge ids; in_chain[e]. Then connected, is_bridge(e), two_edge_connected,
//          two_connected (Schmidt: no edge outside the chains; and only chain 0 is a cycle, minimum degree 2).
//          When two_edge_connected, the chains in order ARE an ear decomposition (chain 0 a cycle); when two_connected,
//          an open one.
// Complexity: O(n + m) time and memory; iterative DFS (no recursion).
// Main trap: starting chains in an order that is not the DFS preorder (an ear then may hang off vertices no
//            earlier ear contains); walking a back edge from the descendant instead of from the ancestor; reading
//            "only chain 0 is a cycle" as enough for 2-connectivity when some edge is a bridge.
// Demo input: "n m" then m edges "u v".
// Demo output: "2-connected", "2-edge-connected", or "not 2-edge-connected", then the number of chains and each chain
//              as its vertex list.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/bridges-articulation/#ear-decompositions-and-chains

#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct EarDecomp {
    int n;
    vector<vector<pair<int, int>>> adj;  // (neighbor, edge id)
    vector<pair<int, int>> edges;
    vector<int> tin, par, par_edge, order;
    vector<vector<int>> chains, chain_edges;
    vector<char> in_chain;
    bool connected = false, two_edge_connected = false, two_connected = false;

    explicit EarDecomp(int n) : n(n), adj(n + 1) {}
    void add_edge(int u, int v) {
        adj[u].push_back({v, (int)edges.size()});
        adj[v].push_back({u, (int)edges.size()});
        edges.push_back({u, v});
    }
    bool is_bridge(int e) const { return !in_chain[e]; }

    void build() {
        int m = (int)edges.size();
        tin.assign(n + 1, -1), par.assign(n + 1, 0), par_edge.assign(n + 1, -1), order.clear();
        chains.clear(), chain_edges.clear(), in_chain.assign(m, 0);
        // iterative DFS from vertex 1: preorder in `order`, tree edges by par / par_edge
        vector<size_t> it(n + 1, 0);
        vector<int> st{1};
        tin[1] = 0, order.push_back(1);
        while (!st.empty()) {
            int v = st.back();
            if (it[v] == adj[v].size()) { st.pop_back(); continue; }
            auto [to, id] = adj[v][it[v]++];
            if (tin[to] != -1) continue;
            tin[to] = (int)order.size(), par[to] = v, par_edge[to] = id, order.push_back(to), st.push_back(to);
        }
        connected = (int)order.size() == n;
        // chains: for v in preorder, for every back edge v - w with w a descendant (tin[w] > tin[v]), walk
        // v -> w, then up the tree from w until a vertex already visited
        vector<char> visited(n + 1, 0);
        for (int v : order)
            for (auto [w, id] : adj[v]) {
                if (tin[w] <= tin[v] || par_edge[w] == id) continue;  // not a back edge going down from v
                vector<int> cv{v}, ce{id};
                visited[v] = 1;
                int x = w;
                while (!visited[x]) {
                    visited[x] = 1;
                    cv.push_back(x), ce.push_back(par_edge[x]);
                    x = par[x];
                }
                cv.push_back(x);
                for (int e : ce) in_chain[e] = 1;
                chains.push_back(cv), chain_edges.push_back(ce);
            }
        two_edge_connected = connected && n >= 2 && count(in_chain.begin(), in_chain.end(), 0) == 0;
        bool one_cycle = true, min_deg2 = true;
        for (size_t i = 1; i < chains.size(); ++i) one_cycle &= chains[i].front() != chains[i].back();
        for (int v = 1; v <= n; ++v) min_deg2 &= adj[v].size() >= 2;
        two_connected = connected && n >= 3 && min_deg2 && !chains.empty() && one_cycle;  // Schmidt, Theorem 3
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    EarDecomp g(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        g.add_edge(u, v);
    }
    g.build();
    cout << (g.two_connected ? "2-connected" : g.two_edge_connected ? "2-edge-connected" : "not 2-edge-connected") << '\n';
    cout << g.chains.size() << '\n';
    for (auto &c : g.chains) {
        for (size_t i = 0; i < c.size(); ++i) cout << c[i] << (i + 1 < c.size() ? ' ' : '\n');
    }
    return 0;
}
