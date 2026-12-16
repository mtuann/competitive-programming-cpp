// Problem: Hotel Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1143
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-descent-custom-nodes/hotelqueries/
// Template: templates/data-structures/segment-tree-min-max-descent.cpp (max tree + descent to the first large element).
// Convention: 1-based hotels h[1..n]; mx[v] = largest number of free rooms in the range of node v.
//             first_at_least(r) = smallest i with h[i] >= r, or 0 when mx[1] < r (the judge wants 0).

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct MaxSegTree {
    int n;
    vector<long long> mx;

    explicit MaxSegTree(int n) : n(n), mx(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    int first_at_least(long long x) { return mx[1] < x ? 0 : descend(1, 1, n, x); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            mx[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        mx[v] = max(mx[2 * v], mx[2 * v + 1]);
    }

    void update(int v, int tl, int tr, int pos, long long val) {
        if (tl == tr) {
            mx[v] = val;
            return;
        }
        int tm = (tl + tr) / 2;
        if (pos <= tm) {
            update(2 * v, tl, tm, pos, val);
        } else {
            update(2 * v + 1, tm + 1, tr, pos, val);
        }
        mx[v] = max(mx[2 * v], mx[2 * v + 1]);
    }

    // Called only when mx[v] >= x: the answer is inside [tl, tr]; one node per level.
    int descend(int v, int tl, int tr, long long x) {
        if (tl == tr) {
            return tl;
        }
        int tm = (tl + tr) / 2;
        if (mx[2 * v] >= x) {
            return descend(2 * v, tl, tm, x);
        }
        return descend(2 * v + 1, tm + 1, tr, x);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<long long> h(n + 1);
    for (int i = 1; i <= n; ++i) cin >> h[i];
    MaxSegTree st(n);
    st.build(h);
    string out;
    for (int j = 0; j < m; ++j) {
        long long r;
        cin >> r;
        int i = st.first_at_least(r);
        if (i != 0) {
            h[i] -= r;
            st.update(i, h[i]);
        }
        out += to_string(i);
        out += (j + 1 < m ? ' ' : '\n');
    }
    cout << out;
    return 0;
}
