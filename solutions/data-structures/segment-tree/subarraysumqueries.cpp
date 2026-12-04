// Problem: Subarray Sum Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1190
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/subarraysumqueries/
// Template: templates/data-structures/segment-tree-max-subarray.cpp, with the EMPTY subarray allowed: pref, suf and
// best are at least 0, a leaf is (x, max(x, 0), max(x, 0), max(x, 0)), and the identity (0, 0, 0, 0) exists.
// Convention: 1-based a[1..n], node 1 over [1, n]; the answer after each set is the root's best (the whole array).

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

struct Node {
    long long sum, pref, suf, best;  // total, best prefix, best suffix, best subarray (each may be empty, so >= 0)
};

Node leaf(long long x) {
    long long p = max(x, 0LL);
    return {x, p, p, p};
}

Node merge(const Node &L, const Node &R) {
    return {L.sum + R.sum, max(L.pref, L.sum + R.pref), max(R.suf, R.sum + L.suf), max({L.best, R.best, L.suf + R.pref})};
}

int n;
vector<Node> t;

void build(int v, int tl, int tr, const vector<long long> &a) {
    if (tl == tr) {
        t[v] = leaf(a[tl]);
        return;
    }
    int tm = (tl + tr) / 2;
    build(2 * v, tl, tm, a);
    build(2 * v + 1, tm + 1, tr, a);
    t[v] = merge(t[2 * v], t[2 * v + 1]);
}

void update(int v, int tl, int tr, int pos, long long val) {
    if (tl == tr) {
        t[v] = leaf(val);
        return;
    }
    int tm = (tl + tr) / 2;
    if (pos <= tm) update(2 * v, tl, tm, pos, val);
    else update(2 * v + 1, tm + 1, tr, pos, val);
    t[v] = merge(t[2 * v], t[2 * v + 1]);
}

int main() {
    int m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    t.assign(4 * n, Node{0, 0, 0, 0});
    build(1, 1, n, a);
    for (int i = 0; i < m; ++i) {
        int k;
        long long x;
        scanf("%d %lld", &k, &x);
        update(1, 1, n, k, x);
        printf("%lld\n", t[1].best);
    }
    return 0;
}
