// Problem: Gorgeous Sequence
// Judge: HDU
// Source URL: http://acm.hdu.edu.cn/showproblem.php?pid=5306
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-beats/gorgeoussequence/
// Template: templates/data-structures/segment-tree-beats-chmin-sum.cpp, except 2 * 2^ceil(log2 n) nodes, not 4n (HDU: 128 MiB)
// Input is 1-based and inclusive, like the template: no conversion.

#include <algorithm>
#include <climits>
#include <cstdio>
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

    explicit BeatsChmin(int n) : n(n), t(n > 1 ? 2 << (32 - __builtin_clz(n - 1)) : 2) {}  // 2 * 2^ceil(log2 n): 67 MB at n = 10^6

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

static char buf[1 << 16];
static size_t len = 0, pos = 0;
static int gc() {
    if (pos == len) {
        len = fread(buf, 1, sizeof buf, stdin), pos = 0;
        if (len == 0) return -1;
    }
    return buf[pos++];
}
static long long read() {
    int c = gc();
    while (c != '-' && (c < '0' || c > '9')) c = gc();
    bool neg = c == '-';
    if (neg) c = gc();
    long long x = 0;
    for (; c >= '0' && c <= '9'; c = gc()) x = x * 10 + (c - '0');
    return neg ? -x : x;
}

int main() {
    int T = (int)read();
    while (T--) {
        int n = (int)read(), m = (int)read();
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = read();
        BeatsChmin st(n);
        st.build(a);
        while (m--) {
            int type = (int)read(), x = (int)read(), y = (int)read();
            if (type == 0) st.range_chmin(x, y, read());
            else if (type == 1) printf("%lld\n", st.range_max(x, y));
            else printf("%lld\n", st.range_sum(x, y));
        }
    }
    return 0;
}
