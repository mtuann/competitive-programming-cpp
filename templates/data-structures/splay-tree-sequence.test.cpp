// Stress test: SplaySequence (splay-tree-sequence.cpp) against a std::vector with std::reverse: random reverse(l, r)
// and get(i) on small sequences; after every operation the whole tree is checked: parent pointers match child
// pointers, stored sizes are right, and the in-order (reverse tags applied on the fly, without pushing) equals the
// vector with the two sentinels. Then the amortized bound: on n = 10^5 elements, get(1), get(2), ..., get(n) twice
// (sequential access: the first pass leaves move-to-root with a path, and the second pays Theta(n) per access) and
// then random gets and reversals; the total depth of the accessed nodes must stay below 3 m log2(n) + 4 n.
#define main template_demo_main
#include "splay-tree-sequence.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <random>

mt19937 trng(7);
int rnd(int lo, int hi) { return uniform_int_distribution<int>(lo, hi)(trng); }

// in-order of the subtree of v with the reverse parity flip applied, into out; checks parents and sizes
int walk(SplaySequence &s, int v, int flip, vector<int> &out) {
    if (!v) return 0;
    flip ^= s.rev[v];
    int a = s.ch[v][flip], b = s.ch[v][flip ^ 1];
    if (a) assert(s.par[a] == v);
    if (b) assert(s.par[b] == v);
    int sa = walk(s, a, flip, out);
    out.push_back(v);
    int sb = walk(s, b, flip, out);
    assert(s.sz[v] == sa + sb + 1);
    return s.sz[v];
}

void check(SplaySequence &s, const vector<int> &ref) {
    assert(s.par[s.root] == 0);
    vector<int> nodes;
    walk(s, s.root, 0, nodes);
    assert(nodes.size() == ref.size() + 2);
    assert(nodes.front() == 1 && nodes.back() == (int)ref.size() + 2);  // the sentinels stay at the ends
    for (size_t i = 0; i < ref.size(); ++i) assert(s.val[nodes[i + 1]] == ref[i]);
}

int depth(SplaySequence &s, int x) {
    int d = 0;
    while (x) ++d, x = s.par[x];
    return d;
}

int main() {
    for (int round = 0; round < 2000; ++round) {
        int n = rnd(1, round < 1000 ? 6 : 40);
        vector<int> ref(n);
        for (int i = 0; i < n; ++i) ref[i] = rnd(-5, 5);
        SplaySequence s(ref);
        check(s, ref);
        int ops = rnd(1, 30);
        for (int k = 0; k < ops; ++k) {
            int l = rnd(1, n), r = rnd(1, n);
            if (l > r) swap(l, r);
            if (rnd(0, 2)) {
                s.reverse(l, r);
                std::reverse(ref.begin() + l - 1, ref.begin() + r);
            } else {
                assert(s.get(l) == ref[l - 1]);
            }
            check(s, ref);
        }
        assert(s.to_vector() == ref);
        check(s, ref);
    }

    // amortized cost: total access depth over sequential, then random, accesses
    const int n = 100000;
    vector<int> ref(n);
    for (int i = 0; i < n; ++i) ref[i] = i + 1;
    SplaySequence s(ref);
    long long total = 0;
    int m = 0;
    for (int pass = 0; pass < 2; ++pass)
        for (int i = 1; i <= n; ++i, ++m) {
            int x = s.kth(i + 1);
            total += depth(s, x);
            assert(total < 3.0 * (m + 1) * log2((double)n) + 4.0 * n);  // fails fast on move-to-root
            s.splay(x, 0);
            assert(s.val[x] == i);
        }
    for (int k = 0; k < n; ++k, ++m) {
        int l = rnd(1, n), r = rnd(1, n);
        if (l > r) swap(l, r);
        if (k % 2) {
            s.reverse(l, r);
            std::reverse(ref.begin() + l - 1, ref.begin() + r);
        } else {
            int x = s.kth(l + 1);
            total += depth(s, x);
            s.splay(x, 0);
            assert(s.val[x] == ref[l - 1]);
        }
    }
    assert(s.to_vector() == ref);
    assert(total < 3.0 * m * log2((double)n) + 4.0 * n);
    cout << "splay sequence ok, mean access depth " << (double)total / m << '\n';
    return 0;
}
