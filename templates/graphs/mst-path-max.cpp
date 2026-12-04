// Template: MST edge checks and the strict second-best MST by path maxima on the MST (binary lifting)
// Signal: "is this edge in some / every MST?", "the cheapest spanning tree that contains edge i", "the strictly
//         second-smallest spanning tree", "would this new edge enter the MST?": all ask for the heaviest MST edge on
//         the tree path between the two ends of an edge (cycle property).
// Assumes: vertices 1..n read directly from a 1-based input; undirected edges with any long long weights; self-loops
//          and parallel edges allowed; the graph is CONNECTED (check `connected` first). The tree is rooted at 1;
//          the root is its own parent (up[k][1] = 1), as in lca-binary-lifting.cpp.
// Exposes: MstChecks g(n, edges); g.total, g.connected, g.in_tree[i];
//          g.path_max2(u, v) -> {a, b}: a = largest tree-edge weight on the path u - v, b = largest weight strictly
//            below a on that path (NONE = LLONG_MIN when there is no such edge, e.g. u == v);
//          g.best_with(i) = weight of the cheapest spanning tree that contains edge i (NONE for a self-loop);
//          g.second_best_strict() = weight of the cheapest spanning tree strictly heavier than the MST (NONE if none);
//          g.classify() -> per edge 0 = in no MST, 1 = in some but not every MST, 2 = in every MST.
// Complexity: O(m log m + n log n) to build, O(log n) per path_max2, classify O((n + m) log n);
//             memory 3 tables of LOG x (n + 1) (one int table, two long long tables).
// Main trap: for the STRICT second best, an edge of weight w must replace the heaviest path edge strictly lighter
//            than w (b when a == w), and the merge of two jumps must keep b strictly below a.
// Demo input: n m, then m undirected edges "a b w" (connected graph).
// Demo output: the MST weight, the strict second-best weight (or NONE), then one letter per edge: N none, S some, E every.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/mst/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/mst/strictsecondmst/

#include <algorithm>
#include <climits>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

const long long NONE = LLONG_MIN;

struct Edge {
    int u, v;
    long long w;
};

// The two largest distinct values of two (a, b) pairs, each with b < a (or b = NONE).
pair<long long, long long> merge2(pair<long long, long long> x, pair<long long, long long> y) {
    if (x.first < y.first) swap(x, y);
    if (x.first == y.first) return {x.first, max(x.second, y.second)};
    return {x.first, max(x.second, y.first)};  // y.first < x.first: it is the best value below x.first
}

struct MstChecks {
    int n, LOG;
    vector<Edge> e;
    vector<char> in_tree;
    long long total = 0;
    bool connected = false;
    vector<int> depth, pedge;                         // pedge[v] = input index of the edge v - parent(v)
    vector<vector<int>> up;                           // up[k][v] = 2^k-th ancestor (the root for jumps past it)
    vector<vector<pair<long long, long long>>> mx;    // mx[k][v] = (largest, largest strictly smaller) on those 2^k edges

    MstChecks(int n_, const vector<Edge> &edges) : n(n_), e(edges), in_tree(edges.size(), 0) {
        int m = e.size();
        vector<int> order(m);
        iota(order.begin(), order.end(), 0);
        stable_sort(order.begin(), order.end(), [&](int a, int b) { return e[a].w < e[b].w; });
        vector<int> dsu(n + 1);
        iota(dsu.begin(), dsu.end(), 0);
        auto find = [&](int x) {
            while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
            return x;
        };
        vector<vector<pair<int, int>>> adj(n + 1);  // (neighbor, edge index) of tree edges
        int taken = 0;
        for (int i : order) {
            int a = find(e[i].u), b = find(e[i].v);
            if (a == b) continue;
            dsu[a] = b;
            in_tree[i] = 1;
            total += e[i].w;
            ++taken;
            adj[e[i].u].push_back({e[i].v, i});
            adj[e[i].v].push_back({e[i].u, i});
        }
        connected = (taken == n - 1);
        LOG = 1;
        while ((1 << LOG) <= n) ++LOG;
        depth.assign(n + 1, 0);
        pedge.assign(n + 1, -1);
        up.assign(LOG, vector<int>(n + 1, 1));
        mx.assign(LOG, vector<pair<long long, long long>>(n + 1, {NONE, NONE}));
        vector<int> bfs = {1};  // every parent before its children
        vector<char> seen(n + 1, 0);
        seen[1] = 1;
        for (size_t h = 0; h < bfs.size(); ++h) {
            int x = bfs[h];
            for (auto [y, id] : adj[x]) {
                if (seen[y]) continue;
                seen[y] = 1;
                up[0][y] = x;
                depth[y] = depth[x] + 1;
                pedge[y] = id;
                mx[0][y] = {e[id].w, NONE};
                bfs.push_back(y);
            }
        }
        for (int k = 1; k < LOG; ++k)
            for (int x : bfs) {
                int mid = up[k - 1][x];
                up[k][x] = up[k - 1][mid];
                mx[k][x] = merge2(mx[k - 1][x], mx[k - 1][mid]);
            }
    }

    pair<long long, long long> path_max2(int a, int b) const {
        pair<long long, long long> r = {NONE, NONE};
        if (depth[a] < depth[b]) swap(a, b);
        for (int k = LOG - 1; k >= 0; --k)
            if (depth[a] - (1 << k) >= depth[b]) {
                r = merge2(r, mx[k][a]);
                a = up[k][a];
            }
        if (a == b) return r;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][a] != up[k][b]) {
                r = merge2(r, merge2(mx[k][a], mx[k][b]));
                a = up[k][a];
                b = up[k][b];
            }
        return merge2(r, merge2(mx[0][a], mx[0][b]));  // the two last edges into the LCA
    }

    long long best_with(int i) const {
        if (in_tree[i]) return total;
        if (e[i].u == e[i].v) return NONE;  // a self-loop is in no spanning tree
        return total + e[i].w - path_max2(e[i].u, e[i].v).first;
    }

    long long second_best_strict() const {
        long long best = NONE;
        for (int i = 0; i < (int)e.size(); ++i) {
            if (in_tree[i] || e[i].u == e[i].v) continue;
            auto [a, b] = path_max2(e[i].u, e[i].v);
            long long out = (a < e[i].w) ? a : b;  // heaviest path edge strictly lighter than w (a <= w always)
            if (out == NONE) continue;
            long long cand = total + e[i].w - out;
            if (best == NONE || cand < best) best = cand;
        }
        return best;
    }

    vector<int> classify() const {
        int m = e.size();
        vector<int> res(m, 0);
        // cover[v] = smallest weight of a non-tree edge whose tree path uses the edge v - parent(v).
        vector<long long> cover(n + 1, LLONG_MAX);
        vector<int> jump(n + 1);  // jump[v] = v while cover[v] is unset, else a higher vertex (DSU towards the root)
        iota(jump.begin(), jump.end(), 0);
        auto top = [&](int x) {
            while (jump[x] != x) x = jump[x] = jump[jump[x]];
            return x;
        };
        vector<int> order;
        for (int i = 0; i < m; ++i)
            if (!in_tree[i] && e[i].u != e[i].v) order.push_back(i);
        stable_sort(order.begin(), order.end(), [&](int a, int b) { return e[a].w < e[b].w; });
        for (int i : order) {
            res[i] = (path_max2(e[i].u, e[i].v).first == e[i].w) ? 1 : 0;  // some MST iff it ties the path max
            int a = top(e[i].u), b = top(e[i].v);
            while (a != b) {  // paint the still-unpainted edges of the path, deeper end first
                if (depth[a] < depth[b]) swap(a, b);
                cover[a] = e[i].w;
                jump[a] = up[0][a];
                a = top(a);
            }
        }
        for (int v = 2; v <= n; ++v) {
            int id = pedge[v];
            res[id] = (cover[v] > e[id].w) ? 2 : 1;  // no non-tree edge of the same weight can replace it
        }
        return res;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<Edge> edges(m);
    for (Edge &x : edges) cin >> x.u >> x.v >> x.w;
    MstChecks g(n, edges);
    if (!g.connected) {
        cout << "DISCONNECTED\n";
        return 0;
    }
    cout << g.total << '\n';
    long long s = g.second_best_strict();
    if (s == NONE) cout << "NONE\n";
    else cout << s << '\n';
    vector<int> c = g.classify();
    for (int i = 0; i < m; ++i) cout << "NSE"[c[i]];
    cout << '\n';
    return 0;
}
