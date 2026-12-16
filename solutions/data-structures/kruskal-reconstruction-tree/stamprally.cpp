// Problem: AGC002 D - Stamp Rally
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/agc002/tasks/agc002_d
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/kruskal-reconstruction-tree/stamprally/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/kruskal-reconstruction-tree/
// Input: a connected graph, N vertices (3 <= N <= 10^5), M edges (N - 1 <= M <= 10^5) numbered 1..M,
// then Q queries x y z (x < y, 3 <= z <= N). Output: for each query the smallest t such that the vertices
// reachable from x or from y using only edges 1..t number at least z.
// Idea: edge i gets weight i, so the edges come already sorted. Build the Kruskal reconstruction tree;
// the vertices reachable from x with edges 1..t are the leaves under climb(x, t). For a candidate t the
// count is leaves[climb(x, t)] + leaves[climb(y, t)], or one of them if both climbs reach the same node.
// The count only grows with t, so binary-search t in [1, M] (t = M reaches all N >= z vertices).
// Convention: vertices 1..N are the leaves, internal nodes N+1..cnt (2N - 1 nodes, the graph is
// connected), node 0 = none; val[leaf] = 0.
// Complexity: O(M alpha(N) + N log N) to build, O(log M * log N) per query.

#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    int total = 2 * n;  // leaves 1..n, internal nodes n+1..2n-1, index 0 unused
    vector<int> dsu(total), par(total, 0), val(total, 0), leaves(total, 0);
    iota(dsu.begin(), dsu.end(), 0);
    for (int v = 1; v <= n; ++v) leaves[v] = 1;
    auto find = [&](int x) {
        int r = x;
        while (dsu[r] != r) r = dsu[r];
        while (dsu[x] != r) {
            int nxt = dsu[x];
            dsu[x] = r;
            x = nxt;
        }
        return r;
    };
    int cnt = n;
    for (int i = 1; i <= m; ++i) {  // edge i has weight i: input order = increasing weight
        int a, b;
        cin >> a >> b;
        a = find(a), b = find(b);
        if (a == b) continue;
        int k = ++cnt;
        val[k] = i;
        leaves[k] = leaves[a] + leaves[b];
        par[a] = par[b] = k;
        dsu[a] = dsu[b] = k;
    }

    int LOG = 1;
    while ((1 << LOG) <= cnt) ++LOG;
    vector<vector<int>> up(LOG, vector<int>(cnt + 1));
    for (int v = 1; v <= cnt; ++v) up[0][v] = par[v] ? par[v] : v;  // a root points to itself
    for (int k = 1; k < LOG; ++k)
        for (int v = 1; v <= cnt; ++v) up[k][v] = up[k - 1][up[k - 1][v]];
    auto climb = [&](int v, int t) {  // highest ancestor of v with val <= t
        for (int k = LOG - 1; k >= 0; --k)
            if (val[up[k][v]] <= t) v = up[k][v];
        return v;
    };

    int q;
    cin >> q;
    string out;
    while (q--) {
        int x, y, z;
        cin >> x >> y >> z;
        int lo = 0, hi = m;  // count(lo) < z (t = 0 reaches only x and y, and z >= 3), count(hi) >= z
        while (hi - lo > 1) {
            int t = (lo + hi) / 2;
            int a = climb(x, t), b = climb(y, t);
            int reach = a == b ? leaves[a] : leaves[a] + leaves[b];
            if (reach >= z) hi = t;
            else lo = t;
        }
        out += to_string(hi) + '\n';
    }
    cout << out;
    return 0;
}
