// Problem: New Roads Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2101
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/parallel-binary-search/newroadsqueries/
// Idea: parallel binary search. "a and b are connected after day t" is monotone in t, so every query has a
// first good day in [0, m] or never (m + 1). All queries keep an interval (lo, hi] and are binary-searched
// together: each round sorts the open queries by mid (counting sort), rebuilds the DSU from day 0, adds the roads
// of days 1, 2, ... and tests every query when the sweep reaches its mid. About log2(m + 2) = 18 rounds.
// Convention: cities 1..n (DSU of size n + 1), roads numbered 1..m by day, query ids 0..q-1 in input order.
// Complexity: O((n + m + q) log m * alpha(n)) time, O(n + m + q) memory.

#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

struct DSU {  // cities 1..n, union by size, iterative find with path compression
    vector<int> parent, size;
    explicit DSU(int n) : parent(n + 1), size(n + 1, 1) { iota(parent.begin(), parent.end(), 0); }
    void reset() {
        iota(parent.begin(), parent.end(), 0);
        fill(size.begin(), size.end(), 1);
    }
    int find(int x) {
        int r = x;
        while (parent[r] != r) r = parent[r];
        while (parent[x] != r) {
            int nxt = parent[x];
            parent[x] = r;
            x = nxt;
        }
        return r;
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

    int n, m, q;
    cin >> n >> m >> q;
    vector<int> ra(m + 1), rb(m + 1);  // road of day t, t = 1..m
    for (int t = 1; t <= m; ++t) cin >> ra[t] >> rb[t];
    vector<int> qa(q), qb(q);
    for (int j = 0; j < q; ++j) cin >> qa[j] >> qb[j];

    vector<int> lo(q, -1), hi(q, m + 1);  // the answer of query j is in (lo[j], hi[j]]; m + 1 = never
    vector<int> start(m + 2), order(q);
    DSU dsu(n);
    while (true) {
        fill(start.begin(), start.end(), 0);
        int open = 0;
        for (int j = 0; j < q; ++j)
            if (hi[j] - lo[j] > 1) ++start[(lo[j] + hi[j]) / 2 + 1], ++open;
        if (open == 0) break;
        for (int t = 0; t <= m; ++t) start[t + 1] += start[t];
        vector<int> pos(start.begin(), start.end() - 1);
        for (int j = 0; j < q; ++j)
            if (hi[j] - lo[j] > 1) order[pos[(lo[j] + hi[j]) / 2]++] = j;

        dsu.reset();
        for (int t = 0; t <= m; ++t) {
            if (t > 0) dsu.unite(ra[t], rb[t]);
            for (int k = start[t]; k < start[t + 1]; ++k) {
                int j = order[k];
                if (dsu.find(qa[j]) == dsu.find(qb[j])) hi[j] = t;
                else lo[j] = t;
            }
        }
    }

    string out;
    for (int j = 0; j < q; ++j) out += to_string(hi[j] == m + 1 ? -1 : hi[j]) + '\n';
    cout << out;
    return 0;
}
