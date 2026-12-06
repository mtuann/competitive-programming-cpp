// Problem: Queue Operate All Composite
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/queue_operate_all_composite
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/monotonic-stack-queue/queueoperateallcomposite/
// Idea: a segment tree instead of SWAG. The k-th pushed map gets position k (0-based) for good; the queue is always
// the window [head, tail) of positions. A push is a point set at tail, a pop moves head forward (the old leaf can
// stay: it is outside every later window), and a question is the ordered composition over [head, tail), applied
// to x. Node merge = "left then right" = (a1, b1) then (a2, b2) = (a1 a2, a2 b1 + b2), identity (1, 0).
// Complexity: O(Q log Q) time, O(Q) memory; slower than SWAG's amortized O(1) but needs no amortization argument.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using Map = pair<long long, long long>;  // x -> first * x + second

Map compose(const Map &f, const Map &g) {  // f then g
    return {f.first * g.first % MOD, (g.first * f.second + g.second) % MOD};
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    int sz = 1;
    while (sz < q) sz <<= 1;
    vector<Map> tree(2 * sz, Map{1, 0});
    int head = 0, tail = 0;
    while (q--) {
        int t;
        scanf("%d", &t);
        if (t == 0) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            int p = tail++ + sz;
            tree[p] = {a, b};
            for (p >>= 1; p; p >>= 1) tree[p] = compose(tree[2 * p], tree[2 * p + 1]);
        } else if (t == 1) {
            ++head;
        } else {
            long long x;
            scanf("%lld", &x);
            Map left{1, 0}, right{1, 0};  // left part, then right part, kept in order
            for (int l = head + sz, r = tail + sz; l < r; l >>= 1, r >>= 1) {
                if (l & 1) left = compose(left, tree[l++]);
                if (r & 1) right = compose(tree[--r], right);
            }
            Map all = compose(left, right);
            printf("%lld\n", (all.first * x + all.second) % MOD);
        }
    }
    return 0;
}
