// Problem: P1456 Monkey King (ZOJ 2334)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P1456
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/monkeyking/
// Several test cases until end of input; N, M <= 1e5, strengths <= 32768. For a conflict x y: -1 if they are
// in one group; otherwise the strongest monkey of each group halves its strength (floor), the groups join,
// and we print the strongest strength of the joined group.
// Leftist MAX-heap + DSU, items 1..N; halving = pop the root, change its key, merge it back as a single node.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct LeftistMaxHeap {
    vector<int> key, lc, rc, dist, fa;

    void reset(int n) {
        key.assign(n + 1, 0), lc.assign(n + 1, 0), rc.assign(n + 1, 0), dist.assign(n + 1, 1), fa.assign(n + 1, 0);
        dist[0] = 0;
        for (int i = 0; i <= n; ++i) fa[i] = i;
    }

    bool before(int x, int y) const { return key[x] != key[y] ? key[x] > key[y] : x < y; }

    int merge(int x, int y) {
        if (!x || !y) return x | y;
        if (before(y, x)) swap(x, y);
        rc[x] = merge(rc[x], y);
        if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);
        dist[x] = dist[rc[x]] + 1;
        return x;
    }

    int find(int x) {
        int r = x;
        while (fa[r] != r) r = fa[r];
        while (fa[x] != r) {
            int nxt = fa[x];
            fa[x] = r;
            x = nxt;
        }
        return r;
    }

    int halve_root(int r) {  // r is a root: take it out, halve it, put it back; returns the new root
        int c = merge(lc[r], rc[r]);
        lc[r] = rc[r] = 0;
        dist[r] = 1;
        key[r] /= 2;
        int t = merge(c, r);
        fa[r] = fa[t] = t;
        if (c) fa[c] = t;
        return t;
    }
};

int main() {
    int n;
    LeftistMaxHeap h;
    while (scanf("%d", &n) == 1) {
        h.reset(n);
        for (int i = 1; i <= n; ++i) scanf("%d", &h.key[i]);
        int m;
        if (scanf("%d", &m) != 1) break;
        while (m--) {
            int x, y;
            scanf("%d %d", &x, &y);
            int a = h.find(x), b = h.find(y);
            if (a == b) {
                printf("-1\n");
                continue;
            }
            a = h.halve_root(a), b = h.halve_root(b);
            int t = h.merge(a, b);
            h.fa[a] = h.fa[b] = t;
            printf("%d\n", h.key[t]);
        }
    }
    return 0;
}
