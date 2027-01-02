// Problem: P4169 [Violet] 天使玩偶/SJY摆棋子 (Angel Doll)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4169
// Topic: data structures, k-d tree with insertions (logarithmic method), nearest point in Manhattan distance
// Idea: a forest of k-d trees whose sizes are the binary digits of the number of points; an insertion rebuilds the
// last lowbit(n) points, a query searches the trees from the largest to the smallest and shares one best distance.
// Limits: n, m <= 3e5, 0 <= x, y <= 1e6, 4 s, 512 MB. Insert O(log^2 n) amortized; queries are fast in practice and
// have no good worst-case bound: points on one anti-diagonal line with queries on one side of it are all at the same
// Manhattan distance, and every query opens every box. The offline CDQ solution (main file) has a bound.

#include <algorithm>
#include <cstdio>

using namespace std;

const int MAXN = 600005;
struct Point {
    int x, y;
} p[MAXN];
struct Box {
    int x0, x1, y0, y1;
} t[MAXN];

void build(int l, int r) {                            // points [l, r), root m = (l + r) / 2
    if (l >= r) return;
    int m = (l + r) / 2;
    Box b = {p[l].x, p[l].x, p[l].y, p[l].y};
    for (int i = l; i < r; ++i) {
        b.x0 = min(b.x0, p[i].x), b.x1 = max(b.x1, p[i].x);
        b.y0 = min(b.y0, p[i].y), b.y1 = max(b.y1, p[i].y);
    }
    t[m] = b;
    bool by_y = b.y1 - b.y0 > b.x1 - b.x0;            // the wider side
    nth_element(p + l, p + m, p + r, [&](const Point& a, const Point& c) { return by_y ? a.y < c.y : a.x < c.x; });
    build(l, m);
    build(m + 1, r);
}

int qx, qy, best;
int box_near(int m) { return max({t[m].x0 - qx, qx - t[m].x1, 0}) + max({t[m].y0 - qy, qy - t[m].y1, 0}); }
void nearest(int l, int r) {                          // l < r, and the box of [l, r) is closer than best
    int m = (l + r) / 2;
    best = min(best, abs(p[m].x - qx) + abs(p[m].y - qy));
    int cl[2] = {l, m + 1}, cr[2] = {m, r}, bound[2] = {best, best};
    for (int c : {0, 1}) if (cl[c] < cr[c]) bound[c] = box_near((cl[c] + cr[c]) / 2);
    int first = bound[1] < bound[0];
    for (int c : {first, 1 - first})
        if (cl[c] < cr[c] && bound[c] < best) nearest(cl[c], cr[c]);
}

template <class F>
void each_tree(int n, F f) {                          // the binary digits of n, largest tree first
    for (int k = 19, l = 0; k >= 0; --k)
        if (n >> k & 1) f(l, l + (1 << k)), l += 1 << k;
}

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    for (int i = 0; i < n; ++i) scanf("%d %d", &p[i].x, &p[i].y);
    each_tree(n, [](int l, int r) { build(l, r); });
    while (m--) {
        int type, x, y;
        scanf("%d %d %d", &type, &x, &y);
        if (type == 1) {
            p[n++] = {x, y};
            build(n - (n & -n), n);
        } else {
            qx = x, qy = y, best = 1 << 30;
            each_tree(n, [](int l, int r) { if (box_near((l + r) / 2) < best) nearest(l, r); });
            printf("%d\n", best);
        }
    }
    return 0;
}
