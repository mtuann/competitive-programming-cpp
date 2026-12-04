// Template: Segment Tree Beats, full version (range chmin, chmax, add; range sum, max, min)
// Signal: one mutable array with online "a[i] = min(a[i], x)", "a[i] = max(a[i], x)", "a[i] += x" on ranges
//         and range sums, where one plain lazy tag cannot describe a clamp.
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive ranges [l, r] with 1 <= l <= r <= n; |values| <= about 10^17 and sums fit in long long.
// Exposes: SegTreeBeats(n), build(a) with a.size() = n + 1, range_chmin(l, r, x), range_chmax(l, r, x),
//          range_add(l, r, x), range_sum(l, r), range_max(l, r), range_min(l, r).
// Complexity: O(n) build; add / sum / max / min O(log n); chmin and chmax O(log n) amortized without
//             range_add, O(log^2 n) amortized with it (both bounds tight). Memory 4n nodes of 56 bytes.
// Main trap: the O(1) clamp of a node is valid only when max2 < x (chmin) or x < min2 (chmax); a node with one
//            or two distinct values is both a "max" and a "min" node, so each clamp must repair the other side.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-beats/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-beats/rangechminchmaxaddrangesum/

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct SegTreeBeats {
    static constexpr long long NEG = LLONG_MIN, POS = LLONG_MAX;  // "no second maximum / minimum"

    struct Node {
        long long sum = 0, max1 = NEG, max2 = NEG, min1 = POS, min2 = POS, add = 0;
        int maxc = 0, minc = 0;  // how many values equal max1 / min1
    };

    int n;
    vector<Node> t;

    explicit SegTreeBeats(int n) : n(n), t(4 * n) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void range_chmin(int l, int r, long long x) { chmin(1, 1, n, l, r, x); }
    void range_chmax(int l, int r, long long x) { chmax(1, 1, n, l, r, x); }
    void range_add(int l, int r, long long x) { add(1, 1, n, l, r, x); }
    long long range_sum(int l, int r) { return query(1, 1, n, l, r, 0); }
    long long range_max(int l, int r) { return query(1, 1, n, l, r, 1); }
    long long range_min(int l, int r) { return query(1, 1, n, l, r, 2); }

private:
    void pull(int v) {
        const Node &a = t[2 * v], &b = t[2 * v + 1];
        Node &c = t[v];
        c.sum = a.sum + b.sum;
        if (a.max1 == b.max1) c.max1 = a.max1, c.maxc = a.maxc + b.maxc, c.max2 = max(a.max2, b.max2);
        else if (a.max1 > b.max1) c.max1 = a.max1, c.maxc = a.maxc, c.max2 = max(a.max2, b.max1);
        else c.max1 = b.max1, c.maxc = b.maxc, c.max2 = max(a.max1, b.max2);
        if (a.min1 == b.min1) c.min1 = a.min1, c.minc = a.minc + b.minc, c.min2 = min(a.min2, b.min2);
        else if (a.min1 < b.min1) c.min1 = a.min1, c.minc = a.minc, c.min2 = min(a.min2, b.min1);
        else c.min1 = b.min1, c.minc = b.minc, c.min2 = min(a.min1, b.min2);
    }

    void apply_add(int v, int len, long long x) {
        Node &c = t[v];
        c.sum += x * len;
        c.max1 += x, c.min1 += x, c.add += x;
        if (c.max2 != NEG) c.max2 += x;
        if (c.min2 != POS) c.min2 += x;
    }

    // Lower the maxima of v to x; valid when max2 < x. The minimum side changes too if a maximum is also a
    // minimum (one distinct value) or the second minimum (two distinct values).
    void apply_chmin(int v, long long x) {
        Node &c = t[v];
        if (c.max1 <= x) return;
        c.sum -= (c.max1 - x) * c.maxc;
        if (c.min1 == c.max1) c.min1 = x;
        else if (c.min2 == c.max1) c.min2 = x;
        c.max1 = x;
    }

    void apply_chmax(int v, long long x) {
        Node &c = t[v];
        if (c.min1 >= x) return;
        c.sum += (x - c.min1) * c.minc;
        if (c.max1 == c.min1) c.max1 = x;
        else if (c.max2 == c.min1) c.max2 = x;
        c.min1 = x;
    }

    // The pending add first, then the parent's max and min caps.
    void push(int v, int tl, int tr) {
        int tm = (tl + tr) / 2;
        if (t[v].add != 0) {
            apply_add(2 * v, tm - tl + 1, t[v].add);
            apply_add(2 * v + 1, tr - tm, t[v].add);
            t[v].add = 0;
        }
        for (int c : {2 * v, 2 * v + 1}) {
            apply_chmin(c, t[v].max1);
            apply_chmax(c, t[v].min1);
        }
    }

    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            Node &c = t[v];
            c.sum = c.max1 = c.min1 = a[tl];
            c.max2 = NEG, c.min2 = POS, c.maxc = c.minc = 1, c.add = 0;
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        pull(v);
    }

    void chmin(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l || t[v].max1 <= x) return;
        if (l <= tl && tr <= r && t[v].max2 < x) {
            apply_chmin(v, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        chmin(2 * v, tl, tm, l, r, x);
        chmin(2 * v + 1, tm + 1, tr, l, r, x);
        pull(v);
    }

    void chmax(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l || t[v].min1 >= x) return;
        if (l <= tl && tr <= r && t[v].min2 > x) {
            apply_chmax(v, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        chmax(2 * v, tl, tm, l, r, x);
        chmax(2 * v + 1, tm + 1, tr, l, r, x);
        pull(v);
    }

    void add(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l) return;
        if (l <= tl && tr <= r) {
            apply_add(v, tr - tl + 1, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        add(2 * v, tl, tm, l, r, x);
        add(2 * v + 1, tm + 1, tr, l, r, x);
        pull(v);
    }

    // kind 0 = sum, 1 = max, 2 = min
    long long query(int v, int tl, int tr, int l, int r, int kind) {
        if (r < tl || tr < l) return kind == 0 ? 0 : kind == 1 ? NEG : POS;
        if (l <= tl && tr <= r) return kind == 0 ? t[v].sum : kind == 1 ? t[v].max1 : t[v].min1;
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        long long a = query(2 * v, tl, tm, l, r, kind), b = query(2 * v + 1, tm + 1, tr, l, r, kind);
        return kind == 0 ? a + b : kind == 1 ? max(a, b) : min(a, b);
    }
};

int main() {
    // Library Checker sample, converted once to 1-based inclusive ranges.
    SegTreeBeats st(5);
    st.build({0, 1, 2, 3, 4, 5});
    cout << st.range_sum(1, 5) << '\n';  // 15
    st.range_add(3, 4, 100);              // 1 2 103 104 5
    cout << st.range_sum(1, 3) << '\n';  // 106
    st.range_chmin(2, 3, 10);             // 1 2 10 104 5
    cout << st.range_sum(3, 5) << '\n';  // 119
    st.range_chmax(3, 5, 20);             // 1 2 20 104 20
    cout << st.range_sum(1, 5) << '\n';  // 147
    return 0;
}
