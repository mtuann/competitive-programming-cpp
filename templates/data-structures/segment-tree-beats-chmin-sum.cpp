// Template: Segment Tree Beats, core version (range chmin, range max, range sum)
// Signal: online "a[i] = min(a[i], x) for i in [l, r]" mixed with range max / range sum queries (HDU 5306).
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive ranges [l, r] with 1 <= l <= r <= n; values and sums fit in long long.
// Exposes: BeatsChmin(n), build(a) with a.size() = n + 1, range_chmin(l, r, x), range_max(l, r), range_sum(l, r).
// Complexity: O(n) build; range_max, range_sum O(log n); range_chmin O(log n) amortized:
//             m operations cost O((n + m) log n) in total (potential = distinct values per node).
//             Memory 4n nodes of 32 bytes.
// Main trap: the O(1) node update is valid only when max2 < x < max1 (max2 = STRICT second maximum).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-beats/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-beats/gorgeoussequence/

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct BeatsChmin {
    struct Node {
        long long sum = 0;
        long long max1 = LLONG_MIN;  // largest value in the range
        long long max2 = LLONG_MIN;  // largest value < max1 (LLONG_MIN if all values are equal)
        int cnt = 0;                 // how many values equal max1
    };

    int n;
    vector<Node> t;

    explicit BeatsChmin(int n) : n(n), t(4 * n) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void range_chmin(int l, int r, long long x) { range_chmin(1, 1, n, l, r, x); }
    long long range_max(int l, int r) { return range_max(1, 1, n, l, r); }
    long long range_sum(int l, int r) { return range_sum(1, 1, n, l, r); }

private:
    void pull(int v) {
        const Node &a = t[2 * v], &b = t[2 * v + 1];
        Node &c = t[v];
        c.sum = a.sum + b.sum;
        if (a.max1 == b.max1) {
            c.max1 = a.max1, c.cnt = a.cnt + b.cnt, c.max2 = max(a.max2, b.max2);
        } else if (a.max1 > b.max1) {
            c.max1 = a.max1, c.cnt = a.cnt, c.max2 = max(a.max2, b.max1);
        } else {
            c.max1 = b.max1, c.cnt = b.cnt, c.max2 = max(a.max1, b.max2);
        }
    }

    // Only the maxima of node v change: valid when max2 < x (they all become x and stay the maximum).
    void apply_chmin(int v, long long x) {
        if (t[v].max1 <= x) return;
        t[v].sum -= (t[v].max1 - x) * t[v].cnt;
        t[v].max1 = x;
    }

    // A child whose maximum exceeds the parent's still owes the parent's cap.
    void push(int v) {
        apply_chmin(2 * v, t[v].max1);
        apply_chmin(2 * v + 1, t[v].max1);
    }

    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            t[v] = {a[tl], a[tl], LLONG_MIN, 1};
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        pull(v);
    }

    void range_chmin(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l || t[v].max1 <= x) return;   // break: outside, or nothing above x
        if (l <= tl && tr <= r && t[v].max2 < x) {          // tag: only the maxima change
            apply_chmin(v, x);
            return;
        }
        push(v);                                            // otherwise go down (an "extra" node if covered)
        int tm = (tl + tr) / 2;
        range_chmin(2 * v, tl, tm, l, r, x);
        range_chmin(2 * v + 1, tm + 1, tr, l, r, x);
        pull(v);
    }

    long long range_max(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) return LLONG_MIN;
        if (l <= tl && tr <= r) return t[v].max1;
        push(v);
        int tm = (tl + tr) / 2;
        return max(range_max(2 * v, tl, tm, l, r), range_max(2 * v + 1, tm + 1, tr, l, r));
    }

    long long range_sum(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) return 0;
        if (l <= tl && tr <= r) return t[v].sum;
        push(v);
        int tm = (tl + tr) / 2;
        return range_sum(2 * v, tl, tm, l, r) + range_sum(2 * v + 1, tm + 1, tr, l, r);
    }
};

int main() {
    // The worked example of the topic page.
    BeatsChmin st(8);
    st.build({0, 4, 9, 2, 7, 5, 8, 1, 6});
    st.range_chmin(1, 8, 6);   // 4 6 2 6 5 6 1 6
    st.range_chmin(2, 5, 3);   // 4 3 2 3 3 6 1 6
    cout << st.range_sum(1, 4) << ' ' << st.range_max(1, 8) << '\n';  // 12 6
    return 0;
}
