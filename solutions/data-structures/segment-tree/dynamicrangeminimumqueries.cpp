// Problem: Dynamic Range Minimum Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1649
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/dynamicrangeminimumqueries/
// Template: templates/data-structures/segment-tree-recursive-sum.cpp with the merge changed (+ -> min) and the identity (0 -> INF).
// Convention: 1-based a[1..n], node 1 over [1, n], inclusive query [a, b]: the input is used as read.

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct SegTree {
    static constexpr long long INF = LLONG_MAX;
    int n;
    vector<long long> t;  // t[v] = minimum of a over the range of node v

    explicit SegTree(int n) : n(n), t(4 * n, INF) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    long long query(int l, int r) { return query(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            t[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        t[v] = min(t[2 * v], t[2 * v + 1]);
    }

    void update(int v, int tl, int tr, int pos, long long val) {
        if (tl == tr) {
            t[v] = val;
            return;
        }
        int tm = (tl + tr) / 2;
        if (pos <= tm) {
            update(2 * v, tl, tm, pos, val);
        } else {
            update(2 * v + 1, tm + 1, tr, pos, val);
        }
        t[v] = min(t[2 * v], t[2 * v + 1]);
    }

    long long query(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return INF;
        }
        if (l <= tl && tr <= r) {
            return t[v];
        }
        int tm = (tl + tr) / 2;
        return min(query(2 * v, tl, tm, l, r), query(2 * v + 1, tm + 1, tr, l, r));
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) {
        cin >> a[i];
    }
    SegTree st(n);
    st.build(a);

    while (q--) {
        int type, x, y;
        cin >> type >> x >> y;
        if (type == 1) {
            st.update(x, y);  // a[k] = u
        } else {
            cout << st.query(x, y) << '\n';  // min of a[a..b]
        }
    }
    return 0;
}
