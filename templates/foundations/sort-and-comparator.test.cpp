// Stress test: item_before, sorted_order and is_strict_weak_ordering against direct definitions.
#define main template_demo_main
#include "sort-and-comparator.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>
#include <tuple>

// Reference order for Item: key1 ascending, key2 descending, id ascending.
static bool ref_before(const Item &x, const Item &y) {
    // Compare (key1, -key2, id) lexicographically, without negating (no overflow at LLONG_MIN).
    return tie(x.key1, y.key2, x.id) < tie(y.key1, x.key2, y.id);
}

int main() {
    // Edge cases: empty input, n = 1, all equal values.
    {
        vector<Item> none;
        sort(none.begin(), none.end(), item_before);
        assert(sorted_order({}).empty());
        assert(sorted_order({42}) == vector<int>{0});
        assert((sorted_order({7, 7, 7}) == vector<int>{0, 1, 2}));
    }
    // The demo values and the page examples.
    {
        vector<Item> items = {{2, 5, 0}, {1, 7, 1}, {2, 3, 2}, {2, 5, 3}};
        sort(items.begin(), items.end(), item_before);
        vector<int> ids;
        for (const Item &x : items) ids.push_back(x.id);
        assert((ids == vector<int>{1, 0, 3, 2}));
        assert((sorted_order({30, 10, 20, 10}) == vector<int>{1, 3, 2, 0}));
    }
    // Comparators from the "Common Mistakes" section.
    {
        vector<long long> dup = {3, 1, 3};
        assert(is_strict_weak_ordering(dup, [](long long x, long long y) { return x < y; }));
        assert(!is_strict_weak_ordering(dup, [](long long x, long long y) { return x <= y; }));
        // The "king's gold" rule taken straight from the pairwise inequality: not a strict weak ordering.
        using P = pair<long long, long long>;
        vector<P> gold = {{1, 2}, {1, 12}, {2, 3}};
        auto pairwise = [](const P &x, const P &y) {
            return max(y.second, x.first * x.second) < max(x.second, y.first * y.second);
        };
        assert(!is_strict_weak_ordering(gold, pairwise));
        auto by_product = [](const P &x, const P &y) { return x.first * x.second < y.first * y.second; };
        assert(is_strict_weak_ordering(gold, by_product));
    }
    // Large keys: no overflow in item_before.
    {
        vector<Item> v = {{LLONG_MAX, LLONG_MIN, 0}, {LLONG_MIN, LLONG_MAX, 1}, {LLONG_MAX, LLONG_MAX, 2}};
        sort(v.begin(), v.end(), item_before);
        assert(v[0].id == 1 && v[1].id == 2 && v[2].id == 0);
    }
    mt19937_64 rng(20261201);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 40;
        long long span = (round % 3 == 0) ? 1000000000000000000LL : 3;  // tiny span = many ties
        auto val = [&]() { return (long long)(rng() % (2 * span + 1)) - span; };

        vector<Item> v(n);
        for (int i = 0; i < n; ++i) v[i] = {val(), val(), i};
        vector<Item> got = v;
        sort(got.begin(), got.end(), item_before);
        // Same order as the reference, and the comparator is a strict weak ordering.
        vector<Item> want = v;
        stable_sort(want.begin(), want.end(), [](const Item &x, const Item &y) {
            if (x.key1 != y.key1) return x.key1 < y.key1;
            return x.key2 > y.key2;
        });
        for (int i = 0; i < n; ++i) assert(got[i].id == want[i].id);
        for (int i = 0; i + 1 < n; ++i) assert(ref_before(got[i], got[i + 1]));
        if (n <= 12) assert(is_strict_weak_ordering(v, item_before));

        // sorted_order == stable sort of indices by value.
        vector<long long> a(n);
        for (auto &x : a) x = val();
        vector<int> order = sorted_order(a);
        vector<int> idx(n);
        iota(idx.begin(), idx.end(), 0);
        stable_sort(idx.begin(), idx.end(), [&](int i, int j) { return a[i] < a[j]; });
        assert(order == idx);
    }
    // is_strict_weak_ordering rejects random non-transitive "rock-paper-scissors" rules.
    {
        vector<int> rps = {0, 1, 2};
        assert(!is_strict_weak_ordering(rps, [](int x, int y) { return (x + 1) % 3 == y; }));
    }
    cout << "sort-and-comparator: ok\n";
    return 0;
}
