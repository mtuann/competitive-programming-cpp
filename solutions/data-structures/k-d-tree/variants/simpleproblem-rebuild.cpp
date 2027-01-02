// Problem: P4148 简单题 (Simple Problem)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4148
// Topic: data structures, k-d tree with insertions (rebuild of unbalanced subtrees, as in a scapegoat tree)
// Idea: insert the point as a leaf; on the way back find the highest node with a child larger than 0.75 of it and
// rebuild that subtree with medians. 44 bytes per point and one int per point for the rebuild.
// Limits: N <= 5e5, at most 2e5 operations, online, 20 MB, 8 s. Insert O(log^2 n) amortized; a query has the weaker
// bound O(n^0.71) (see the topic page), and is about as fast as the forest in practice.

#include <algorithm>
#include <cstdio>

using namespace std;

const int MAXN = 200005;
struct Node {
    int x, y, w, x0, x1, y0, y1, sum, size, kid[2];
} t[MAXN];                                            // t[0] is the empty tree
int order_[MAXN], cnt, root;

void pull(int u) {
    Node& a = t[u];
    a.x0 = a.x1 = a.x, a.y0 = a.y1 = a.y, a.sum = a.w, a.size = 1;
    for (int c : a.kid)
        if (c) {
            const Node& b = t[c];
            a.x0 = min(a.x0, b.x0), a.x1 = max(a.x1, b.x1), a.y0 = min(a.y0, b.y0), a.y1 = max(a.y1, b.y1);
            a.sum += b.sum, a.size += b.size;
        }
}
int collect(int u, int k) {                           // node ids of the subtree into order_[k..]
    if (!u) return k;
    k = collect(t[u].kid[0], k);
    order_[k++] = u;
    return collect(t[u].kid[1], k);
}
int build(int l, int r, int axis) {
    if (l >= r) return 0;
    int m = (l + r) / 2;
    nth_element(order_ + l, order_ + m, order_ + r, [&](int a, int b) { return axis ? t[a].y < t[b].y : t[a].x < t[b].x; });
    int u = order_[m];
    t[u].kid[0] = build(l, m, !axis);
    t[u].kid[1] = build(m + 1, r, !axis);
    pull(u);
    return u;
}

int *bad, bad_axis;                                   // the highest unbalanced link of the last insertion
void insert(int& u, int v, int axis) {
    if (!u) {
        u = v, pull(u);
        return;
    }
    bool right = axis ? t[v].y >= t[u].y : t[v].x >= t[u].x;
    insert(t[u].kid[right], v, !axis);
    pull(u);
    if (max(t[t[u].kid[0]].size, t[t[u].kid[1]].size) > 0.75 * t[u].size) bad = &u, bad_axis = axis;
}

int X0, X1, Y0, Y1;
int sum(int u) {
    if (!u) return 0;
    const Node& b = t[u];
    if (b.x1 < X0 || X1 < b.x0 || b.y1 < Y0 || Y1 < b.y0) return 0;
    if (X0 <= b.x0 && b.x1 <= X1 && Y0 <= b.y0 && b.y1 <= Y1) return b.sum;
    bool in = X0 <= b.x && b.x <= X1 && Y0 <= b.y && b.y <= Y1;
    return (in ? b.w : 0) + sum(b.kid[0]) + sum(b.kid[1]);
}

int main() {
    int board, type, last = 0;
    if (scanf("%d", &board) != 1) return 0;
    while (scanf("%d", &type) == 1 && type != 3) {
        if (type == 1) {
            int x, y, a;
            scanf("%d %d %d", &x, &y, &a);
            Node& v = t[++cnt];
            v.x = x ^ last, v.y = y ^ last, v.w = a ^ last;
            bad = nullptr;
            insert(root, cnt, 0);
            if (bad) *bad = build(0, collect(*bad, 0), bad_axis);
        } else {
            scanf("%d %d %d %d", &X0, &Y0, &X1, &Y1);
            X0 ^= last, Y0 ^= last, X1 ^= last, Y1 ^= last;
            printf("%d\n", last = sum(root));
        }
    }
    return 0;
}
