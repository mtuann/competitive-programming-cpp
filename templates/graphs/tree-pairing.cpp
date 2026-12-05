// Template: pair marked vertices by edge-disjoint paths on a spanning tree (the T-join of a tree)
// Signal: "pair up the special vertices so that no edge is used twice", "choose edges so that every vertex has a given
//         degree parity", "minimum total length of a perfect pairing in a tree" (EGOI 2022 Social Engineering,
//         Codeforces 840B, Codeforces 1280C).
// Assumes: vertices 1..n (vertex 0 unused), adj has size n + 1 and is an undirected adjacency list of any graph (not
//          necessarily connected; parallel edges are fine, no self-loops needed), read directly from a 1-based input;
//          marked has size n + 1.
// Exposes: pair_marked(adj, marked) -> PathPairing with
//          ok        true iff every connected component holds an even number of marked vertices;
//          paths     one vertex sequence per pair, from one marked vertex to its partner; the paths use only edges of
//                    a BFS spanning forest and are pairwise edge-disjoint (when ok is false, the odd components each
//                    leave one marked vertex unpaired, and every other marked vertex is still paired);
//          parent    the spanning forest (0 for the root of each component), order its BFS order;
//          used[v]   1 iff the tree edge (v, parent[v]) lies on a path, iff the subtree of v holds an odd number of
//                    marked vertices. These edges are the only T-join of the tree and the fewest edges any pairing
//                    by tree paths can use.
// Complexity: O(n + m) time and memory; no recursion (a path of 10^6 vertices is fine). The paths have total length
//             equal to the number of used edges, at most n - 1.
// Main trap: pairing marked vertices in input order or by closest distance: two tree paths can then share an edge.
//            Pair only at the vertex where two unmatched vertices from different branches meet, and pass at most one
//            unmatched vertex up each edge.
// Demo input: n m, then m edges "a b", then k and k marked vertices.
// Demo output: NO if some component has an odd number of marked vertices; otherwise YES, the number of used tree
//              edges, and one path per line.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/trees/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct PathPairing {
    bool ok = true;
    vector<vector<int>> paths;
    vector<int> parent, order, used;
};

PathPairing pair_marked(const vector<vector<int>> &adj, const vector<char> &marked) {
    int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
    PathPairing r;
    r.parent.assign(n + 1, 0);
    r.used.assign(n + 1, 0);
    r.order.reserve(n);
    vector<char> seen(n + 1, 0);
    vector<int> roots;
    for (int s = 1; s <= n; ++s) {  // a BFS spanning tree of every component
        if (seen[s]) continue;
        seen[s] = 1;
        roots.push_back(s);
        r.order.push_back(s);
        for (int i = static_cast<int>(r.order.size()) - 1; i < static_cast<int>(r.order.size()); ++i) {
            int u = r.order[i];
            for (int v : adj[u]) {
                if (seen[v]) continue;
                seen[v] = 1;
                r.parent[v] = u;
                r.order.push_back(v);
            }
        }
    }
    // wait[v]: the one marked vertex of v's subtree that is not paired yet (0 = none).
    vector<int> wait(n + 1, 0);
    for (int v = 1; v <= n; ++v)
        if (marked[v]) wait[v] = v;
    auto climb = [&](int x, int top, vector<int> &out) {  // x, parent[x], ..., up to but without top
        for (; x != top; x = r.parent[x]) out.push_back(x);
    };
    for (int i = n - 1; i >= 0; --i) {  // children before parents
        int v = r.order[i], p = r.parent[v];
        if (p == 0 || wait[v] == 0) continue;  // a root, or nothing to send up
        r.used[v] = 1;                         // exactly one vertex crosses the edge (v, p)
        if (wait[p] == 0) {
            wait[p] = wait[v];
        } else {  // two unmatched vertices meet at p: join them through p
            vector<int> path, back;
            climb(wait[p], p, path);
            path.push_back(p);
            climb(wait[v], p, back);
            path.insert(path.end(), back.rbegin(), back.rend());
            r.paths.push_back(path);
            wait[p] = 0;
        }
    }
    for (int s : roots)
        if (wait[s] != 0) r.ok = false;  // an odd component: one vertex is left over at its root
    return r;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int k;
    cin >> k;
    vector<char> marked(n + 1, 0);
    for (int i = 0; i < k; ++i) {
        int x;
        cin >> x;
        marked[x] = 1;
    }
    PathPairing r = pair_marked(adj, marked);
    if (!r.ok) {
        cout << "NO\n";
        return 0;
    }
    int cnt = 0;
    for (int v = 1; v <= n; ++v) cnt += r.used[v];
    cout << "YES\n" << cnt << '\n';
    for (const vector<int> &path : r.paths) {
        for (size_t i = 0; i < path.size(); ++i) cout << path[i] << (i + 1 < path.size() ? ' ' : '\n');
    }
    return 0;
}
