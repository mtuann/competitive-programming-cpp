// Problem: Segment Add Get Min
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/segment_add_get_min
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/cht-li-chao/segmentaddgetmin/
//
// Li Chao tree with segment insertion (templates/dp/li-chao-tree.cpp) over the COMPRESSED query points:
// the input is read first, the tree's leaves are the k distinct query x's in sorted order, and a line is
// always evaluated at the real coordinate xs[i]. A segment [l, r) covers the leaves with l <= xs[i] < r.
// Why compress: over the raw domain [-1e9, 1e9] the 4e5 segments create about 1e7 nodes; here at most 2k.

#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>

using namespace std;

struct LiChaoOnPoints {
    struct Line {
        long long m = 0, b = 0;
        bool empty = true;
        __int128 eval(long long x) const { return (__int128)m * x + b; }
    };
    vector<long long> xs;  // sorted distinct query points; leaf i stands for x = xs[i]
    vector<Line> line;     // node v covers leaves [l, r]; heap layout, children 2v and 2v + 1
    explicit LiChaoOnPoints(vector<long long> pts) : xs(std::move(pts)), line(4 * max<size_t>(xs.size(), 1)) {}

    void add_line(int v, int l, int r, Line ln) {
        if (line[v].empty) { line[v] = ln; return; }
        int mid = (l + r) / 2;
        bool left_better = ln.eval(xs[l]) < line[v].eval(xs[l]);
        bool mid_better = ln.eval(xs[mid]) < line[v].eval(xs[mid]);
        if (mid_better) swap(ln, line[v]);
        if (l == r) return;
        if (left_better != mid_better) add_line(2 * v, l, mid, ln);
        else add_line(2 * v + 1, mid + 1, r, ln);
    }
    // Insert on the canonical nodes of the leaf range [ql, qr].
    void add_segment(int v, int l, int r, int ql, int qr, const Line &ln) {
        if (qr < l || r < ql) return;
        if (ql <= l && r <= qr) { add_line(v, l, r, ln); return; }
        int mid = (l + r) / 2;
        add_segment(2 * v, l, mid, ql, qr, ln);
        add_segment(2 * v + 1, mid + 1, r, ql, qr, ln);
    }
    // y = m*x + b for l <= x < r (half-open, as in the statement).
    void add(long long l, long long r, long long m, long long b) {
        int ql = (int)(lower_bound(xs.begin(), xs.end(), l) - xs.begin());
        int qr = (int)(lower_bound(xs.begin(), xs.end(), r) - xs.begin()) - 1;
        if (ql <= qr) add_segment(1, 0, (int)xs.size() - 1, ql, qr, Line{m, b, false});
    }
    // Minimum at x = xs[i]; LLONG_MAX if no segment covers it.
    long long query(int i) const {
        __int128 best = LLONG_MAX;
        int v = 1, l = 0, r = (int)xs.size() - 1;
        while (true) {
            if (!line[v].empty) best = min(best, line[v].eval(xs[i]));
            if (l == r) break;
            int mid = (l + r) / 2;
            if (i <= mid) v = 2 * v, r = mid;
            else v = 2 * v + 1, l = mid + 1;
        }
        return (long long)best;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    struct Op { int type; long long l, r, a, b; };
    vector<Op> ops;
    ops.reserve(n + q);
    for (int i = 0; i < n; ++i) {
        Op o{0, 0, 0, 0, 0};
        cin >> o.l >> o.r >> o.a >> o.b;
        ops.push_back(o);
    }
    vector<long long> pts;
    for (int i = 0; i < q; ++i) {
        Op o{0, 0, 0, 0, 0};
        cin >> o.type;
        if (o.type == 0) cin >> o.l >> o.r >> o.a >> o.b;
        else cin >> o.l, pts.push_back(o.l);
        ops.push_back(o);
    }
    sort(pts.begin(), pts.end());
    pts.erase(unique(pts.begin(), pts.end()), pts.end());
    if (pts.empty()) return 0;  // no query: nothing to print
    LiChaoOnPoints tree(pts);
    for (const Op &o : ops) {
        if (o.type == 0) {
            tree.add(o.l, o.r, o.a, o.b);
        } else {
            int i = (int)(lower_bound(pts.begin(), pts.end(), o.l) - pts.begin());
            long long ans = tree.query(i);
            if (ans == LLONG_MAX) cout << "INFINITY\n";
            else cout << ans << '\n';
        }
    }
    return 0;
}
