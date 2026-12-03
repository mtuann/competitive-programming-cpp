// Stress test: SplayOrderedMultiset (splay-tree-ordered-set.cpp) against std::multiset: random insert, erase_one
// (present and absent keys), contains, count_less, kth_zero_based, predecessor, successor on small key ranges (many
// duplicates) and wide ones; after every operation the whole tree is checked: BST order, parent pointers, sizes
// that include the counts, and the root has no parent; after count_less the root must be the last node of the search
// path (every search ends with a splay). Then 2 * 10^5 sorted inserts and the same keys queried in
// order: the tree passes through a path, and the total depth of the accessed keys must stay within the access lemma's
// bound (amortized O(log n)).
#define main template_demo_main
#include "splay-tree-ordered-set.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <iterator>
#include <random>
#include <set>

mt19937 trng(11);
int rnd(int lo, int hi) { return uniform_int_distribution<int>(lo, hi)(trng); }

int check(const SplayOrderedMultiset &s, int v, int parent, long long lo, long long hi) {
    if (!v) return 0;
    const auto &n = s.t[v];
    assert(n.parent == parent);
    assert(n.key > lo && n.key < hi);
    assert(n.cnt >= 1);
    int a = check(s, n.ch[0], v, lo, n.key);
    int b = check(s, n.ch[1], v, n.key, hi);
    assert(n.size == a + b + n.cnt);
    return n.size;
}

int main() {
    for (int round = 0; round < 1500; ++round) {
        SplayOrderedMultiset s;
        multiset<int> ref;
        int range = round % 3 == 0 ? 3 : (round % 3 == 1 ? 15 : 1000000000);
        int ops = rnd(1, 60);
        for (int k = 0; k < ops; ++k) {
            int op = rnd(0, 6), x = rnd(-range, range);
            if (op <= 1) {
                s.insert(x), ref.insert(x);
            } else if (op == 2) {
                if (!ref.empty() && rnd(0, 1)) x = *next(ref.begin(), rnd(0, (int)ref.size() - 1));
                bool had = ref.count(x) > 0;
                if (had) ref.erase(ref.find(x));
                assert(s.erase_one(x) == had);
            } else if (op == 3) {
                assert(s.count_less(x) == (int)distance(ref.begin(), ref.lower_bound(x)));
                // every search ends with a splay: the root is the last node of the search path, i.e. the largest
                // key < x or the smallest key >= x (a search that does not splay is not paid for)
                if (!ref.empty()) {
                    auto it = ref.lower_bound(x);
                    int rk = s.t[s.root].key;
                    assert((it != ref.end() && rk == *it) || (it != ref.begin() && rk == *prev(it)));
                }
                assert(s.contains(x) == (ref.count(x) > 0));
            } else if (op == 4) {
                int k0 = rnd(-1, (int)ref.size()), out = 12345;
                bool ok = s.kth_zero_based(k0, out);
                assert(ok == (k0 >= 0 && k0 < (int)ref.size()));
                if (ok) assert(out == *next(ref.begin(), k0));
            } else if (op == 5) {
                int out;
                auto it = ref.lower_bound(x);
                bool ok = s.predecessor(x, out);
                assert(ok == (it != ref.begin()));
                if (ok) assert(out == *prev(it));
            } else {
                int out;
                auto it = ref.upper_bound(x);
                bool ok = s.successor(x, out);
                assert(ok == (it != ref.end()));
                if (ok) assert(out == *it);
            }
            assert(s.size() == (int)ref.size());
            check(s, s.root, 0, -2e9, 2e9);
        }
    }

    // sorted inserts make a path; then queries in sorted order, then reverse order
    const int n = 200000;
    SplayOrderedMultiset s;
    for (int i = 1; i <= n; ++i) s.insert(i);
    long long sum = 0, total = 0;
    for (int i = 0; i < n; ++i) {
        int d = 0;  // depth of key i + 1 before the access: the number of rotations its splay will do
        for (int v = s.root; s.t[v].key != i + 1; v = s.t[v].ch[i + 1 > s.t[v].key]) ++d;
        total += d;
        // access lemma: m accesses cost at most m (3 log2 n + 1) rotations plus the start potential of the path
        // (at most n log2 n); move-to-root (no zig-zig rule) breaks this within a few accesses
        assert(total <= 2.0 * (i + 1) * (3 * log2((double)n) + 1) + n * log2((double)n));
        int out;
        assert(s.kth_zero_based(i, out) && out == i + 1);
        sum += s.count_less(n - i);
    }
    assert(sum == (long long)n * (n - 1) / 2);
    for (int i = 1; i <= n; i += 2) assert(s.erase_one(i));
    assert(s.size() == n / 2);
    cout << "splay ordered set ok\n";
    return 0;
}
