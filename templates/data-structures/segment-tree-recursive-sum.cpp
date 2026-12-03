// Template: recursive segment tree (point set, range sum)
// Signal: point updates interleaved with range queries on one array; the base of every other segment tree.
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive query [l, r] with 1 <= l <= r <= n; sums fit in long long.
// Exposes: SegTree(n), build(a) with a.size() = n + 1, update(pos, val) sets a[pos] = val, query(l, r) = a[l] + ... + a[r].
// Complexity: O(n) build, O(log n) update and query, 4n numbers of memory, recursion depth about log2(n) + 1.
// Main trap: a node partly inside [l, r] must ask both children; returning t[v] there counts elements outside the range.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/dynamicrangeminimumqueries/

#include <iostream>
#include <vector>

using namespace std;

struct SegTree {
    int n;
    vector<long long> t;  // t[v] = sum of a over the range of node v

    explicit SegTree(int n) : n(n), t(4 * n, 0) {}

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
        t[v] = t[2 * v] + t[2 * v + 1];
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
        t[v] = t[2 * v] + t[2 * v + 1];
    }

    long long query(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return 0;
        }
        if (l <= tl && tr <= r) {
            return t[v];
        }
        int tm = (tl + tr) / 2;
        return query(2 * v, tl, tm, l, r) + query(2 * v + 1, tm + 1, tr, l, r);
    }
};

int main() {
    vector<long long> a = {0, 5, 3, 7, 2, 6, 1};  // a[1..6]
    SegTree st(6);
    st.build(a);
    cout << st.query(2, 5) << '\n';  // 3 + 7 + 2 + 6 = 18
    st.update(4, 10);
    cout << st.query(2, 5) << '\n';  // 3 + 7 + 10 + 6 = 26
    return 0;
}
