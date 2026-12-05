// Template: the period of every strongly connected component (gcd of its cycle lengths) and the residue classes
// Signal: "is there a walk of length exactly L from u to v" with L up to 10^9 or more; "does some power A^k of a
//         0/1 matrix become all positive"; a state graph (bitmask rows, positions mod something) walked for a huge
//         number of steps.
// Assumes: a directed graph on vertices 1..n (index 0 unused), adj[u] lists v for each edge u -> v (self-loops and
//          parallel edges allowed); comp[v] in 1..count are SCC ids from any SCC algorithm (e.g. scc-kosaraju.cpp).
// Exposes: Period scc_period(adj, comp, count) with
//            per[c]  the period of component c: gcd of its cycle lengths; 0 when c is one vertex without a self-loop
//            cls[v]  the class of v inside its component, 0..per-1 (0 for the root of the BFS); every edge u -> v
//                    inside a component has cls[v] == (cls[u] + 1) mod per.
//          Then, for u, v in one component c with per[c] = d > 0: every walk u -> v has length = cls[v] - cls[u]
//          (mod d), and every large enough length with that residue has a walk.
// Complexity: O(n + m) time and memory (one BFS per component on the edges inside it).
// Main trap: an edge between two components must NOT enter the gcd (its level difference means nothing); and a
//            single vertex without a self-loop has no cycle at all (per = 0), not period 1.
// Demo input: n m, then m edges "a b" of a STRONGLY CONNECTED digraph. Demo output: the period, then cls[1..n].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/scc-toposort/

#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <vector>

using namespace std;

struct Period {
    vector<int> per;  // per[c] for c in 1..count
    vector<int> cls;  // cls[v] for v in 1..n
};

Period scc_period(const vector<vector<int>> &adj, const vector<int> &comp, int count) {
    int n = static_cast<int>(adj.size()) - 1;
    vector<int> level(n + 1, -1), q;
    Period r{vector<int>(count + 1, 0), vector<int>(n + 1, 0)};
    q.reserve(n);
    for (int s = 1; s <= n; ++s) {
        if (level[s] >= 0) continue;
        int c = comp[s], g = 0;
        size_t start = q.size(), head = start;
        level[s] = 0;
        q.push_back(s);
        while (head < q.size()) {  // BFS from s on the edges that stay inside component c
            int u = q[head++];
            for (int v : adj[u]) {
                if (comp[v] != c) continue;
                if (level[v] < 0) {
                    level[v] = level[u] + 1;
                    q.push_back(v);
                } else {
                    g = gcd(g, abs(level[u] + 1 - level[v]));  // tree edges give 0 and change nothing
                }
            }
        }
        r.per[c] = g;
        // the BFS visited exactly component c (strongly connected); classes are levels mod g
        for (size_t i = start; i < q.size(); ++i) r.cls[q[i]] = g ? level[q[i]] % g : 0;
    }
    return r;
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < m; ++i) {
        int a, b;
        if (scanf("%d %d", &a, &b) != 2) return 0;
        adj[a].push_back(b);
    }
    vector<int> comp(n + 1, 1);  // the demo assumes one strongly connected component
    Period r = scc_period(adj, comp, 1);
    printf("%d\n", r.per[1]);
    for (int v = 1; v <= n; ++v) printf("%d%c", r.cls[v], v < n ? ' ' : '\n');
    return 0;
}
