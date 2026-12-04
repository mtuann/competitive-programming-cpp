// Problem: Range Chmin Chmax Add Range Sum
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/range_chmin_chmax_add_range_sum
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-beats/rangechminchmaxaddrangesum/
// Template: templates/data-structures/segment-tree-beats.cpp (copied below, unchanged)
// The judge gives 0-based half-open [l, r); the template is 1-based inclusive: [l + 1, r] (converted once, in main).

#include <algorithm>
#include <climits>
#include <cstdio>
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
    int n = (int)read(), q = (int)read();
    vector<long long> a(n + 1, 0);
    for (int i = 1; i <= n; ++i) a[i] = read();
    SegTreeBeats st(n);
    st.build(a);
    while (q--) {
        int type = (int)read();
        int l = (int)read() + 1, r = (int)read();  // [l, r) 0-based -> [l + 1, r] 1-based
        if (type == 3) {
            printf("%lld\n", st.range_sum(l, r));
            continue;
        }
        long long b = read();
        if (type == 0) st.range_chmin(l, r, b);
        else if (type == 1) st.range_chmax(l, r, b);
        else st.range_add(l, r, b);
    }
    return 0;
}
