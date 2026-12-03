// Problem: Dominator Tree
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/dominatortree
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/dominator-tree/dominatortree/
// Topic: dominator tree (Lengauer-Tarjan with path compression)
// Idea: the template works on vertices 1..n; the judge numbers them 0..n-1, so every vertex is shifted by +1 when read
// and by -1 when printed. Unreachable vertices print -1 and the root prints itself, as the statement asks.
// Complexity: O((n + m) log n), n, m <= 2 * 10^5; iterative DFS and eval, so a path of 2 * 10^5 vertices is fine.

#include <cstdio>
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

int main() {
    int n, m, s;
    if (scanf("%d %d %d", &n, &m, &s) != 3) return 0;
    DominatorTree dt(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        scanf("%d %d", &a, &b);
        dt.add_edge(a + 1, b + 1);  // judge vertices 0..n-1 -> template vertices 1..n
    }
    vector<int> idom = dt.build(s + 1);
    for (int v = 1; v <= n; ++v) printf("%d%c", idom[v] - 1, v < n ? ' ' : '\n');  // 0 (unreachable) -> -1
    return 0;
}
