// Problem: P4148 简单题 (Simple Problem)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4148
// Topic: data structures, k-d tree with insertions (logarithmic method)
// Idea: keep trees of sizes 2^k (the binary digits of the number of points) in one array. An insertion rebuilds the
// last lowbit(n) points into one tree; a query adds the answers of at most 18 trees. No pointers and no free list:
// 32 bytes per point.
// Limits: N <= 5e5, at most 2e5 operations, input XORed with the last answer (online), answers fit in int, 20 MB, 8 s.
// Insert O(log^2 n) amortized, query O(sqrt n).

#include <algorithm>
#include <cstdio>

using namespace std;

const int MAXN = 200005;
struct Point {
    int x, y, w;
} p[MAXN];
struct Node {
    int x0, x1, y0, y1, sum;
} t[MAXN];

void build(int l, int r, int axis) {                  // points [l, r), root m = (l + r) / 2
    if (l >= r) return;
    int m = (l + r) / 2;
    nth_element(p + l, p + m, p + r, [&](const Point& a, const Point& b) { return axis ? a.y < b.y : a.x < b.x; });
    build(l, m, !axis);
    build(m + 1, r, !axis);
    t[m] = {p[m].x, p[m].x, p[m].y, p[m].y, p[m].w};
    int kids[2] = {l < m ? (l + m) / 2 : -1, m + 1 < r ? (m + 1 + r) / 2 : -1};
    for (int c : kids)
        if (c >= 0) {
            t[m].x0 = min(t[m].x0, t[c].x0), t[m].x1 = max(t[m].x1, t[c].x1);
            t[m].y0 = min(t[m].y0, t[c].y0), t[m].y1 = max(t[m].y1, t[c].y1);
            t[m].sum += t[c].sum;
        }
}

int X0, X1, Y0, Y1;
int sum(int l, int r) {
    if (l >= r) return 0;
    int m = (l + r) / 2;
    const Node& b = t[m];
    if (b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0) return 0;
    if (X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1) return b.sum;
    bool in = X0 <= p[m].x && p[m].x <= X1 && Y0 <= p[m].y && p[m].y <= Y1;
    return (in ? p[m].w : 0) + sum(l, m) + sum(m + 1, r);
}

int main() {
    int board, type, n = 0, last = 0;
    if (scanf("%d", &board) != 1) return 0;
    while (scanf("%d", &type) == 1 && type != 3) {
        if (type == 1) {
            int x, y, a;
            scanf("%d %d %d", &x, &y, &a);
            p[n++] = {x ^ last, y ^ last, a ^ last};
            build(n - (n & -n), n, 0);
        } else {
            scanf("%d %d %d %d", &X0, &Y0, &X1, &Y1);
            X0 ^= last, Y0 ^= last, X1 ^= last, Y1 ^= last;
            last = 0;
            for (int k = 17, l = 0; k >= 0; --k)
                if (n >> k & 1) last += sum(l, l + (1 << k)), l += 1 << k;
            printf("%d\n", last);
        }
    }
    return 0;
}
