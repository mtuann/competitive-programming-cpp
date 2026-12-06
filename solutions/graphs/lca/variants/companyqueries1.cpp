// Problem: COMPANYQUERIES1 - Company Queries I (variant: offline DFS with the root path)
// Judge: CSES
// URL: https://cses.fi/problemset/task/1687
// Topic: LCA, k-th ancestor offline
// Idea: read every query first and attach it to its employee x. Walk the tree by an iterative DFS from the
// director, keeping path[0..d] = the bosses from the director down to the current employee (path[d] is the
// employee itself, d = its depth). When the DFS stands on x, the k-th boss of x is path[d - k], or -1 when
// k > d. O(n + q) time and memory, no jump table; it needs all queries in advance (offline).
// Vertices are 1..n as in the input.

#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<int> first_child(n + 1, 0), next_sibling(n + 1, 0);  // children lists, 0 = none
    for (int v = 2; v <= n; ++v) {
        int boss;
        scanf("%d", &boss);
        next_sibling[v] = first_child[boss];
        first_child[boss] = v;
    }
    vector<int> qx(q), qk(q), first_query(n + 1, -1), next_query(q, -1);  // queries grouped by x
    for (int i = 0; i < q; ++i) {
        scanf("%d %d", &qx[i], &qk[i]);
        next_query[i] = first_query[qx[i]];
        first_query[qx[i]] = i;
    }
    vector<int> ans(q), path(n), cursor(n + 1);  // cursor[v] = next child of v to visit
    for (int v = 1; v <= n; ++v) cursor[v] = first_child[v];
    int d = 0;  // depth of the employee on top of the path
    path[0] = 1;
    for (int i = first_query[1]; i != -1; i = next_query[i]) ans[i] = qk[i] > 0 ? -1 : 1;
    while (d >= 0) {
        int u = path[d];
        int c = cursor[u];
        if (c == 0) {  // every child of u is done: step back up
            --d;
            continue;
        }
        cursor[u] = next_sibling[c];
        path[++d] = c;  // enter c: path[0..d] is the director ... c
        for (int i = first_query[c]; i != -1; i = next_query[i]) ans[i] = qk[i] > d ? -1 : path[d - qk[i]];
    }
    vector<char> out;
    out.reserve(static_cast<size_t>(q) * 8);
    for (int i = 0; i < q; ++i) {
        char buf[16];
        int len = snprintf(buf, sizeof buf, "%d\n", ans[i]);
        out.insert(out.end(), buf, buf + len);
    }
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
