// Problem: Road Reparation
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1675
// Topic: MST, Kruskal, DSU
// Idea: sort the roads by cost and take a road iff it joins two different DSU components (cut property). Cities are
// 1..n and read directly. Fewer than n - 1 roads taken means the cities are not connected: IMPOSSIBLE.
// The total reaches (n - 1) * 1e9 ~ 1e14, so long long.

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct DSU {
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) { iota(parent.begin(), parent.end(), 0); }
    int find(int x) { return parent[x] == x ? x : parent[x] = find(parent[x]); }
    bool unite(int a, int b) {
        a = find(a), b = find(b);
        if (a == b) return false;  // same component: this road would close a cycle
        if (size[a] < size[b]) swap(a, b);
        parent[b] = a;
        size[a] += size[b];
        return true;
    }
};

struct Road {
    int a, b;
    long long c;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<Road> roads(m);
    for (Road &r : roads) cin >> r.a >> r.b >> r.c;
    sort(roads.begin(), roads.end(), [](const Road &x, const Road &y) { return x.c < y.c; });

    DSU dsu(n);
    long long total = 0;
    int taken = 0;
    for (const Road &r : roads) {
        if (dsu.unite(r.a, r.b)) {
            total += r.c;
            ++taken;
        }
    }
    if (taken == n - 1) cout << total << '\n';
    else cout << "IMPOSSIBLE\n";
    return 0;
}
