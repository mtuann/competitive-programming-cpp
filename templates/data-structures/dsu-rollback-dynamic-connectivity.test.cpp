// Stress test: RollbackDSU and TimeSegmentTree (dsu-rollback-dynamic-connectivity.cpp).
// 1. RollbackDSU alone: random unite / snapshot / rollback sequences against a reference that rebuilds the
//    components from the list of unions still in effect (rollback must restore components, find and sizes exactly).
// 2. TimeSegmentTree: random edge intervals over T states against a brute force that, for every state, takes the
//    edges alive in it and counts components with a fresh DSU; also same(u, v) at every leaf.
// 3. Large: n = 10^5, 2 * 10^5 intervals over 10^5 + 1 states (random, and one long path of edges that are all
//    alive in the middle), checked on a sample of states; must finish quickly with a small recursion depth.
#define main template_demo_main
#include "dsu-rollback-dynamic-connectivity.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

mt19937 rng(20261203);

struct PlainDSU {
    vector<int> p;
    int comps;
    explicit PlainDSU(int n) : p(n + 1), comps(n) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    void unite(int a, int b) {
        a = find(a), b = find(b);
        if (a != b) p[a] = b, --comps;
    }
};

void test_rollback_dsu() {
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + (int)(rng() % 10);
        RollbackDSU d(n);
        vector<pair<int, int>> ops;          // every unite call still in effect, successful or not
        vector<pair<int, int>> snaps;        // (dsu snapshot, ops.size()) at that moment
        for (int step = 0; step < 40; ++step) {
            int what = (int)(rng() % 4);
            if (what <= 1) {
                int a = 1 + (int)(rng() % n), b = 1 + (int)(rng() % n);
                d.unite(a, b);
                ops.push_back({a, b});
            } else if (what == 2) {
                snaps.push_back({d.snapshot(), (int)ops.size()});
            } else if (!snaps.empty()) {
                auto [s, o] = snaps.back();
                snaps.pop_back();
                d.rollback(s);
                ops.resize(o);
            }
            PlainDSU ref(n);
            for (auto [a, b] : ops) ref.unite(a, b);
            assert(d.components == ref.comps);
            vector<int> size_of(n + 1, 0);
            for (int v = 1; v <= n; ++v) ++size_of[ref.find(v)];
            for (int u = 1; u <= n; ++u) {
                assert(d.sz[d.find(u)] == size_of[ref.find(u)]);
                for (int v = 1; v <= n; ++v) assert(d.same(u, v) == (ref.find(u) == ref.find(v)));
            }
        }
    }
}

void test_offline(int rounds) {
    for (int round = 0; round < rounds; ++round) {
        int n = 1 + (int)(rng() % 8), T = 1 + (int)(rng() % 12), cnt = (int)(rng() % 15);
        vector<tuple<int, int, int, int>> iv;
        TimeSegmentTree tst(T);
        for (int i = 0; i < cnt; ++i) {
            int l = (int)(rng() % (T + 1)), r = (int)(rng() % (T + 1));
            if (l > r) swap(l, r);
            int u = 1 + (int)(rng() % n), v = 1 + (int)(rng() % n);
            iv.push_back({l, r, u, v});
            tst.add(l, r, u, v);
        }
        RollbackDSU d(n);
        vector<int> seen(T, 0);
        tst.run(d, [&](int t, const RollbackDSU& cur) {
            ++seen[t];
            PlainDSU ref(n);
            for (auto [l, r, u, v] : iv)
                if (l <= t && t < r) ref.unite(u, v);
            assert(cur.components == ref.comps);
            for (int u = 1; u <= n; ++u)
                for (int v = 1; v <= n; ++v) assert(cur.same(u, v) == (ref.find(u) == ref.find(v)));
        });
        for (int t = 0; t < T; ++t) assert(seen[t] == 1);
        assert(d.components == n && d.history.empty());  // everything rolled back
    }
}

void test_large() {
    const int n = 100000, T = 100001;
    for (int shape = 0; shape < 2; ++shape) {
        vector<tuple<int, int, int, int>> iv;
        TimeSegmentTree tst(T);
        for (int i = 0; i < 200000; ++i) {
            int l, r, u, v;
            if (shape == 0) {
                l = (int)(rng() % T), r = (int)(rng() % (T + 1));
                if (l > r) swap(l, r);
                u = 1 + (int)(rng() % n), v = 1 + (int)(rng() % n);
            } else {  // a path 1-2-...-n alive in the middle third, plus short random edges
                if (i < n - 1) l = T / 3 - (int)(rng() % 100), r = 2 * T / 3 + (int)(rng() % 100), u = i + 1, v = i + 2;
                else l = (int)(rng() % T), r = min(T, l + 1 + (int)(rng() % 5)), u = 1 + (int)(rng() % n), v = 1 + (int)(rng() % n);
            }
            iv.push_back({l, r, u, v});
            tst.add(l, r, u, v);
        }
        vector<int> sample = {0, 1, T / 3, T / 2, 2 * T / 3, T - 1};
        for (int i = 0; i < 20; ++i) sample.push_back((int)(rng() % T));
        vector<int> want(T, -1);
        for (int t : sample) {
            PlainDSU ref(n);
            for (auto [l, r, u, v] : iv)
                if (l <= t && t < r) ref.unite(u, v);
            want[t] = ref.comps;
        }
        RollbackDSU d(n);
        tst.run(d, [&](int t, const RollbackDSU& cur) {
            if (want[t] >= 0) assert(cur.components == want[t]);
        });
        if (shape == 1) assert(want[T / 2] == 1);
    }
}

int main() {
    test_rollback_dsu();
    test_offline(3000);
    test_large();
    cout << "dsu-rollback-dynamic-connectivity: ok\n";
    return 0;
}
