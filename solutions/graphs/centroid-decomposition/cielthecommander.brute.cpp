// Brute force for Codeforces 321C Ciel the Commander: a slow centroid decomposition. In every
// remaining component try each vertex, measure the largest piece left after removing it with a
// fresh DFS (O(size^2) per component), give the best vertex the current letter, recurse.
#include <cstdio>
#include <vector>
using namespace std;

int n;
vector<vector<int>> g;
vector<char> removed, rank_of;

int piece(int u, int p) {
    int s = 1;
    for (int v : g[u])
        if (v != p && !removed[v]) s += piece(v, u);
    return s;
}
void collect(int u, int p, vector<int> &out) {
    out.push_back(u);
    for (int v : g[u])
        if (v != p && !removed[v]) collect(v, u, out);
}
void solve(int entry, int depth) {
    vector<int> comp;
    collect(entry, -1, comp);
    int best = comp[0], best_part = 1 << 30;
    for (int u : comp) {
        int part = 0;
        for (int v : g[u])
            if (!removed[v]) part = max(part, piece(v, u));
        if (part < best_part) best_part = part, best = u;
    }
    rank_of[best] = (char)('A' + depth);
    removed[best] = 1;
    for (int v : g[best])
        if (!removed[v]) solve(v, depth + 1);
}

int main() {
    scanf("%d", &n);
    g.assign(n + 1, {});
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        scanf("%d %d", &a, &b);
        g[a].push_back(b), g[b].push_back(a);
    }
    removed.assign(n + 1, 0), rank_of.assign(n + 1, '?');
    solve(1, 0);
    for (int i = 1; i <= n; ++i) printf("%c%c", rank_of[i], i == n ? '\n' : ' ');
    return 0;
}
