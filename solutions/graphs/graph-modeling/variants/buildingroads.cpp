// Problem: Building Roads
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1666
// Topic: graph modeling, connected components with a disjoint-set union (variant of the DFS solution)
// Idea: unite the two ends of every existing road (DSU with path halving and union by size). Afterwards every
// component has exactly one root (find(v) == v). Connect consecutive roots: components - 1 new roads, which is
// the minimum because one new road merges at most two components. O((n + m) alpha(n)), no adjacency lists.
// Indices: cities are 1..n, read and printed as they are (parent has n + 1 cells, index 0 unused).

#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

struct DSU {
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) { iota(parent.begin(), parent.end(), 0); }
    int find(int v) {
        while (parent[v] != v) v = parent[v] = parent[parent[v]];  // path halving
        return v;
    }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return;
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    DSU dsu(n);
    for (int i = 0; i < m; ++i) {
        int a, b;
        cin >> a >> b;
        dsu.unite(a, b);
    }

    vector<int> roots;
    for (int v = 1; v <= n; ++v)
        if (dsu.find(v) == v) roots.push_back(v);

    cout << roots.size() - 1 << '\n';
    for (size_t i = 1; i < roots.size(); ++i) cout << roots[i - 1] << ' ' << roots[i] << '\n';
    return 0;
}
