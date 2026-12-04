// Template: maximum matching in a general (non-bipartite) graph, Edmonds' blossom algorithm
// Signal: "pair up as many as possible", any two objects may be paired (no left / right sides), odd cycles allowed;
//         "fewest edges that touch every vertex" (edge cover = n - matching).
// Assumes: vertices 1..n (index 0 unused), undirected edges read directly from a 1-based input; 0 = unmatched;
//          self-loops are ignored, parallel edges are harmless. Unweighted (maximum cardinality).
// Exposes: Blossom bm(n); bm.add_edge(u, v); bm.max_matching() -> size; bm.match[v] (partner of v, 0 = none).
// Complexity: O(n^3) time (n searches; each reads every edge at most twice and shrinks at most n/2 blossoms,
//             each shrink O(n)); O(n + m) memory.
// Main trap: a vertex reached twice with different parities is not a conflict to skip: it closes an odd cycle
//            (a blossom) that must be shrunk to its base, or augmenting paths through the cycle are missed.
// Demo input: n m, then m edges "u v". Demo output: the size, then match[1..n].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/general-matching/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/general-matching/uojmatching/

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct Blossom {
    int n;
    vector<vector<int>> adj;
    vector<int> match, parent, base, q, seen;  // parent[v]: tree edge into an odd (inner) vertex v
    vector<char> used, in_blossom;             // used[v]: v is even (outer) and queued
    int stamp = 0;

    explicit Blossom(int n)
        : n(n), adj(n + 1), match(n + 1, 0), parent(n + 1), base(n + 1), q(n + 1), seen(n + 1, 0), used(n + 1), in_blossom(n + 1) {}

    void add_edge(int u, int v) {
        if (u == v) return;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }

    // Base of the first blossom (or vertex) where the tree paths of a and b to the root meet.
    int lca(int a, int b) {
        ++stamp;
        while (true) {
            a = base[a];
            seen[a] = stamp;
            if (match[a] == 0) break;  // a reached the root
            a = parent[match[a]];
        }
        while (true) {
            b = base[b];
            if (seen[b] == stamp) return b;
            b = parent[match[b]];
        }
    }

    // Walk from v up to the blossom base b; mark the blossoms on the way and point parent[] around the cycle.
    void mark_path(int v, int b, int child) {
        while (base[v] != b) {
            in_blossom[base[v]] = in_blossom[base[match[v]]] = 1;
            parent[v] = child;
            child = match[v];
            v = parent[match[v]];
        }
    }

    // BFS over alternating paths from the free vertex root; augments and returns true if a path is found.
    bool find_path(int root) {
        fill(used.begin(), used.end(), 0);
        fill(parent.begin(), parent.end(), 0);
        iota(base.begin(), base.end(), 0);
        int qh = 0, qt = 0;
        q[qt++] = root;
        used[root] = 1;
        while (qh < qt) {
            int v = q[qh++];
            for (int u : adj[v]) {
                if (base[v] == base[u] || match[v] == u) continue;  // same blossom, or the matched edge
                if (u == root || (match[u] != 0 && parent[match[u]] != 0)) {
                    // u is even too: the edge v-u closes an odd cycle. Shrink it to its base.
                    int b = lca(v, u);
                    fill(in_blossom.begin(), in_blossom.end(), 0);
                    mark_path(v, b, u);
                    mark_path(u, b, v);
                    for (int i = 1; i <= n; ++i)
                        if (in_blossom[base[i]]) {
                            base[i] = b;
                            if (!used[i]) used[i] = 1, q[qt++] = i;  // odd vertices of the cycle become even
                        }
                } else if (parent[u] == 0) {
                    parent[u] = v;  // u becomes odd
                    if (match[u] == 0) {
                        // u is free: flip the augmenting path u, v, ..., root
                        for (int x = u; x != 0;) {
                            int pv = parent[x], nx = match[pv];
                            match[x] = pv, match[pv] = x;
                            x = nx;
                        }
                        return true;
                    }
                    used[match[u]] = 1;  // its partner becomes even
                    q[qt++] = match[u];
                }
            }
        }
        return false;
    }

    int max_matching() {
        int size = 0;
        for (int v = 1; v <= n; ++v)
            if (match[v] == 0 && find_path(v)) ++size;
        return size;
    }
};

int main() {
    int n, m;
    if (!(cin >> n >> m)) return 0;
    Blossom bm(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        bm.add_edge(u, v);
    }
    cout << bm.max_matching() << '\n';
    for (int v = 1; v <= n; ++v) cout << bm.match[v] << (v == n ? '\n' : ' ');
    return 0;
}
