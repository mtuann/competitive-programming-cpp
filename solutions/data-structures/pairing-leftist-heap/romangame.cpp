// Problem: P2713 Roman Game (罗马游戏)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P2713
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/romangame/
// n <= 1e6 soldiers, m <= 1e5 commands, distinct scores 0..1e7. "M i j" joins the groups of i and j (ignored
// if i or j is dead; i and j may already be in one group); "K i" kills the lowest score of i's group and
// prints it, or prints 0 if i is dead. The same leftist heap + DSU as P3377, with "0" instead of "-1".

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
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%lld", &a[i]);
    LeftistHeap h(a);
    int m;
    scanf("%d", &m);
    char op[4];
    while (m--) {
        int i, j;
        scanf("%s %d", op, &i);
        if (op[0] == 'M') {
            scanf("%d", &j);
            h.meld(i, j);
        } else {
            int r = h.pop(i);
            printf("%lld\n", r ? h.key[r] : 0LL);
        }
    }
    return 0;
}
