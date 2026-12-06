// Problem: MST + 1 (ABC 235 E)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc235/tasks/abc235_e
// Topic: MST, offline Kruskal (variant of the binary-lifting solution)
// Idea: a query edge (u, v, w) enters the unique MST of G + e iff Kruskal on G + e would take it, i.e. iff u and v
// are still in different components after every edge of G lighter than w has been processed. All weights are
// distinct (and every w differs from every c), so sort the M edges and the Q queries together by weight and sweep
// once with one DSU: an edge unites its ends, a query only asks find(u) != find(v) and changes nothing.
// A self-loop query has find(u) == find(v): No. Vertices 1..n read directly; O((M + Q) log(M + Q)).

#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    // events: (weight, id); id < m is edge id, id >= m is query id - m
    vector<int> x(m + q), y(m + q);
    vector<long long> w(m + q);
    for (int i = 0; i < m + q; ++i) cin >> x[i] >> y[i] >> w[i];
    vector<int> order(m + q);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int i, int j) { return w[i] < w[j]; });  // all weights distinct between kinds

    vector<int> dsu(n + 1);
    iota(dsu.begin(), dsu.end(), 0);
    auto find = [&](int v) {
        while (dsu[v] != v) v = dsu[v] = dsu[dsu[v]];
        return v;
    };
    vector<char> yes(q, 0);
    for (int i : order) {
        int a = find(x[i]), b = find(y[i]);
        if (i < m) {
            if (a != b) dsu[a] = b;  // Kruskal step for an edge of G
        } else {
            yes[i - m] = (a != b);  // Kruskal would take the query edge
        }
    }
    string out;
    for (int i = 0; i < q; ++i) out += yes[i] ? "Yes\n" : "No\n";
    cout << out;
    return 0;
}
