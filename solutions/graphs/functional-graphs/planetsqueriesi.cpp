// Problem: Planets Queries I
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1750
// Topic: functional graph, k-th successor by binary lifting
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/functional-graphs/
// Idea: every planet has one teleporter, so the planets form a functional graph. Precompute
// up[j][v] = the planet after 2^j teleports (up[j][v] = up[j-1][up[j-1][v]]); a query (x, k) takes
// the jump of every set bit of k. k <= 1e9 < 2^30, so 30 levels: O((n + q) log k) time, 30 n ints of memory.

#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    const int LOG = 30;  // 2^30 > 1e9 >= k
    vector<vector<int>> up(LOG, vector<int>(n + 1, 0));  // planets 1..n, column 0 unused
    for (int v = 1; v <= n; ++v) cin >> up[0][v];
    for (int j = 1; j < LOG; ++j)
        for (int v = 1; v <= n; ++v) up[j][v] = up[j - 1][up[j - 1][v]];

    while (q--) {
        int x;
        long long k;
        cin >> x >> k;
        for (int j = 0; j < LOG; ++j)
            if (k >> j & 1) x = up[j][x];
        cout << x << '\n';
    }
    return 0;
}
