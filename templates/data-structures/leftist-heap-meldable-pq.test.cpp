// Stress test: LeftistHeap (meld / pop / root_of) vs a brute force that keeps a group id per item,
// plus the structural invariants (heap order, leftist property, dist, right spine <= log2(size + 1)).
#define main template_demo_main
#include "leftist-heap-meldable-pq.cpp"
#undef main

#include <cassert>
#include <random>

struct Brute {
    vector<long long> key;
    vector<int> grp;
    vector<char> dead;
    explicit Brute(const vector<long long>& a) : key(a), grp(a.size()), dead(a.size()) {
        for (int i = 0; i < (int)a.size(); ++i) grp[i] = i;
    }
    int n() const { return (int)key.size() - 1; }
    void meld(int x, int y) {
        if (dead[x] || dead[y] || grp[x] == grp[y]) return;
        int g = grp[y];
        for (int i = 1; i <= n(); ++i)
            if (grp[i] == g) grp[i] = grp[x];
    }
    int pop(int x) {
        if (dead[x]) return 0;
        int best = 0;
        for (int i = 1; i <= n(); ++i)
            if (!dead[i] && grp[i] == grp[x] && (!best || key[i] < key[best] || (key[i] == key[best] && i < best))) best = i;
        dead[best] = 1;
        return best;
    }
};

// Checks the subtree of v, returns its size.
int check_tree(const LeftistHeap& h, int v) {
    if (!v) return 0;
    int l = h.lc[v], r = h.rc[v];
    if (l) assert(!h.dead[l] && h.before(v, l));
    if (r) assert(!h.dead[r] && h.before(v, r));
    assert(h.dist[l] >= h.dist[r]);
    assert(h.dist[v] == h.dist[r] + 1);
    int sz = 1 + check_tree(h, l) + check_tree(h, r);
    assert((1LL << h.dist[v]) - 1 <= sz);  // a node of dist d has a full binary tree of 2^d - 1 nodes below it
    return sz;
}

int main() {
    // The demo / Luogu P3377 sample.
    {
        LeftistHeap h({0, 1, 5, 4, 2, 3});
        h.meld(1, 5);
        h.meld(2, 5);
        assert(h.key[h.pop(2)] == 1);
        assert(h.pop(1) == 0);  // item 1 was popped: the statement prints -1
        h.meld(4, 2);
        assert(h.pop(2) == 4);
        assert(h.root_of(5) == 5 && h.root_of(2) == 5);
    }
    // Worked example of the topic page: heaps {1:2, 2:6, 3:5, 4:9} and {5:3, 6:4, 7:8} built by melds.
    {
        LeftistHeap h({0, 2, 6, 5, 9, 3, 4, 8});
        h.meld(1, 2), h.meld(3, 4), h.meld(1, 3);
        h.meld(5, 6), h.meld(5, 7);
        assert(h.root_of(4) == 1 && h.root_of(7) == 5);
        h.meld(4, 7);
        int r = h.root_of(7);
        assert(r == 1 && h.dist[r] == 2);
        assert(check_tree(h, r) == 7);
        assert(h.key[h.pop(6)] == 2 && h.key[h.pop(6)] == 3);
    }
    // Equal keys: the smaller id comes out first.
    {
        LeftistHeap h({0, 7, 7, 7, 7});
        h.meld(3, 4), h.meld(2, 3), h.meld(4, 1);
        for (int want = 1; want <= 4; ++want) assert(h.pop(4) == want);  // item 4 stays alive until last
    }
    // Decreasing keys inserted one by one: the counterexample input; the right spine stays one node long.
    {
        const int N = 1 << 12;
        vector<long long> a(N + 1);
        for (int i = 1; i <= N; ++i) a[i] = N - i;
        LeftistHeap h(a);
        for (int i = 2; i <= N; ++i) h.meld(1, i);
        int r = h.root_of(1);
        assert(r == N && h.dist[r] == 1);
        assert(check_tree(h, r) == N);
    }
    mt19937 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 3 == 0) ? 3 : 1000000000000LL;
        vector<long long> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        LeftistHeap h(a);
        Brute b(a);
        int ops = 1 + rng() % 120;
        for (int op = 0; op < ops; ++op) {
            int x = 1 + rng() % n, y = 1 + rng() % n;
            if (rng() % 3) {
                h.meld(x, y), b.meld(x, y);
            } else {
                assert(h.pop(x) == b.pop(x));
            }
            for (int i = 1; i <= n; ++i) {
                int r = h.root_of(i);
                assert((r == 0) == (bool)b.dead[i]);
                if (r) assert(b.grp[r] == b.grp[i] && h.root_of(r) == r);
            }
        }
        for (int i = 1; i <= n; ++i)
            if (h.root_of(i) == i) check_tree(h, i);
    }
    // Long DSU chains: each new item has a smaller key and becomes the root (no recursion in find).
    {
        const int N = 200000;
        vector<long long> a(N + 1);
        for (int i = 1; i <= N; ++i) a[i] = N - i;
        LeftistHeap h(a);
        for (int i = 2; i <= N; ++i) h.meld(i, i - 1);
        assert(h.root_of(1) == N);
        for (int want = N; want >= 1; --want) assert(h.pop(1) == want);  // item 1 has the largest key
        assert(h.pop(1) == 0);
    }
    cout << "leftist heap: all tests passed\n";
    return 0;
}
