// Problem: Matching on General Graph
// Judge: Library Checker (https://judge.yosupo.jp/problem/general_matching)
// Topic: Edmonds' blossom algorithm (templates/graphs/edmonds-blossom.cpp, used verbatim)
// Input: N M, then M edges "u v", 0-based, simple graph; N <= 500, M <= N(N-1)/2.
// Output: the size X, then X matched pairs "a b" (0-based). Any maximum matching is accepted.
// The judge is 0-based and the template 1-based: the input is shifted once (+1) and the output back (-1).

#include <algorithm>
#include <cstdio>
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
    if (scanf("%d %d", &n, &m) != 2) return 0;
    Blossom bm(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        if (scanf("%d %d", &u, &v) != 2) return 0;
        bm.add_edge(u + 1, v + 1);  // the one conversion: 0-based judge -> 1-based template
    }
    printf("%d\n", bm.max_matching());
    for (int v = 1; v <= n; ++v)
        if (v < bm.match[v]) printf("%d %d\n", v - 1, bm.match[v] - 1);
    return 0;
}
