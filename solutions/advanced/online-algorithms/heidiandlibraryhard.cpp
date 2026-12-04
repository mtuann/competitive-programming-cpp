// Problem: Heidi and Library (hard)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/802/A3
// Topic: online algorithms, weighted offline paging as min-cost flow
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/online-algorithms/
// Idea: pay c[a_i] for every request, then refund c[a_i] whenever the book is KEPT from request i to its next
// request j. Keeping it occupies one of the k - 1 places not used by the book requested that day, on the days
// strictly between i and j (j = i + 1 is always free). Days are nodes 1..n; the chain edge t -> t + 1
// (capacity k - 1, cost 0) is "a free place on day t"; keeping (i, j) is an edge i + 1 -> j (capacity 1,
// cost -c[a_i]) that bypasses the days i + 1 .. j - 1. A flow of k - 1 units from node 1 to node n is k - 1
// shelf places over time; the cheapest one gives the largest refund. Successive shortest paths with
// Bellman-Ford (the costs are negative, the graph is a DAG): at most k - 1 augmentations on n <= 80 nodes.
// Belady's rule is wrong here: the fourth sample keeps the expensive book 2 although book 1 comes back sooner.

#include <iostream>
#include <vector>

using namespace std;

struct Edge {
    int to, cap;
    long long cost;
};

int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n + 1);
    vector<long long> c(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    for (int i = 1; i <= n; ++i) cin >> c[i];

    vector<Edge> e;
    vector<vector<int>> g(n + 1);
    auto add = [&](int u, int v, int cap, long long cost) {
        g[u].push_back((int)e.size()), e.push_back({v, cap, cost});
        g[v].push_back((int)e.size()), e.push_back({u, 0, -cost});
    };

    long long total = 0;
    for (int i = 1; i <= n; ++i) total += c[a[i]];
    for (int t = 1; t < n; ++t) add(t, t + 1, k - 1, 0);
    for (int i = 1; i <= n; ++i) {
        int j = i + 1;
        while (j <= n && a[j] != a[i]) ++j;
        if (j > n) continue;
        if (j == i + 1) total -= c[a[i]];        // requested again the next day: keep it for free
        else add(i + 1, j, 1, -c[a[i]]);
    }

    // Successive shortest paths from 1 to n, k - 1 units (padding with the 0-cost chain never hurts).
    const long long INF = (long long)4e18;
    for (int unit = 0; unit < k - 1 && n > 1; ++unit) {
        vector<long long> d(n + 1, INF);
        vector<int> pe(n + 1, -1);
        d[1] = 0;
        for (bool changed = true; changed;) {  // Bellman-Ford; no negative cycles in the residual graph
            changed = false;
            for (int u = 1; u <= n; ++u)
                if (d[u] < INF)
                    for (int id : g[u])
                        if (e[id].cap > 0 && d[u] + e[id].cost < d[e[id].to]) {
                            d[e[id].to] = d[u] + e[id].cost, pe[e[id].to] = id, changed = true;
                        }
        }
        if (d[n] == INF || d[n] >= 0) break;  // no refund left (the chain alone costs 0)
        total += d[n];
        for (int v = n; v != 1; v = e[pe[v] ^ 1].to) e[pe[v]].cap--, e[pe[v] ^ 1].cap++;
    }
    cout << total << '\n';
    return 0;
}
