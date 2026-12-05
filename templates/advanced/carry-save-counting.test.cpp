// Stress test: the adders' truth tables; next_counts agrees with build_schedule; one 'F' layer leaves at most
// (2S + 2B) / 3 items; lane_counts equals a per-bit loop for n = 0..3000; half adders only need 37 layers for
// M = 100000 (the official Census solution's count); and a day-by-day simulation of the EGOI 2026 Census protocol
// (only 0/1 written, never two writes to one location on one day, reads before writes) answers N correctly for
// random IDs with M <= 100000, N <= 100, in at most 68 days.
#define main template_demo_main
#include "carry-save-counting.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>
#include <set>

static mt19937_64 rng(20261204);

static int days_of(const Schedule& s) {
    int d = 2 + static_cast<int>(s.live.size());  // day 1: write the own bit; last day: answer
    for (char k : s.plan) d += k == 'F' ? 3 : 2;
    return d;
}

// One instance per member. Location of item x = x (inputs: the IDs 0..M-1; adder outputs: M, M+1, ...).
// Returns the number of days; asserts every rule of the statement.
static int census(int M, const vector<int>& ids, const Schedule& s) {
    const int B = 7;
    int n = static_cast<int>(ids.size());
    map<long long, int> mem;  // missing = 0
    vector<int> resp(ids.begin(), ids.end());  // item each instance answers for, -1 = dead
    int day = 0;
    auto run_day = [&](const vector<pair<int, long long>>& act, const vector<int>& wval, vector<int>& seen) {
        // act[i] = (0 read / 1 write, location); reads first, then writes; one writer per location
        for (int i = 0; i < n; ++i)
            if (act[i].first == 0) seen[i] = mem.count(act[i].second) ? mem[act[i].second] : 0;
        set<long long> written;
        for (int i = 0; i < n; ++i)
            if (act[i].first == 1) {
                assert(written.insert(act[i].second).second);  // two writers on one location: Not correct
                assert(wval[i] == 0 || wval[i] == 1);
                assert(0 <= act[i].second && act[i].second < 1000000000000000000LL);
                mem[act[i].second] = wval[i];
            }
        ++day;
    };
    {  // day 1: every member writes 1 at the location given by her ID
        vector<pair<int, long long>> act(n);
        vector<int> wval(n, 1), seen(n, 0);
        for (int i = 0; i < n; ++i) act[i] = {1, ids[i]};
        run_day(act, wval, seen);
    }
    for (size_t L = 0; L < s.layers.size(); ++L) {
        char kind = s.plan[L];
        const vector<Adder>& layer = s.layers[L];
        map<int, pair<int, int>> where;  // item -> (adder, slot)
        for (int a = 0; a < static_cast<int>(layer.size()); ++a)
            for (int j = 0; j < layer[a].arity; ++j) where[layer[a].in[j]] = {a, j};
        int read_days = kind == 'F' ? 2 : 1;
        vector<vector<int>> known(n, vector<int>(3, 0));
        for (int i = 0; i < n; ++i)
            if (resp[i] >= 0 && where.count(resp[i])) known[i][where[resp[i]].second] = 1;  // its own bit is 1
        for (int r = 0; r < read_days; ++r) {
            vector<pair<int, long long>> act(n, {0, 0});  // default: dummy read of location 0
            vector<int> want(n, -1), seen(n, 0), wval(n, 0);
            for (int i = 0; i < n; ++i) {
                if (resp[i] < 0 || !where.count(resp[i])) continue;
                auto [a, slot] = where[resp[i]];
                int other = r == 0 ? (slot == 0 ? 1 : 0) : (slot == 2 ? 1 : 2);
                if (other < layer[a].arity) act[i] = {0, layer[a].in[other]}, want[i] = other;
            }
            run_day(act, wval, seen);
            for (int i = 0; i < n; ++i)
                if (want[i] >= 0) known[i][want[i]] = seen[i];
        }
        vector<pair<int, long long>> act(n, {0, 0});
        vector<int> wval(n, 0), seen(n, 0), next_resp(resp);
        for (int i = 0; i < n; ++i) {
            if (resp[i] < 0 || !where.count(resp[i])) continue;
            auto [a, slot] = where[resp[i]];
            const Adder& ad = layer[a];
            int total = 0, rank = 0;
            for (int j = 0; j < ad.arity; ++j) {
                total += known[i][j];
                if (j < slot) rank += known[i][j];
            }
            // total 1: write the sum bit; total 2: rank 0 writes the carry, rank 1 dies;
            // total 3: rank 0 carry, rank 1 sum, rank 2 dies
            int target = -1;
            if (total == 1) target = ad.sum;
            else if (rank == 0) target = ad.carry, assert(ad.carry >= 0);  // a dropped carry would mean N >= 128
            else if (rank == 1 && total == 3) target = ad.sum;
            if (target >= 0) act[i] = {1, target}, wval[i] = 1;
            next_resp[i] = target;
        }
        run_day(act, wval, seen);
        resp = next_resp;
    }
    // final: everybody reads every live item, then answers
    vector<long long> got(n, 0);
    for (int x : s.live) {
        vector<pair<int, long long>> act(n, {0, x});
        vector<int> wval(n, 0), seen(n, 0);
        run_day(act, wval, seen);
        for (int i = 0; i < n; ++i) got[i] += static_cast<long long>(seen[i]) << s.col[x];
    }
    ++day;  // the answer day
    for (int i = 0; i < n; ++i) assert(got[i] == n);
    (void)M;
    (void)B;
    return day;
}

int main() {
    // truth tables
    for (int a = 0; a < 2; ++a)
        for (int b = 0; b < 2; ++b) {
            u64 s, c;
            half_add(a, b, s, c);
            assert(static_cast<int>(2 * c + s) == a + b);
            for (int d = 0; d < 2; ++d) {
                full_add(a, b, d, s, c);
                assert(static_cast<int>(2 * c + s) == a + b + d && s <= 1 && c <= 1);
            }
        }
    // next_counts vs build_schedule, and the layer bound S' <= (2S + 2B) / 3
    for (int it = 0; it < 300; ++it) {
        int m = static_cast<int>(rng() % 5000), B = 1 + static_cast<int>(rng() % 12);
        string plan;
        for (int L = 0; L < 1 + static_cast<int>(rng() % 15); ++L) plan += rng() % 2 ? 'F' : 'H';
        Schedule s = build_schedule(m, B, plan);
        vector<long long> c(B, 0);
        c[0] = m;
        for (char k : plan) {
            vector<long long> nx = next_counts(c, k, B);
            long long S = accumulate(c.begin(), c.end(), 0LL), S2 = accumulate(nx.begin(), nx.end(), 0LL);
            if (k == 'F') assert(3 * S2 <= 2 * S + 2 * B);
            else assert(S2 <= S);
            c = nx;
        }
        vector<long long> live(B, 0);
        for (int x : s.live) live[s.col[x]]++;
        assert(live == c);
    }
    // half adders only: 37 layers for M = 100000 until one item per column (official solution: 37 steps)
    {
        vector<long long> c(7, 0);
        c[0] = 100000;
        int layers = 0;
        while (*max_element(c.begin(), c.end()) > 1) c = next_counts(c, 'H', 7), ++layers;
        assert(layers == 37);
    }
    // lane_counts vs a per-bit loop
    for (int n = 0; n <= 3000; n += (n < 40 ? 1 : 97)) {
        vector<u64> w(n);
        for (u64& x : w) x = (n % 3 == 0) ? ~0ULL : rng() & rng();
        vector<long long> c = lane_counts(w), brute(64, 0);
        for (u64 x : w)
            for (int j = 0; j < 64; ++j) brute[j] += x >> j & 1;
        assert(c == brute);
    }
    // Census: the plan for every tested M, day bound, full protocol simulation
    int worst = 0;
    for (int M : {1, 2, 3, 7, 100, 8000, 65536, 99999, 100000}) {
        Schedule s = build_schedule(M, 7, best_census_plan(M, 7));
        worst = max(worst, days_of(s));
        for (int rep = 0; rep < 6; ++rep) {
            int n = 1 + static_cast<int>(rng() % min(M, 100));
            if (rep == 0) n = min(M, 100);
            if (rep == 1) n = 1;
            vector<int> all(M);
            iota(all.begin(), all.end(), 0);
            if (rep == 2) all.erase(all.begin(), all.end() - n);  // the top IDs
            else shuffle(all.begin(), all.end(), rng);
            vector<int> ids(all.begin(), all.begin() + n);
            assert(census(M, ids, s) == days_of(s));
        }
    }
    for (int it = 0; it < 30; ++it) {
        int M = 1 + static_cast<int>(rng() % 100000);
        worst = max(worst, days_of(build_schedule(M, 7, best_census_plan(M, 7))));
    }
    assert(worst <= 68);
    assert(days_of(build_schedule(100000, 7, best_census_plan(100000, 7))) == 68);
    cout << "carry-save-counting: all tests passed (worst Census days " << worst << ")\n";
    return 0;
}
