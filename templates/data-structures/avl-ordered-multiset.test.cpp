// Stress test: AVLMultiset (avl-ordered-multiset.cpp) against std::multiset: random insert, erase_one (present and
// absent keys), count_less, kth, predecessor, successor on small key ranges (many duplicates) and wide ones; after
// every operation the whole tree is checked: BST order, |balance| <= 1, stored heights and sizes. Then 2 * 10^5
// sorted inserts (the shape that turns a plain BST into a path) and half of them erased: the height must stay
// <= 1.44 log2(n + 2).
#define main template_demo_main
#include "avl-ordered-multiset.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <iterator>
#include <random>
#include <set>

mt19937 trng(5);

// Returns the height; checks order (keys in (lo, hi)), balance, ht and sz of every node.
int check(const AVLMultiset &t, int v, long long lo, long long hi, bool haslo, bool hashi) {
    if (!v) return 0;
    assert(!haslo || t.key[v] > lo);
    assert(!hashi || t.key[v] < hi);
    assert(t.cnt[v] >= 1);
    int a = check(t, t.lc[v], lo, t.key[v], haslo, true);
    int b = check(t, t.rc[v], t.key[v], hi, true, hashi);
    assert(abs(a - b) <= 1);
    assert(t.ht[v] == 1 + max(a, b));
    assert(t.sz[v] == t.cnt[v] + t.sz[t.lc[v]] + t.sz[t.rc[v]]);
    return t.ht[v];
}

int main() {
    for (int round = 0; round < 2000; ++round) {
        int range = round % 2 ? 6 : 1000;
        AVLMultiset t(64);
        multiset<long long> b;
        for (int op = 0; op < 60; ++op) {
            long long x = (long long)(trng() % range) - range / 2;
            int type = (int)(trng() % 6);
            if (type <= 1) {
                t.insert(x), b.insert(x);
            } else if (type == 2) {
                auto it = b.find(x);
                bool had = it != b.end();
                if (had) b.erase(it);
                assert(t.erase_one(x) == had);
            } else if (type == 3) {
                assert(t.count_less(x) == (int)distance(b.begin(), b.lower_bound(x)));
                if (!b.empty()) {
                    int k = 1 + (int)(trng() % b.size());
                    assert(t.kth(k) == *next(b.begin(), k - 1));
                }
            } else if (type == 4) {
                long long out = 12345;
                auto it = b.lower_bound(x);
                bool ok = it != b.begin();
                assert(t.predecessor(x, out) == ok);
                if (ok) assert(out == *prev(it));
            } else {
                long long out = 12345;
                auto it = b.upper_bound(x);
                bool ok = it != b.end();
                assert(t.successor(x, out) == ok);
                if (ok) assert(out == *it);
            }
            check(t, t.root, 0, 0, false, false);
            assert(t.size() == (int)b.size());
        }
    }
    {  // sorted inserts: a plain BST would have height n
        const int n = 200000;
        AVLMultiset t(n);
        for (int i = 1; i <= n; ++i) t.insert(i);
        assert(t.height() <= 1.4405 * log2(n + 2.0) - 0.3277);
        check(t, t.root, 0, 0, false, false);
        for (int i = 1; i <= n; i += 2) assert(t.erase_one(i));
        check(t, t.root, 0, 0, false, false);
        assert(t.size() == n / 2 && t.kth(1) == 2 && t.count_less(n + 1) == n / 2);
        assert(t.height() <= 1.4405 * log2(n / 2 + 2.0) - 0.3277);
    }
    cout << "avl-ordered-multiset: ok\n";
    return 0;
}
