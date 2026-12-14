// Template: dominator tree of a directed graph from a root (Lengauer-Tarjan, simple version with path compression)
// Signal: "every path from s to v passes through u", "which vertex, if removed, cuts v off from s",
//         "critical / unavoidable vertices on the way from the source", "count vertices whose removal disconnects v".
// Assumes: vertices 1..n, directed edges added with add_edge(u, v) (multi-edges and loops allowed), root r in 1..n.
// Exposes: DominatorTree dt(n); dt.add_edge(u, v); vector<int> idom = dt.build(r) (Lengauer-Tarjan):
//          idom[r] = r, idom[v] = the immediate dominator of v for every v reachable from r, idom[v] = 0 when v is
//          not reachable. dt.order (vertices in DFS order, order[0] = r) is filled too; walking it forward visits every
//          vertex after its idom, so subtree sizes etc. are one backward pass.
//          vector<int> dominators_chk(g, r): the same array by the iterative Cooper-Harvey-Kennedy algorithm.
// Complexity: O((n + m) log n) time with path compression only (O((n + m) alpha) with balanced linking), O(n + m)
//             memory. DFS and eval are iterative (no recursion depth problems).
// Main trap: sdom(w) is NOT idom(w); the last pass idom[w] = idom[idom[w]] (in DFS order) is needed when the
//            path from sdom(w) to w has a vertex with a smaller sdom. Unreachable vertices have no dominator.
// Demo input: n m r, then m edges u v (1-based). Demo output: idom[1..n] (0 = unreachable, idom[r] = r).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/dominator-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/dominator-tree/dominatortree/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct DominatorTree {
    int n;
    vector<vector<int>> g, rg;
    vector<int> order;  // vertices in DFS preorder (filled by build)

    explicit DominatorTree(int n) : n(n), g(n + 1), rg(n + 1) {}
    void add_edge(int u, int v) { g[u].push_back(v), rg[v].push_back(u); }

    vector<int> build(int r) {
        // everything below is indexed by DFS number 1..cnt; vert[i] = vertex with number i
        vector<int> num(n + 1, 0), vert(n + 1), par(n + 1), sdom(n + 1), idom(n + 1), dsu(n + 1), best(n + 1);
        vector<vector<int>> bucket(n + 1);
        int cnt = 0;
        vector<pair<int, int>> st = {{r, 0}};  // iterative DFS: (vertex, next edge index)
        num[r] = ++cnt, vert[cnt] = r, par[cnt] = 0;
        while (!st.empty()) {
            int v = st.back().first, &i = st.back().second;
            if (i < (int)g[v].size()) {
                int w = g[v][i++];
                if (!num[w]) num[w] = ++cnt, vert[cnt] = w, par[cnt] = num[v], st.push_back({w, 0});
            } else {
                st.pop_back();
            }
        }
        for (int i = 1; i <= cnt; ++i) sdom[i] = dsu[i] = best[i] = i;
        vector<int> path;
        auto eval = [&](int v) {  // vertex with the smallest sdom on the forest path from v up to (not incl.) its root
            if (dsu[v] == v) return v;
            path.clear();
            for (int u = v; dsu[dsu[u]] != dsu[u]; u = dsu[u]) path.push_back(u);
            for (int j = (int)path.size() - 1; j >= 0; --j) {  // compress top-down
                int u = path[j], p = dsu[u];
                if (sdom[best[p]] < sdom[best[u]]) best[u] = best[p];
                dsu[u] = dsu[p];
            }
            return best[v];
        };
        for (int w = cnt; w >= 2; --w) {  // reverse DFS order
            for (int x : rg[vert[w]]) {
                int v = num[x];
                if (!v) continue;  // predecessor not reachable from r
                sdom[w] = min(sdom[w], sdom[eval(v)]);
            }
            bucket[sdom[w]].push_back(w);
            dsu[w] = par[w];  // link w below its DFS parent
            for (int v : bucket[par[w]]) {  // sdom(v) = par(w): decide idom(v) or defer it
                int u = eval(v);
                idom[v] = sdom[u] < sdom[v] ? u : par[w];
            }
            bucket[par[w]].clear();
        }
        for (int w = 2; w <= cnt; ++w)  // DFS order: idom[idom[w]] is already final
            if (idom[w] != sdom[w]) idom[w] = idom[idom[w]];
        vector<int> res(n + 1, 0);
        res[r] = r;
        for (int w = 2; w <= cnt; ++w) res[vert[w]] = vert[idom[w]];
        order.assign(vert.begin() + 1, vert.begin() + cnt + 1);
        return res;
    }
};

// Cooper-Harvey-Kennedy: the simple iterative alternative. g[1..n] = out-lists. Same output convention as build().
// Repeats "idom(v) = common dominator-tree ancestor of v's processed predecessors" in reverse postorder until nothing
// changes; up to O(n * m) per pass, a few passes on typical graphs.
vector<int> dominators_chk(const vector<vector<int>> &g, int r) {
    int n = (int)g.size() - 1;
    vector<int> post(n + 1, -1), rpo, idom(n + 1, 0);
    vector<char> seen(n + 1, 0);
    vector<pair<int, int>> st = {{r, 0}};
    seen[r] = 1;
    while (!st.empty()) {  // iterative DFS for the postorder
        int v = st.back().first, &i = st.back().second;
        if (i < (int)g[v].size()) {
            int w = g[v][i++];
            if (!seen[w]) seen[w] = 1, st.push_back({w, 0});
        } else {
            post[v] = (int)rpo.size(), rpo.push_back(v), st.pop_back();
        }
    }
    vector<vector<int>> pred(n + 1);
    for (int u = 1; u <= n; ++u)
        if (seen[u])
            for (int v : g[u]) pred[v].push_back(u);
    auto intersect = [&](int a, int b) {  // walk up the current tree until the two fingers meet
        while (a != b) {
            while (post[a] < post[b]) a = idom[a];
            while (post[b] < post[a]) b = idom[b];
        }
        return a;
    };
    idom[r] = r;
    for (bool changed = true; changed;) {
        changed = false;
        for (int j = (int)rpo.size() - 2; j >= 0; --j) {  // reverse postorder, root (last) skipped
            int v = rpo[j], nd = 0;
            for (int p : pred[v])
                if (idom[p]) nd = nd ? intersect(p, nd) : p;
            if (idom[v] != nd) idom[v] = nd, changed = true;
        }
    }
    return idom;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, r;
    if (!(cin >> n >> m >> r)) return 0;
    DominatorTree dt(n);
    for (int i = 0; i < m; ++i) {
        int u, v;
        cin >> u >> v;
        dt.add_edge(u, v);
    }
    vector<int> idom = dt.build(r);
    for (int v = 1; v <= n; ++v) cout << idom[v] << (v < n ? ' ' : '\n');
    return 0;
}
