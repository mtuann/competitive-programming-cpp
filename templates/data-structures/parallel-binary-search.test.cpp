// Stress test: parallel_binary_search vs one linear scan per query (apply events 1..t one by one, check after
// each), on (1) DSU connectivity "first day a and b are connected" and (2) counters "first moment cell c holds
// at least need" (a Meteors-like monotone condition). Edge cases: T = 0, q = 0, a query true at t = 0, never true.
#define main template_demo_main
#include "parallel-binary-search.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

static int brute_first(int T, const function<void()>& reset, const function<void(int)>& apply, const function<bool()>& ok) {
    reset();
    if (ok()) return 0;
    for (int t = 1; t <= T; ++t) {
        apply(t);
        if (ok()) return t;
    }
    return T + 1;
}

int main() {
    mt19937_64 rng(2101);
    template_demo_main();
    {  // q = 0 and T = 0
        auto r = parallel_binary_search(0, 5, [] {}, [](int) {}, [](int) { return true; });
        assert(r.empty());
        auto r2 = parallel_binary_search(2, 0, [] {}, [](int) {}, [](int j) { return j == 0; });
        assert(r2[0] == 0 && r2[1] == 1);  // T + 1 = 1 means never
    }
    for (int round = 0; round < 3000; ++round) {  // (1) connectivity
        int n = 1 + (int)(rng() % 8), m = (int)(rng() % 12), q = (int)(rng() % 10);
        vector<pair<int, int>> road(m + 1), qs(q);
        for (int t = 1; t <= m; ++t) road[t] = {1 + (int)(rng() % n), 1 + (int)(rng() % n)};
        for (auto& x : qs) x = {1 + (int)(rng() % n), 1 + (int)(rng() % n)};
        DSU dsu(n);
        auto reset = [&] { dsu.reset(); };
        auto apply = [&](int t) { dsu.unite(road[t].first, road[t].second); };
        auto got = parallel_binary_search(q, m, reset, apply, [&](int j) { return dsu.find(qs[j].first) == dsu.find(qs[j].second); });
        for (int j = 0; j < q; ++j) {
            int want = brute_first(m, reset, apply, [&] { return dsu.find(qs[j].first) == dsu.find(qs[j].second); });
            assert(got[j] == want);
        }
    }
    for (int round = 0; round < 3000; ++round) {  // (2) counters with non-negative additions
        int cells = 1 + (int)(rng() % 4), T = (int)(rng() % 15), q = 1 + (int)(rng() % 8);
        vector<int> cell(T + 1), add(T + 1), qc(q), need(q);
        for (int t = 1; t <= T; ++t) cell[t] = (int)(rng() % cells), add[t] = (int)(rng() % 4);
        for (int j = 0; j < q; ++j) qc[j] = (int)(rng() % cells), need[j] = (int)(rng() % 10);
        vector<long long> val(cells);
        auto reset = [&] { fill(val.begin(), val.end(), 0); };
        auto apply = [&](int t) { val[cell[t]] += add[t]; };
        auto got = parallel_binary_search(q, T, reset, apply, [&](int j) { return val[qc[j]] >= need[j]; });
        for (int j = 0; j < q; ++j) assert(got[j] == brute_first(T, reset, apply, [&] { return val[qc[j]] >= need[j]; }));
    }
    {  // a long timeline: T = 2e5 events on a path, queries (1, v): the answer is v - 1
        int n = 200001, T = 200000, q = 1000;
        DSU dsu(n);
        vector<int> qv(q);
        for (auto& v : qv) v = 1 + (int)(rng() % n);
        auto got = parallel_binary_search(q, T, [&] { dsu.reset(); }, [&](int t) { dsu.unite(t, t + 1); }, [&](int j) { return dsu.find(1) == dsu.find(qv[j]); });
        for (int j = 0; j < q; ++j) assert(got[j] == qv[j] - 1);
    }
    cout << "parallel-binary-search: all tests passed\n";
    return 0;
}
