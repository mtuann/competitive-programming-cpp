// Stress test: BTreeSet (b-tree-ordered-set.cpp) against std::set for minimum degrees 2, 3 and 5:
// random insert, erase, contains, kth (1-based), count_le, prev_le, next_ge on small key ranges,
// with a full structural check after every operation (sorted keys, separator order, key counts
// t-1..2t-1 except the root, all leaves at one depth, subtree sizes). Then sorted, reverse and
// all-equal sequences at 2 * 10^5 and the height bound log_t((n + 1) / 2) + 1.
#define main template_demo_main
#include "b-tree-ordered-set.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>
#include <set>

template <typename BT>
int check_node(const BT& t, int u, bool is_root, const long long* lo, const long long* hi, int depth, int& leaf_depth) {
    const auto& a = t.pool[u];
    constexpr int TM = BT::MAXK / 2 + 1;
    if (!is_root) assert(a.n >= TM - 1 && a.n <= 2 * TM - 1);
    else assert(a.n <= 2 * TM - 1);
    for (int j = 0; j + 1 < a.n; j++) assert(a.key[j] < a.key[j + 1]);
    for (int j = 0; j < a.n; j++) {
        if (lo) assert(*lo < a.key[j]);
        if (hi) assert(a.key[j] < *hi);
    }
    int sz = a.n;
    if (a.leaf) {
        if (leaf_depth < 0) leaf_depth = depth;
        assert(leaf_depth == depth);
    } else {
        for (int j = 0; j <= a.n; j++) {
            long long l = j > 0 ? a.key[j - 1] : 0, h = j < a.n ? a.key[j] : 0;
            sz += check_node(t, a.ch[j], false, j > 0 ? &l : lo, j < a.n ? &h : hi, depth + 1, leaf_depth);
        }
    }
    assert(sz == a.sz);
    return sz;
}

template <typename BT>
void check_tree(const BT& t, const set<long long>& s) {
    int ld = -1;
    assert(check_node(t, t.root, true, nullptr, nullptr, 0, ld) == (int)s.size());
}

template <int TM>
void random_rounds(mt19937& g, int rounds) {
    for (int round = 0; round < rounds; ++round) {
        BTreeSet<long long, TM> t;
        set<long long> s;
        int range = 1 + (int)(g() % 60);
        int ops = 20 + (int)(g() % 200);
        for (int op = 0; op < ops; ++op) {
            long long x = (long long)(g() % range);
            int type = (int)(g() % 7);
            long long out = -7;
            if (type <= 1) assert(t.insert(x) == s.insert(x).second);
            else if (type == 2) assert(t.erase(x) == (s.erase(x) > 0));
            else if (type == 3) assert(t.contains(x) == (s.count(x) > 0));
            else if (type == 4) {
                int k = (int)(g() % (s.size() + 3)) - 1;
                bool ok = t.kth(k, out);
                assert(ok == (k >= 1 && k <= (int)s.size()));
                if (ok) assert(out == *next(s.begin(), k - 1));
                assert(t.count_le(x) == (int)distance(s.begin(), s.upper_bound(x)));
            } else if (type == 5) {
                auto it = s.upper_bound(x);
                bool ok = t.prev_le(x, out);
                assert(ok == (it != s.begin()));
                if (ok) assert(out == *prev(it));
            } else {
                auto it = s.lower_bound(x);
                bool ok = t.next_ge(x, out);
                assert(ok == (it != s.end()));
                if (ok) assert(out == *it);
            }
            assert(t.size() == (int)s.size());
            check_tree(t, s);
        }
        // empty it completely, then refill: the root must shrink back to one leaf
        for (long long x : vector<long long>(s.begin(), s.end())) {
            assert(t.erase(x));
            s.erase(x);
            check_tree(t, s);
        }
        assert(t.size() == 0 && t.height() == 1);
        long long out = 0;
        assert(!t.kth(1, out) && !t.prev_le(100, out) && !t.next_ge(-100, out) && t.count_le(100) == 0);
    }
}

int main() {
    mt19937 g(20261203);
    random_rounds<2>(g, 700);
    random_rounds<3>(g, 500);
    random_rounds<5>(g, 300);

    // sorted, reverse and repeated inserts at 2e5, then erase every other key
    const int n = 200000;
    for (int shape = 0; shape < 3; ++shape) {
        BTreeSet<int, 16> t;
        for (int i = 0; i < n; ++i) {
            int x = shape == 0 ? i : shape == 1 ? n - 1 - i : 7;
            t.insert(x);
        }
        int expect = shape == 2 ? 1 : n;
        assert(t.size() == expect);
        // height <= log_t((n + 1) / 2) + 1 (levels, counting the root level as 1)
        assert(t.height() <= 1 + (int)floor(log((expect + 1) / 2.0) / log(16.0)) + 1e-9);
        if (shape < 2) {
            for (int i = 0; i < n; i += 2) assert(t.erase(i));
            int out = -1;
            assert(t.size() == n / 2 && t.kth(1, out) && out == 1 && t.count_le(1000) == 500);
            assert(t.prev_le(1000, out) && out == 999 && t.next_ge(1000, out) && out == 1001);
        }
    }
    cout << "ok\n";
    return 0;
}
