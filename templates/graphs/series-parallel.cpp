// Template: two-terminal series-parallel graphs: recognition by reductions, the decomposition tree, DPs on it
// Signal: "every vertex lies on some s-t path and no two vertices can be visited in both orders", circuits of
//         resistors in series and in parallel, "the graph is built by series and parallel composition", a NP-hard
//         problem (independent set, coloring, ...) on a graph promised to be series-parallel.
// Assumes: vertices 1..n, terminals s != t, edges as pairs (parallel edges allowed, no loops). The graph is
//          series-parallel with terminals s, t when repeated reductions end at the single edge s - t:
//          parallel: two edges between x and y become one; series: a vertex v != s, t with exactly two edges,
//          to x != y, is removed and its two edges become one edge x - y.
// Exposes: SPDecomp sp; sp.build(n, edges, s, t) returns true iff the graph is series-parallel and then fills the
//          decomposition tree: nodes 0..m-1 are the input edges (leaves), later nodes are 'S' (children l, r, middle
//          vertex mid) or 'P' (children l, r); every node is the edge between its terminals a, b of the graph
//          reduced so far; root covers the whole graph; the tree has 2m - 1 nodes. DPs on the tree:
//          max_independent_set(sp, w); spanning_trees(sp, mod) = {trees, 2-forests that separate s and t}, their
//          quotient forests / trees is the resistance for unit resistors; resistance(sp, r) for resistors r[edge].
//          treewidth_at_most_2(n, edges): the same reductions without terminals (any graph, loops allowed).
// Complexity: O((n + m) log n) time (one std::map or std::set of neighbors per vertex), O(n + m) memory, no recursion.
// Main trap: removing a terminal of degree 2 (s and t are never contracted); forgetting that a vertex left with one
//            edge or none blocks the reduction (the graph is then not series-parallel); merging a series edge into an
//            existing one without updating the degrees of its ends. s = t is not a two-terminal graph: build
//            returns false, as it does for a loop and for an isolated vertex.
// Demo input: ICPC APC 2026 G Extra Transition, first task only: t test cases, each "n m", the weights w_1..w_n, then
//             m edges; terminals 1 and n.
// Demo output: per test case "bad" if the network is not series-parallel, else "good".
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/series-parallel-graphs/

#include <algorithm>
#include <array>
#include <cstdio>
#include <iostream>
#include <map>
#include <queue>
#include <set>
#include <utility>
#include <vector>

using namespace std;

struct SPDecomp {
    struct Node {
        char type;      // 'E' input edge, 'S' series, 'P' parallel
        int a, b;       // terminals: the node is an edge a - b of the reduced graph
        int l, r, mid;  // children (S: l is a - mid, r is mid - b; P: both a - b up to orientation)
    };
    vector<Node> nodes;
    int root = -1;

    bool build(int n, const vector<pair<int, int>> &edges, int s, int t) {
        nodes.clear();
        root = -1;
        vector<map<int, int>> adj(n + 1);  // adj[v][x] = the node that is the current edge v - x
        queue<int> q;
        auto add = [&](int x, int y, int id) {  // add edge node id between x and y, merging a parallel edge
            auto it = adj[x].find(y);
            if (it == adj[x].end()) {
                adj[x][y] = id, adj[y][x] = id;
                return;
            }
            nodes.push_back({'P', x, y, it->second, id, 0});
            int p = (int)nodes.size() - 1;
            adj[x][y] = p, adj[y][x] = p;
            for (int z : {x, y})  // x and y may now have only two neighbors left
                if (z != s && z != t && adj[z].size() == 2) q.push(z);
        };
        for (auto [u, v] : edges) {
            if (u == v) return false;
            nodes.push_back({'E', u, v, -1, -1, 0});
        }
        for (int i = 0; i < (int)edges.size(); ++i) add(edges[i].first, edges[i].second, i);
        for (int v = 1; v <= n; ++v)
            if (v != s && v != t && adj[v].size() == 2) q.push(v);
        int alive = n;
        while (!q.empty()) {
            int v = q.front();
            q.pop();
            if (adj[v].size() != 2) continue;  // stale entry (removed, or its degree changed)
            auto [x, e1] = *adj[v].begin();
            auto [y, e2] = *next(adj[v].begin());
            adj[v].clear(), adj[x].erase(v), adj[y].erase(v), --alive;
            nodes.push_back({'S', x, y, e1, e2, v});
            add(x, y, (int)nodes.size() - 1);
        }
        if (alive != 2 || adj[s].size() != 1 || !adj[s].count(t)) return false;
        root = adj[s][t];
        return true;
    }
};

// maximum weight of an independent set: f[i][j] = best weight of the vertices strictly inside the component when
// its terminal a is taken (i = 1) or not and its terminal b is taken (j = 1) or not
long long max_independent_set(const SPDecomp &sp, const vector<long long> &w) {
    const long long NEG = -(1LL << 60);
    using M = array<array<long long, 2>, 2>;
    vector<M> f(sp.nodes.size());
    auto oriented = [&](int id, int a) {  // f of node id seen from terminal a
        M g = f[id];
        if (sp.nodes[id].a != a) swap(g[0][1], g[1][0]);
        return g;
    };
    for (int id = 0; id < (int)sp.nodes.size(); ++id) {  // children are created before their parents
        const auto &nd = sp.nodes[id];
        M &g = f[id];
        if (nd.type == 'E') {
            g = {{{0, 0}, {0, NEG}}};
        } else if (nd.type == 'P') {
            M x = oriented(nd.l, nd.a), y = oriented(nd.r, nd.a);
            for (int i = 0; i < 2; ++i)
                for (int j = 0; j < 2; ++j) g[i][j] = max(NEG, x[i][j] + y[i][j]);
        } else {
            M x = oriented(nd.l, nd.a), y = oriented(nd.r, nd.mid);
            for (int i = 0; i < 2; ++i)
                for (int j = 0; j < 2; ++j) {
                    g[i][j] = NEG;
                    for (int k = 0; k < 2; ++k)
                        g[i][j] = max(g[i][j], x[i][k] + y[k][j] + (k ? w[nd.mid] : 0));
                    g[i][j] = max(NEG, g[i][j]);
                }
        }
    }
    const auto &rt = sp.nodes[sp.root];
    long long best = NEG;
    for (int i = 0; i < 2; ++i)
        for (int j = 0; j < 2; ++j) best = max(best, f[sp.root][i][j] + (i ? w[rt.a] : 0) + (j ? w[rt.b] : 0));
    return best;
}

// {number of spanning trees, number of spanning forests with two trees, one holding s and the other t}, modulo mod
pair<long long, long long> spanning_trees(const SPDecomp &sp, long long mod) {
    vector<pair<long long, long long>> f(sp.nodes.size());
    for (int id = 0; id < (int)sp.nodes.size(); ++id) {
        const auto &nd = sp.nodes[id];
        if (nd.type == 'E') {
            f[id] = {1 % mod, 1 % mod};  // take the edge, or leave it out
            continue;
        }
        auto [t1, f1] = f[nd.l];
        auto [t2, f2] = f[nd.r];
        long long mixed = (t1 * f2 + f1 * t2) % mod;
        if (nd.type == 'S') f[id] = {t1 * t2 % mod, mixed};
        else f[id] = {mixed, f1 * f2 % mod};
    }
    return f[sp.root];
}

// resistance between s and t when input edge i is a resistor of r[i] > 0 ohms
double resistance(const SPDecomp &sp, const vector<double> &r) {
    vector<double> f(sp.nodes.size());
    for (int id = 0; id < (int)sp.nodes.size(); ++id) {
        const auto &nd = sp.nodes[id];
        if (nd.type == 'E') f[id] = r[id];
        else if (nd.type == 'S') f[id] = f[nd.l] + f[nd.r];
        else f[id] = 1 / (1 / f[nd.l] + 1 / f[nd.r]);
    }
    return f[sp.root];
}

// treewidth <= 2: delete a vertex of degree <= 2 and join its two neighbors, until nothing is left
bool treewidth_at_most_2(int n, const vector<pair<int, int>> &edges) {
    vector<set<int>> adj(n + 1);
    for (auto [u, v] : edges)
        if (u != v) adj[u].insert(v), adj[v].insert(u);
    vector<int> st;
    vector<char> gone(n + 1, 0);
    for (int v = 1; v <= n; ++v)
        if (adj[v].size() <= 2) st.push_back(v);
    int left = n;
    while (!st.empty()) {
        int v = st.back();
        st.pop_back();
        if (gone[v]) continue;  // degrees never grow, so v still has degree <= 2
        gone[v] = 1, --left;
        vector<int> nb(adj[v].begin(), adj[v].end());
        for (int x : nb) adj[x].erase(v);
        if (nb.size() == 2) adj[nb[0]].insert(nb[1]), adj[nb[1]].insert(nb[0]);
        for (int x : nb)
            if (adj[x].size() <= 2) st.push_back(x);
    }
    return left == 0;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int T;
    cin >> T;
    while (T--) {
        int n, m;
        cin >> n >> m;
        vector<long long> w(n + 1);
        for (int i = 1; i <= n; ++i) cin >> w[i];
        vector<pair<int, int>> e(m);
        for (auto &[a, b] : e) cin >> a >> b;
        SPDecomp sp;
        cout << (sp.build(n, e, 1, n) ? "good" : "bad") << '\n';
    }
    return 0;
}
