// Stress test: cdq_dominance vs the O(points * queries) brute force, on random items with many equal keys (values in
// tiny ranges), negative and huge keys, zero and big weights; and the classic "for each point, how many other points
// does it dominate" (each point is also a query; subtract itself). Edge cases: no items, only points, only queries,
// one point equal to one query, all items identical, and 2e5 random items (timed by the runner).
#define main template_demo_main
#include "cdq-3d-dominance.cpp"
#undef main

#include <cassert>
#include <random>

static vector<long long> brute(const vector<Item>& items, int q) {
    vector<long long> ans(q, 0);
    for (const Item& Q : items)
        if (Q.id >= 0)
            for (const Item& P : items)
                if (P.id < 0 && P.a <= Q.a && P.b <= Q.b && P.c <= Q.c) ans[Q.id] += P.w;
    return ans;
}

int main() {
    mt19937_64 rng(3810);
    template_demo_main();
    assert(cdq_dominance({}, 0).empty());
    assert(cdq_dominance({{1, 1, 1, 5, -1}}, 0).empty());
    assert(cdq_dominance({{1, 1, 1, 0, 0}}, 1)[0] == 0);
    assert(cdq_dominance({{3, 3, 3, 0, 0}, {3, 3, 3, 7, -1}}, 1)[0] == 7);  // equal keys meet, whatever the input order
    {
        vector<Item> same;
        for (int i = 0; i < 6; ++i) same.push_back({2, 2, 2, 1, i % 2 ? -1 : i / 2});
        auto r = cdq_dominance(same, 3);
        assert(r[0] == 3 && r[1] == 3 && r[2] == 3);
    }
    for (int round = 0; round < 4000; ++round) {
        int n = (int)(rng() % 14), range = 1 + (int)(rng() % 4), q = 0;
        vector<Item> items;
        for (int i = 0; i < n; ++i) {
            Item it{(long long)(rng() % range), (long long)(rng() % range), (long long)(rng() % range), (long long)(rng() % 5), -1};
            if (round % 7 == 0) it.c = it.c * 1000000000LL - 2000000000LL;  // huge and negative keys
            if (rng() % 2) it.id = q++;
            items.push_back(it);
        }
        assert(cdq_dominance(items, q) == brute(items, q));
    }
    for (int round = 0; round < 1000; ++round) {  // each point also a query: count the others it dominates
        int n = 1 + (int)(rng() % 12), range = 1 + (int)(rng() % 3);
        vector<Item> items;
        for (int i = 0; i < n; ++i) {
            long long a = rng() % range, b = rng() % range, c = rng() % range;
            items.push_back({a, b, c, 1, -1});
            items.push_back({a, b, c, 0, i});
        }
        auto got = cdq_dominance(items, n), want = brute(items, n);
        for (int i = 0; i < n; ++i) assert(got[i] - 1 == want[i] - 1 && got[i] >= 1);
    }
    {  // 2e5 random items
        int n = 200000, q = 0;
        vector<Item> items;
        for (int i = 0; i < n; ++i) {
            Item it{(long long)(rng() % 1000000000), (long long)(rng() % 1000000000), (long long)(rng() % 1000000000), 1000000000, -1};
            if (i % 2) it.id = q++;
            items.push_back(it);
        }
        auto r = cdq_dominance(items, q);
        assert((int)r.size() == q);
    }
    cout << "cdq-3d-dominance: all tests passed\n";
    return 0;
}
