// Template: recursive sum segment tree with a prefix-sum descent (smallest p with a[1] + ... + a[p] >= k)
// Signal: "the k-th remaining element", "the k-th one", "the first prefix whose sum reaches k", with point updates.
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          every a[i] >= 0 (the descent needs non-decreasing prefix sums); sums fit in long long; k >= 1.
// Exposes: KthSegTree(n), build(a) with a.size() = n + 1, update(pos, val) sets a[pos] = val,
//          query(l, r) = a[l] + ... + a[r], kth(k) = smallest p with a[1] + ... + a[p] >= k, or -1 if the total is < k.
// Complexity: O(n) build, O(log n) update, query and kth (one root-to-leaf walk); 4n numbers of memory.
// Main trap: going right without subtracting the left child's sum from k; a negative a[i] breaks the descent silently.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-descent-custom-nodes/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree/listremovals/

#include <iostream>
#include <vector>

using namespace std;

struct KthSegTree {
    int n;
    vector<long long> t;  // t[v] = sum of a over the range of node v

    explicit KthSegTree(int n) : n(n), t(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    long long query(int l, int r) { return query(1, 1, n, l, r); }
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

    // Invariant: 1 <= k <= t[v]; the answer is inside [tl, tr], counted from tl.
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
    vector<long long> a = {0, 1, 0, 1, 1, 0, 1, 0, 1};  // a[1..8], counts of a 0/1 list
    KthSegTree st(8);
    st.build(a);
    cout << st.kth(3) << ' ' << st.kth(5) << ' ' << st.kth(6) << '\n';  // 4 8 -1
    st.update(3, 0);                                                    // remove the second one
    cout << st.kth(3) << ' ' << st.query(1, 4) << '\n';                 // 6 2
    return 0;
}
