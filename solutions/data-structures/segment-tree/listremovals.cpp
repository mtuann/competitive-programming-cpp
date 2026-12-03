// Problem: List Removals
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1749
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/listremovals/
// Template: templates/data-structures/segment-tree-kth-descent.cpp (sum tree over 0/1 counts, kth = prefix-sum descent).
// Convention: 1-based positions; cnt[i] = 1 while x_i is still in the list. The p-th element of the current list is
//             the smallest i with cnt[1] + ... + cnt[i] >= p, so p is used as read.

#include <iostream>
#include <vector>

using namespace std;

struct KthSegTree {
    int n;
    vector<long long> t;  // t[v] = number of remaining elements in the range of node v

    explicit KthSegTree(int n) : n(n), t(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    int kth(long long k) { return t[1] < k ? -1 : kth(1, 1, n, k); }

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

    int kth(int v, int tl, int tr, long long k) {
        if (tl == tr) {
            return tl;
        }
        int tm = (tl + tr) / 2;
        if (t[2 * v] >= k) {
            return kth(2 * v, tl, tm, k);
        }
        return kth(2 * v + 1, tm + 1, tr, k - t[2 * v]);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> x(n + 1);
    for (int i = 1; i <= n; ++i) cin >> x[i];
    KthSegTree st(n);
    st.build(vector<long long>(n + 1, 1));
    for (int step = 0; step < n; ++step) {
        int p;
        cin >> p;
        int i = st.kth(p);
        cout << x[i] << (step + 1 < n ? ' ' : '\n');
        st.update(i, 0);
    }
    return 0;
}
