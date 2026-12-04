// Stress test for approximation-classics.cpp: every output is checked for feasibility and for its proved
// guarantee against an exact brute-force optimum on small random instances, plus the tight examples.
// 1. Scheduling: n <= 9 jobs, m <= 4 machines, OPT by trying every assignment. Checks
//    m * LS <= (2m - 1) * OPT and 3m * LPT <= (4m - 1) * OPT (integers, no rounding). Tight families:
//    m(m-1) unit jobs then one job of length m (LS = 2m - 1, OPT = m); Graham's LPT family
//    2m-1, 2m-1, 2m-2, 2m-2, ..., m+1, m+1, m, m, m (LPT = 4m - 1, OPT = 3m).
// 2. FFD: n <= 9 items, OPT bins by trying every assignment. Checks every bin within capacity and
//    9 * FFD <= 11 * OPT + 6. Large random inputs: OPT is unknown there and ceil(sum / C) is only a lower
//    bound, so they check feasibility and FFD <= 2 * ceil(sum / C) + 1 (at most one bin is half empty).
// 3. Vertex cover: n <= 12, OPT by subsets. Both covers must cover every edge; |matching cover| <= 2 OPT,
//    weight(primal-dual cover) <= 2 OPT_w.
// 4. Set cover: universe <= 8, sets <= 8, OPT by subsets. Cost <= H_d * OPT (d = largest set), exact rational.
// 5. MAX-SAT: random CNF with clause lengths 1..4, repeated variables and tautologies allowed. Satisfied count
//    >= sum (1 - 2^-k) exactly (scaled by 2^4), and >= 7/8 of the clauses when all have 3 distinct variables.
#define main template_demo_main
#include "approximation-classics.cpp"
#undef main

#include <cassert>
#include <climits>
#include <set>
#include <random>

static mt19937_64 rng(20261203);
long long rnd(long long lo, long long hi) { return uniform_int_distribution<long long>(lo, hi)(rng); }

long long makespan(const vector<long long>& p, const vector<int>& mach, int m) {
    vector<long long> load(m, 0);
    for (size_t j = 0; j < p.size(); ++j) {
        assert(0 <= mach[j] && mach[j] < m);
        load[mach[j]] += p[j];
    }
    return p.empty() ? 0 : *max_element(load.begin(), load.end());
}

long long brute_makespan(const vector<long long>& p, int m) {
    int n = (int)p.size();
    long long best = LLONG_MAX;
    vector<long long> load(m, 0);
    function<void(int)> go = [&](int j) {
        if (j == n) { best = min(best, *max_element(load.begin(), load.end())); return; }
        for (int k = 0; k < m; ++k) {
            load[k] += p[j];
            if (load[k] < best) go(j + 1);
            load[k] -= p[j];
            if (load[k] == 0) break;                     // empty machines are interchangeable
        }
    };
    go(0);
    return n == 0 ? 0 : best;
}

int brute_bins(const vector<long long>& s, long long cap) {
    int n = (int)s.size(), best = n;
    vector<long long> room;
    function<void(int)> go = [&](int j) {
        if ((int)room.size() >= best) return;
        if (j == n) { best = (int)room.size(); return; }
        for (size_t b = 0; b < room.size(); ++b)        // index, not a reference: go() may grow room
            if (room[b] >= s[j]) { room[b] -= s[j]; go(j + 1); room[b] += s[j]; }
        room.push_back(cap - s[j]);
        go(j + 1);
        room.pop_back();
    };
    go(0);
    return best;
}

void test_scheduling() {
    for (int it = 0; it < 6000; ++it) {
        int n = (int)rnd(0, 9), m = (int)rnd(1, 4);
        long long hi = it % 3 == 0 ? 3 : it % 3 == 1 ? 20 : 1000;
        vector<long long> p(n);
        for (auto& x : p) x = rnd(it % 5 == 0 ? 0 : 1, hi);
        long long opt = brute_makespan(p, m);
        long long ls = makespan(p, list_schedule(p, m), m), lpt = makespan(p, lpt_schedule(p, m), m);
        assert(ls >= opt && lpt >= opt);
        assert(m * ls <= (2LL * m - 1) * opt);
        assert(3LL * m * lpt <= (4LL * m - 1) * opt);
    }
    for (int m = 1; m <= 30; ++m) {                    // tight for list scheduling
        vector<long long> p(m * (m - 1), 1);
        p.push_back(m);
        assert(makespan(p, list_schedule(p, m), m) == 2 * m - 1);
        assert(makespan(p, lpt_schedule(p, m), m) == m);
    }
    for (int m = 2; m <= 30; ++m) {                    // Graham's tight family for LPT
        vector<long long> p;
        for (int v = 2 * m - 1; v > m; --v) p.push_back(v), p.push_back(v);
        p.push_back(m), p.push_back(m), p.push_back(m);
        assert(makespan(p, lpt_schedule(p, m), m) == 4 * m - 1);   // OPT = 3m
        if (m <= 3) assert(brute_makespan(p, m) == 3 * m);
    }
    vector<long long> big(200000);                     // large input: lower bound LB = max(pmax, ceil(sum/m))
    for (auto& x : big) x = rnd(1, 1000000000);
    for (int m : {1, 7, 1000, 200000}) {
        long long sum = 0, pmax = 0;
        for (auto x : big) sum += x, pmax = max(pmax, x);
        long long lb = max(pmax, (sum + m - 1) / m);
        long long lpt = makespan(big, lpt_schedule(big, m), m), ls = makespan(big, list_schedule(big, m), m);
        // Graham's proof gives LS <= sum/m + (1 - 1/m) pmax <= (2 - 1/m) LB for any list order (LPT included).
        assert(lpt >= lb && ls >= lb);
        assert((__int128)m * ls <= (__int128)(2LL * m - 1) * lb);
        assert((__int128)m * lpt <= (__int128)(2LL * m - 1) * lb);
    }
}

void test_ffd() {
    for (int it = 0; it < 4000; ++it) {
        int n = (int)rnd(0, 9);
        long long cap = it % 2 ? 10 : rnd(1, 100);
        vector<long long> s(n);
        for (auto& x : s) x = rnd(1, cap);
        vector<int> bin = first_fit_decreasing(s, cap);
        int used = 0;
        vector<long long> load(n, 0);
        for (int j = 0; j < n; ++j) {
            assert(0 <= bin[j] && bin[j] < n);
            load[bin[j]] += s[j];
            used = max(used, bin[j] + 1);
        }
        for (int b = 0; b < n; ++b) assert(load[b] <= cap);
        for (int b = 0; b < used; ++b) assert(load[b] > 0);   // bins are used in order, none empty
        int opt = brute_bins(s, cap);
        assert(used >= opt && 9 * used <= 11 * opt + 6);
    }
    {                                                  // fixed cases
        // 6 6 5 5 4 4 3 3 2 2 with C = 10 packs perfectly; FFD also finds 4 bins.
        vector<int> b = first_fit_decreasing({6, 6, 5, 5, 4, 4, 3, 3, 2, 2}, 10);
        assert(*max_element(b.begin(), b.end()) + 1 == 4);
        // the page's example where FFD is not optimal: 5 4 4 3 2 2 with C = 10, FFD 3 bins, OPT 2 (5+3+2, 4+4+2)
        vector<long long> s = {5, 4, 4, 3, 2, 2};
        b = first_fit_decreasing(s, 10);
        assert(*max_element(b.begin(), b.end()) + 1 == 3 && brute_bins(s, 10) == 2);
    }
    for (int it = 0; it < 5; ++it) {                   // large: feasibility and a weak bound
        int n = 200000;
        long long cap = 1000000000;
        vector<long long> s(n);
        long long sum = 0;
        for (auto& x : s) x = rnd(1, it < 2 ? cap : cap / 3), sum += x;
        vector<int> bin = first_fit_decreasing(s, cap);
        vector<long long> load(n, 0);
        int used = 0;
        for (int j = 0; j < n; ++j) load[bin[j]] += s[j], used = max(used, bin[j] + 1);
        for (auto l : load) assert(l <= cap);
        long long lb = (sum + cap - 1) / cap;
        assert(used >= lb && used <= 2 * lb + 1);
    }
}

void test_vertex_cover() {
    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(1, 12);
        vector<pair<int, int>> e;
        for (int u = 0; u < n; ++u)
            for (int v = u + 1; v < n; ++v)
                if (rnd(0, 99) < (it % 4 + 1) * 15) e.push_back(rnd(0, 1) ? make_pair(u, v) : make_pair(v, u));
        shuffle(e.begin(), e.end(), rng);
        vector<long long> w(n);
        for (auto& x : w) x = rnd(it % 3 == 0 ? 0 : 1, it % 2 ? 5 : 1000);
        int opt = n;
        long long optw = LLONG_MAX;
        for (int mask = 0; mask < (1 << n); ++mask) {
            bool ok = true;
            for (auto [u, v] : e) ok &= (mask >> u & 1) || (mask >> v & 1);
            if (!ok) continue;
            opt = min(opt, __builtin_popcount(mask));
            long long ww = 0;
            for (int v = 0; v < n; ++v) if (mask >> v & 1) ww += w[v];
            optw = min(optw, ww);
        }
        auto check_cover = [&](const vector<int>& c) {
            vector<bool> in(n, false);
            for (int v : c) in[v] = true;
            for (auto [u, v] : e) assert(in[u] || in[v]);
        };
        vector<int> c1 = vertex_cover_matching(n, e), c2 = vertex_cover_primal_dual(w, e);
        check_cover(c1);
        check_cover(c2);
        assert((int)c1.size() <= 2 * opt);
        long long w2 = 0;
        for (int v : c2) w2 += w[v];
        assert(w2 <= 2 * optw);
    }
}

void test_set_cover() {
    for (int it = 0; it < 3000; ++it) {
        int u = (int)rnd(1, 8), k = (int)rnd(1, 8);
        vector<vector<int>> sets(k);
        vector<long long> cost(k);
        for (int i = 0; i < k; ++i) {
            for (int e = 0; e < u; ++e) if (rnd(0, 2) == 0) sets[i].push_back(e);
            cost[i] = rnd(it % 4 == 0 ? 0 : 1, it % 2 ? 3 : 100);
        }
        for (int e = 0; e < u; ++e) sets[rnd(0, k - 1)].push_back(e);   // everything coverable
        for (auto& s : sets) { sort(s.begin(), s.end()); s.erase(unique(s.begin(), s.end()), s.end()); }
        long long opt = LLONG_MAX;
        for (int mask = 1; mask < (1 << k); ++mask) {
            vector<bool> cov(u, false);
            long long c = 0;
            for (int i = 0; i < k; ++i) if (mask >> i & 1) { c += cost[i]; for (int e : sets[i]) cov[e] = true; }
            if (count(cov.begin(), cov.end(), true) == u) opt = min(opt, c);
        }
        vector<int> pick = greedy_set_cover(u, sets, cost);
        vector<bool> cov(u, false);
        long long c = 0;
        size_t d = 0;
        for (auto& s : sets) d = max(d, s.size());
        for (int i : pick) { c += cost[i]; for (int e : sets[i]) cov[e] = true; }
        assert(count(cov.begin(), cov.end(), true) == u);
        long long lcm = 840;                             // H_d * 840 is an integer for d <= 8
        long long h = 0;
        for (size_t i = 1; i <= d; ++i) h += lcm / (long long)i;
        assert(c * lcm <= h * opt);
    }
}

void test_maxsat() {
    for (int it = 0; it < 5000; ++it) {
        int n = (int)rnd(1, 8), c = (int)rnd(0, 30);
        bool three = it % 2 == 0 && n >= 3;
        vector<vector<int>> cl(c);
        for (auto& cls : cl) {
            if (three) {                                 // exactly 3 distinct variables
                vector<int> vars(n);
                iota(vars.begin(), vars.end(), 1);
                shuffle(vars.begin(), vars.end(), rng);
                for (int t = 0; t < 3; ++t) cls.push_back(rnd(0, 1) ? vars[t] : -vars[t]);
            } else {
                int len = (int)rnd(1, 4);
                for (int t = 0; t < len; ++t) { int v = (int)rnd(1, n); cls.push_back(rnd(0, 1) ? v : -v); }
            }
        }
        vector<bool> x = maxsat_derandomized(n, cl);
        long long satisfied = 0, need16 = 0;             // need16 = 16 * sum (1 - 2^-k)
        for (auto& cls : cl) {
            set<int> lits(cls.begin(), cls.end());
            bool taut = false, sat = false;
            for (int l : lits) taut |= lits.count(-l) > 0, sat |= (l > 0) == x[abs(l)];
            satisfied += sat;
            int k = (int)lits.size();
            need16 += taut ? 16 : 16 - (16 >> k);
        }
        assert(16 * satisfied >= need16);
        if (three) assert(8 * satisfied >= 7 * c);
    }
    vector<vector<int>> all8;                            // all 8 sign patterns on x1, x2, x3: exactly 7 satisfiable
    for (int mask = 0; mask < 8; ++mask)
        all8.push_back({mask & 1 ? 1 : -1, mask & 2 ? 2 : -2, mask & 4 ? 3 : -3});
    vector<bool> x = maxsat_derandomized(3, all8);
    int sat = 0;
    for (auto& cls : all8) {
        bool s = false;
        for (int l : cls) s |= (l > 0) == x[abs(l)];
        sat += s;
    }
    assert(sat == 7);
}

int main() {
    test_scheduling();
    test_ffd();
    test_vertex_cover();
    test_set_cover();
    test_maxsat();
    puts("approximation-classics: all tests passed");
    return 0;
}
