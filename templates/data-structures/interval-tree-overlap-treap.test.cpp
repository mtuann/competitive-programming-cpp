// Stress test: IntervalTree vs a std::set of intervals scanned linearly, on random insert / erase / query
// sequences with many touching and nested intervals; after every update the whole tree is checked (BST order
// on (l, r), heap order on priorities, max_r of every node). Then a timing guard: 2e5 intervals and 2e5
// queries, and a path-shaped insertion order (sorted keys), must stay logarithmic.
#define main template_demo_main
#include "interval-tree-overlap-treap.cpp"
#undef main

#include <cassert>
#include <chrono>
#include <random>
#include <set>
#include <vector>

using Node = IntervalTree::Node;

static long long check(const Node *t, const Node *lo, const Node *hi, int &count, int &height, int depth) {
    if (!t) return numeric_limits<long long>::min();
    ++count, height = max(height, depth);
    assert(t->l < t->r);
    if (lo) assert(lo->l < t->l || (lo->l == t->l && lo->r < t->r));
    if (hi) assert(t->l < hi->l || (t->l == hi->l && t->r < hi->r));
    if (t->left) assert(t->left->pri <= t->pri);
    if (t->right) assert(t->right->pri <= t->pri);
    long long m = max({t->r, check(t->left, lo, t, count, height, depth + 1), check(t->right, t, hi, count, height, depth + 1)});
    assert(t->max_r == m);
    return m;
}

int main() {
    {
        IntervalTree it;
        for (auto [l, r] : {pair<long long, long long>{5, 10}, {1, 3}, {8, 12}, {2, 6}, {15, 20}}) assert(it.insert(l, r));
        assert(!it.insert(2, 6) && it.size() == 5);
        pair<long long, long long> hit;
        assert(it.first_overlap(6, 9, hit) && hit == make_pair(5LL, 10LL));
        assert(!it.any_overlap(12, 15) && !it.any_overlap(20, 30) && !it.any_overlap(-5, 1));
        vector<pair<long long, long long>> got;
        it.for_each_overlap(2, 9, [&](long long l, long long r) { got.push_back({l, r}); });
        assert(got == (vector<pair<long long, long long>>{{1, 3}, {2, 6}, {5, 10}, {8, 12}}));
        assert(it.erase(5, 10) && !it.erase(5, 10) && it.size() == 4);
        assert(it.first_overlap(6, 9, hit) && hit == make_pair(8LL, 12LL));
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 400; ++round) {
        IntervalTree it;
        set<pair<long long, long long>> ref;
        long long span = round % 2 ? 12 : 1000000000000LL;
        auto rnd_iv = [&]() {
            long long a = (long long)(rng() % span), b = (long long)(rng() % span);
            if (a == b) ++b;
            return make_pair(min(a, b), max(a, b));
        };
        for (int op = 0; op < 200; ++op) {
            int kind = rng() % 4;
            if (kind == 0 || (kind == 1 && ref.empty())) {
                auto [l, r] = rnd_iv();
                assert(it.insert(l, r) == ref.insert({l, r}).second);
            } else if (kind == 1) {
                auto p = ref.begin();
                advance(p, rng() % ref.size());
                auto v = *p;
                ref.erase(p);
                assert(it.erase(v.first, v.second));
            } else {
                auto [ql, qr] = rnd_iv();
                vector<pair<long long, long long>> want, got;
                for (auto [l, r] : ref)
                    if (max(l, ql) < min(r, qr)) want.push_back({l, r});
                it.for_each_overlap(ql, qr, [&](long long l, long long r) { got.push_back({l, r}); });
                assert(got == want);
                pair<long long, long long> hit;
                bool f = it.first_overlap(ql, qr, hit);
                assert(f == !want.empty() && it.any_overlap(ql, qr) == f);
                if (f) assert(hit == want[0]);
            }
            int count = 0, height = 0;
            check(it.root, nullptr, nullptr, count, height, 1);
            assert(count == (int)ref.size() && it.size() == count);
        }
    }
    {
        // Timing: sorted insertion order (a plain BST would be a path) and long nested intervals.
        const int n = 200000;
        IntervalTree it;
        auto start = chrono::steady_clock::now();
        for (int i = 0; i < n; ++i) it.insert(2LL * i, 2LL * i + 1 + (i % 7 == 0 ? n : 0));
        int count = 0, height = 0;
        check(it.root, nullptr, nullptr, count, height, 1);
        assert(count == n && height < 60);
        long long found = 0;
        pair<long long, long long> hit;
        for (int i = 0; i < n; ++i) found += it.first_overlap(2LL * i + 1, 2LL * i + 2, hit);
        double sec = chrono::duration<double>(chrono::steady_clock::now() - start).count();
        assert(found > 0 && sec < 5.0);
    }
    cout << "interval-tree-overlap-treap: ok\n";
    return 0;
}
