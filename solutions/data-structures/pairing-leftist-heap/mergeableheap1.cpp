// Problem: P3377 [Template] Mergeable Heap 1
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3377
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/mergeableheap1/
// n, m <= 1e5; "1 x y" melds the heaps of x and y (ignored if one is deleted or both are in one heap);
// "2 x" prints and deletes the minimum of x's heap (smallest index on ties), or prints -1 if x is deleted.
// Leftist heap + DSU (templates/data-structures/leftist-heap-meldable-pq.cpp), items 1..n.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

struct LeftistHeap {
    vector<long long> key;
    vector<int> lc, rc, dist, fa;
    vector<char> dead;

    explicit LeftistHeap(const vector<long long>& a)  // a[1..n]
        : key(a), lc(a.size()), rc(a.size()), dist(a.size(), 1), fa(a.size()), dead(a.size()) {
        dist[0] = 0;
        for (int i = 0; i < (int)a.size(); ++i) fa[i] = i;
    }

    bool before(int x, int y) const { return key[x] != key[y] ? key[x] < key[y] : x < y; }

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

    int root_of(int x) { return dead[x] ? 0 : find(x); }

    void meld(int x, int y) {
        x = root_of(x), y = root_of(y);
        if (!x || !y || x == y) return;
        fa[x] = fa[y] = merge(x, y);
    }

    int pop(int x) {
        int r = root_of(x);
        if (!r) return 0;
        dead[r] = 1;
        int c = merge(lc[r], rc[r]);
        fa[r] = fa[c] = c;
        lc[r] = rc[r] = 0;
        return r;
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    LeftistHeap h(a);
    while (m--) {
        int type, x, y;
        scanf("%d %d", &type, &x);
        if (type == 1) {
            scanf("%d", &y);
            h.meld(x, y);
        } else {
            int r = h.pop(x);
            printf("%lld\n", r ? h.key[r] : -1LL);
        }
    }
    return 0;
}
