// Problem: P3261 [JLOI2015] City Attack (城池攻占)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P3261
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/pairing-leftist-heap/cityattack/
// n, m <= 3e5. Cities form a tree rooted at city 1 (f_i < i). Knight k starts with strength s_k at city c_k;
// at a city of defense h it captures the city if strength >= h (else it dies there), then its strength
// becomes s + v (a_i = 0) or s * v (a_i = 1, v > 0), and it attacks the parent, until it captures city 1
// or dies. |h|, |v|, |s| <= 1e18 and every strength stays within 1e18. Print, for each city, how many
// knights die there, then, for each knight, how many cities it captures.
// Leftist MIN-heap of the knights at each city, i = n..1 (children first, since f_i < i): pop the knights
// weaker than h_i (they die at i), tag the survivors with the city's change, merge the heap into f_i.
// Tag (mul, add) on a node = "children's keys become key * mul + add"; the node's own key is up to date.
// Tags are composed in unsigned 64-bit arithmetic: a tag can overflow (mul = product of the multipliers on
// the path while every key stays 0), but every key it produces is a real strength, so the result modulo
// 2^64 is exact.
// Built on templates/data-structures/leftist-heap-meldable-pq.cpp: same merge, plus a push before the
// children change; no DSU (each heap is reached through its city's root[]).

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;
typedef unsigned long long ull;

struct LeftistTagHeap {
    vector<long long> key;
    vector<ull> mul, add;
    vector<int> lc, rc, dist;

    explicit LeftistTagHeap(int n) : key(n + 1), mul(n + 1, 1), add(n + 1, 0), lc(n + 1), rc(n + 1), dist(n + 1, 1) {
        dist[0] = 0;
    }

    void apply(int x, ull m, ull a) {  // every key in x's subtree becomes key * m + a (m >= 1)
        if (!x) return;
        key[x] = (long long)((ull)key[x] * m + a);
        mul[x] *= m;
        add[x] = add[x] * m + a;
    }

    void push(int x) {
        if (mul[x] == 1 && add[x] == 0) return;
        apply(lc[x], mul[x], add[x]);
        apply(rc[x], mul[x], add[x]);
        mul[x] = 1, add[x] = 0;
    }

    int merge(int x, int y) {  // roots (0 = empty) -> root of the union; the smaller key on top
        if (!x || !y) return x | y;
        if (key[y] < key[x]) swap(x, y);
        push(x);  // x's children are about to change; y keeps its own pending tag
        rc[x] = merge(rc[x], y);
        if (dist[lc[x]] < dist[rc[x]]) swap(lc[x], rc[x]);
        dist[x] = dist[rc[x]] + 1;
        return x;
    }

    int pop(int r) {  // root r -> root of the rest
        push(r);
        return merge(lc[r], rc[r]);
    }
};

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<long long> h(n + 1), v(n + 1);
    vector<int> f(n + 1), a(n + 1), dep(n + 1, 0);
    for (int i = 1; i <= n; ++i) scanf("%lld", &h[i]);
    for (int i = 2; i <= n; ++i) {
        scanf("%d %d %lld", &f[i], &a[i], &v[i]);
        dep[i] = dep[f[i]] + 1;  // f_i < i: the parent's depth is known
    }
    LeftistTagHeap heap(m);
    vector<int> root(n + 1, 0), start(m + 1), died(n + 1, 0), captured(m + 1);
    for (int k = 1; k <= m; ++k) {
        scanf("%lld %d", &heap.key[k], &start[k]);
        root[start[k]] = heap.merge(root[start[k]], k);
        captured[k] = dep[start[k]] + 1;  // if it survives city 1
    }

    for (int i = n; i >= 1; --i) {
        while (root[i] && heap.key[root[i]] < h[i]) {  // strength >= h captures, so < h dies
            int k = root[i];
            ++died[i];
            captured[k] = dep[start[k]] - dep[i];
            root[i] = heap.pop(k);
        }
        if (i == 1 || !root[i]) continue;
        if (a[i] == 0) heap.apply(root[i], 1, (ull)v[i]);
        else heap.apply(root[i], (ull)v[i], 0);
        root[f[i]] = heap.merge(root[f[i]], root[i]);
    }

    vector<char> buf;
    buf.reserve((size_t)(n + m) * 8);
    auto put = [&](long long x) {
        char s[24];
        int len = 0;
        if (x == 0) s[len++] = '0';
        while (x > 0) s[len++] = char('0' + x % 10), x /= 10;
        while (len) buf.push_back(s[--len]);
        buf.push_back('\n');
    };
    for (int i = 1; i <= n; ++i) put(died[i]);
    for (int k = 1; k <= m; ++k) put(captured[k]);
    fwrite(buf.data(), 1, buf.size(), stdout);
    return 0;
}
