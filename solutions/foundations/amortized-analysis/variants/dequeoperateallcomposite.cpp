// Problem: Deque Operate All Composite
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/deque_operate_all_composite
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/amortized-analysis/dequeoperateallcomposite/
// Variant: no amortization. At most Q maps are ever pushed at either end, so the deque always lives inside a
// fixed window of 2Q + 1 slots: the front grows left from slot Q, the back grows right from slot Q + 1.
// A segment tree over the window stores the composition (left to right) of the slots; an empty slot is the
// identity map. Push = set a slot, pop = reset it to the identity, question = the root. O(Q log Q) worst case.

#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

const long long MOD = 998244353;
using F = pair<long long, long long>;  // x -> first * x + second
const F ID{1, 0};

F compose(const F &f, const F &g) {  // f first, then g
    return {f.first * g.first % MOD, (g.first * f.second + g.second) % MOD};
}

int sz;
vector<F> tree;

void set_slot(int pos, F value) {
    pos += sz;
    tree[pos] = value;
    for (pos >>= 1; pos >= 1; pos >>= 1) tree[pos] = compose(tree[2 * pos], tree[2 * pos + 1]);
}

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    int width = 2 * q + 2;
    sz = 1;
    while (sz < width) sz <<= 1;
    tree.assign(2 * sz, ID);
    int front = q + 1, back = q;  // occupied slots are front..back (empty when front > back)
    while (q--) {
        int t;
        scanf("%d", &t);
        if (t == 0 || t == 1) {
            long long a, b;
            scanf("%lld %lld", &a, &b);
            if (t == 0) set_slot(--front, {a, b});
            else set_slot(++back, {a, b});
        } else if (t == 2) {
            set_slot(front++, ID);
        } else if (t == 3) {
            set_slot(back--, ID);
        } else {
            long long x;
            scanf("%lld", &x);
            const F &f = tree[1];
            printf("%lld\n", (f.first * x + f.second) % MOD);
        }
    }
    return 0;
}
