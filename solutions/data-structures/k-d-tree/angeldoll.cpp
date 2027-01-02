// Problem: P4169 [Violet] 天使玩偶/SJY摆棋子 (Angel Doll)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4169
// Topic: data structures, nearest point with insertions; CDQ divide and conquer over time (the offline solution with a
// worst-case bound; the online k-d forest is in variants/)
// Idea: reflect the plane four times so that the nearest point is to the lower left of the query; there the distance
// is (X + Y) - (x + y), so a query needs the largest x + y over earlier points with x <= X, y <= Y: CDQ over time,
// two pointers over x, a Fenwick tree of prefix maxima over y.
// Limits: n, m <= 3e5, 0 <= x, y <= 1e6, 4 s. O((n + m) log^2) in the worst case, offline.

#include <algorithm>
#include <cstdio>
#include <cstring>

using namespace std;

const int C = 1000001, MAXQ = 600005;
struct Item {
    int x, y, id;                                     // id = -1: a point; else the number of the query
} a[MAXQ], v[MAXQ], tmp[MAXQ];
int bit[C + 2], ans[MAXQ];

void cdq(int l, int r) {                              // v[l..r) in time order; sorted by x afterwards
    if (r - l <= 1) return;
    int m = (l + r) / 2;
    cdq(l, m), cdq(m, r);
    int i = l;
    for (int j = m; j < r; ++j) {
        if (v[j].id < 0) continue;
        for (; i < m && v[i].x <= v[j].x; ++i)
            if (v[i].id < 0) for (int k = v[i].y; k <= C; k += k & -k) bit[k] = max(bit[k], v[i].x + v[i].y);
        int best = 0;                                 // 0 = no point yet: every x + y is at least 2
        for (int k = v[j].y; k > 0; k -= k & -k) best = max(best, bit[k]);
        if (best) ans[v[j].id] = min(ans[v[j].id], v[j].x + v[j].y - best);
    }
    while (i-- > l)
        if (v[i].id < 0) for (int k = v[i].y; k <= C && bit[k]; k += k & -k) bit[k] = 0;
    merge(v + l, v + m, v + m, v + r, tmp + l, [](const Item& p, const Item& q) { return p.x < q.x; });
    copy(tmp + l, tmp + r, v + l);
}

int main() {
    int n, m, q = 0;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    for (int i = 0; i < n; ++i) scanf("%d %d", &a[i].x, &a[i].y), a[i].id = -1;
    for (int i = n; i < n + m; ++i) {
        int type;
        scanf("%d %d %d", &type, &a[i].x, &a[i].y);
        a[i].id = type == 1 ? -1 : q++;
    }
    fill(ans, ans + q, 1 << 30);
    for (int flip = 0; flip < 4; ++flip) {
        for (int i = 0; i < n + m; ++i) {             // coordinates in 1..C after the reflection
            v[i] = a[i];
            v[i].x = flip & 1 ? C - a[i].x : a[i].x + 1;
            v[i].y = flip & 2 ? C - a[i].y : a[i].y + 1;
        }
        sort(v, v + n, [](const Item& p, const Item& s) { return p.x < s.x; });   // not needed, only faster merges
        cdq(0, n + m);
    }
    for (int i = 0; i < q; ++i) printf("%d\n", ans[i]);
    return 0;
}
