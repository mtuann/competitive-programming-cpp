// Stress test for persistent-treap-sequence.cpp.
// Random insert_after / erase / reverse / range_sum, each applied to a RANDOM old version (as in Luogu P5055), against
// one vector per version. After every operation: the new version's sequence, size and every range sum; the sizes and
// sums stored in all its nodes. At the end every version is read again (a push that wrote into a shared child, or a
// split that changed an old node, fails here). Then a depth check on 2e5 inserts at random positions of the newest
// version and 2e5 reversals of random old versions.
#define main template_demo_main
#include "persistent-treap-sequence.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cstdio>
#include <unordered_map>

static void check_nodes(const PersistentSequence& ps, int v, unordered_map<int, int>& seen) {
    if (!v || seen.count(v)) return;
    seen[v] = 1;
    const auto& x = ps.t[v];
    check_nodes(ps, x.left, seen);
    check_nodes(ps, x.right, seen);
    assert(x.size == 1 + ps.t[x.left].size + ps.t[x.right].size);
    assert(x.sum == x.value + ps.t[x.left].sum + ps.t[x.right].sum);
}

static int height(const PersistentSequence& ps, int v, unordered_map<int, int>& memo) {
    if (!v) return 0;
    auto it = memo.find(v);
    if (it != memo.end()) return it->second;
    int h = 1 + max(height(ps, ps.t[v].left, memo), height(ps, ps.t[v].right, memo));
    return memo[v] = h;
}

int main() {
    mt19937_64 rng(11);
    for (int round = 0; round < 400; ++round) {
        PersistentSequence ps;
        vector<int> roots{0};
        vector<vector<int>> seqs{{}};
        unordered_map<int, int> seen;
        int ops = 1 + int(rng() % 50);
        for (int op = 0; op < ops; ++op) {
            int v = int(rng() % roots.size());
            const vector<int> a = seqs[v];
            int n = int(a.size());
            int kind = int(rng() % 4);
            if (n == 0) kind = 0;
            vector<int> b = a;
            int root = roots[v];
            if (kind == 0) {
                int p = int(rng() % (n + 1));
                int x = int(rng() % 2000001) - 1000000;
                root = ps.insert_after(root, p, x);
                b.insert(b.begin() + p, x);
            } else if (kind == 1) {
                int pos = 1 + int(rng() % n);
                root = ps.erase(root, pos);
                b.erase(b.begin() + pos - 1);
            } else if (kind == 2) {
                int l = 1 + int(rng() % n), r = 1 + int(rng() % n);
                if (l > r) swap(l, r);
                root = ps.reverse(root, l, r);
                std::reverse(b.begin() + l - 1, b.begin() + r);
            } else {
                int l = 1 + int(rng() % n), r = 1 + int(rng() % n);
                if (l > r) swap(l, r);
                long long want = 0;
                for (int i = l - 1; i < r; ++i) want += a[i];
                size_t before = ps.t.size();
                assert(ps.range_sum(root, l, r) == want);
                assert(ps.t.size() == before);  // a query creates no node
            }
            roots.push_back(root);
            seqs.push_back(b);
            assert(ps.to_vector(root) == b);
            assert(ps.size(root) == int(b.size()));
            long long pre = 0;
            for (int k = 0; k <= int(b.size()); ++k) {
                assert(ps.prefix_sum(root, k) == pre);
                if (k < int(b.size())) pre += b[k];
            }
            check_nodes(ps, root, seen);
        }
        for (size_t v = 0; v < roots.size(); ++v) assert(ps.to_vector(roots[v]) == seqs[v]);
    }

    // depth on large inputs: 2e5 inserts, then 2e5 reversals of random old versions
    {
        PersistentSequence ps;
        vector<int> roots{0};
        for (int i = 0; i < 200000; ++i)
            roots.push_back(ps.insert_after(roots.back(), int(rng() % (i + 1)), int(rng() % 1000)));
        for (int i = 0; i < 200000; ++i) {
            int v = int(roots.size() - 1 - rng() % 1000);
            int n = ps.size(roots[v]);
            int l = 1 + int(rng() % n), r = 1 + int(rng() % n);
            if (l > r) swap(l, r);
            roots.push_back(ps.reverse(roots[v], l, r));
        }
        unordered_map<int, int> memo;
        int h = height(ps, roots.back(), memo);
        assert(h <= 60);  // 3 log2(2e5) = 53; measured below
        printf("2e5 inserts + 2e5 reversals: height %d, %zu nodes (%.1f per operation)\n", h, ps.t.size() - 1,
               (ps.t.size() - 1) / 400000.0);
    }
    puts("persistent-treap-sequence: all tests passed");
    return 0;
}
