// Template: recursive segment tree for minimum and maximum, with a descent (first index >= l with a[i] >= x)
// Signal: point updates with range min / max queries; "first position from l whose value reaches x".
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive query [l, r] with 1 <= l <= r <= n; values are long long.
// Exposes: MinMaxSegTree(n), build(a) with a.size() = n + 1, update(pos, val) sets a[pos] = val,
//          query_min(l, r), query_max(l, r), first_at_least(l, x) = smallest i >= l with a[i] >= x, or -1.
// Complexity: O(n) build, O(log n) update, query and descent; 8n numbers of memory (two arrays of 4n).
// Main trap: the identity of min is +infinity and that of max is -infinity; returning 0 for a node outside the range is wrong.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/dynamicrangeminimumqueries/

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct MinMaxSegTree {
    static constexpr long long INF = LLONG_MAX;
    int n;
    vector<long long> mn, mx;  // minimum and maximum of a over the range of node v

    explicit MinMaxSegTree(int n) : n(n), mn(4 * n, INF), mx(4 * n, -INF) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    long long query_min(int l, int r) { return query_min(1, 1, n, l, r); }
    long long query_max(int l, int r) { return query_max(1, 1, n, l, r); }
    int first_at_least(int l, long long x) { return first_at_least(1, 1, n, l, x); }

private:
    void pull(int v) {
        mn[v] = min(mn[2 * v], mn[2 * v + 1]);
        mx[v] = max(mx[2 * v], mx[2 * v + 1]);
    }

    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            mn[v] = mx[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        pull(v);
    }

    void update(int v, int tl, int tr, int pos, long long val) {
        if (tl == tr) {
            mn[v] = mx[v] = val;
            return;
        }
        int tm = (tl + tr) / 2;
        if (pos <= tm) {
            update(2 * v, tl, tm, pos, val);
        } else {
            update(2 * v + 1, tm + 1, tr, pos, val);
        }
        pull(v);
    }

    long long query_min(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return INF;
        }
        if (l <= tl && tr <= r) {
            return mn[v];
        }
        int tm = (tl + tr) / 2;
        return min(query_min(2 * v, tl, tm, l, r), query_min(2 * v + 1, tm + 1, tr, l, r));
    }

    long long query_max(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return -INF;
        }
        if (l <= tl && tr <= r) {
            return mx[v];
        }
        int tm = (tl + tr) / 2;
        return max(query_max(2 * v, tl, tm, l, r), query_max(2 * v + 1, tm + 1, tr, l, r));
    }

    int first_at_least(int v, int tl, int tr, int l, long long x) {
        if (tr < l || mx[v] < x) {
            return -1;
        }
        if (tl == tr) {
            return tl;
        }
        int tm = (tl + tr) / 2;
        int res = first_at_least(2 * v, tl, tm, l, x);
        if (res == -1) {
            res = first_at_least(2 * v + 1, tm + 1, tr, l, x);
        }
        return res;
    }
};

int main() {
    vector<long long> a = {0, 5, 3, 7, 2, 6, 1, 9, 4};  // a[1..8]
    MinMaxSegTree st(8);
    st.build(a);
    cout << st.query_min(2, 6) << ' ' << st.query_max(2, 6) << '\n';  // 1 7
    cout << st.first_at_least(2, 8) << '\n';                          // 7 (a[7] = 9)
    st.update(4, 8);
    cout << st.first_at_least(2, 8) << '\n';                          // 4
    return 0;
}
