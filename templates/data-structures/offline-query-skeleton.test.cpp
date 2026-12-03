// Stress test: offline_sweep vs answering each query directly, on random arrays and thresholds,
// with both tie rules (key <= K, and a strict < K by passing K - 1).
#define main template_demo_main
#include "offline-query-skeleton.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(4242);
    struct Event { int key, pos; };
    struct Query { int key, l, r; };
    // edge cases: no events, no queries, the demo
    {
        vector<Event> ev;
        vector<Query> qs = {{5, 1, 1}};
        Fenwick bit(1);
        auto r = offline_sweep(ev, qs, [&](const Event& e) { bit.add(e.pos, 1); }, [&](const Query& q) { return bit.range_sum(q.l, q.r); });
        assert(r.size() == 1 && r[0] == 0);
        vector<Query> none;
        assert(offline_sweep(ev, none, [](const Event&) {}, [](const Query&) { return 0LL; }).empty());
        template_demo_main();
    }
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + (int)(rng() % 12), q = 1 + (int)(rng() % 12);
        int hi = 1 + (int)(rng() % 8);
        vector<int> a(n + 1);
        for (int i = 1; i <= n; ++i) a[i] = (int)(rng() % hi);
        vector<Event> ev;
        for (int i = 1; i <= n; ++i) ev.push_back({a[i], i});
        vector<Query> qs(q);
        for (auto& x : qs) {
            x.l = 1 + (int)(rng() % n);
            x.r = x.l + (int)(rng() % (n - x.l + 1));
            x.key = (int)(rng() % (hi + 2)) - 1;
        }
        for (int strict = 0; strict < 2; ++strict) {
            vector<Query> qq = qs;
            if (strict) for (auto& x : qq) x.key -= 1;  // "< K" == "<= K - 1" on integers
            Fenwick bit(n);
            auto got = offline_sweep(ev, qq, [&](const Event& e) { bit.add(e.pos, 1); }, [&](const Query& x) { return bit.range_sum(x.l, x.r); });
            for (int j = 0; j < q; ++j) {
                long long want = 0;
                for (int i = qs[j].l; i <= qs[j].r; ++i) want += strict ? a[i] < qs[j].key : a[i] <= qs[j].key;
                assert(got[j] == want);
            }
        }
    }
    cout << "offline-query-skeleton: all tests passed\n";
    return 0;
}
