// Stress test for paging.cpp on small random request sequences (at most 7 distinct pages, so an exhaustive optimum
// over every cache content is cheap):
//  1. belady_faults equals the exact optimum OPT, computed by a DP over all cache contents that may also drop any
//     pages at any time (so it checks that "lazy, evict furthest next use" loses nothing);
//  2. LRU and FIFO: OPT <= faults <= k * OPT (empty start; Sleator-Tarjan), faults >= the number of distinct pages;
//  3. the deterministic lower bound: on k + 1 pages, requesting the page LRU (or FIFO) does not hold makes it fault
//     on every request, while Belady faults at most k + ceil((n - k) / k) times;
//  4. Belady's anomaly for FIFO: 1 2 3 4 1 2 5 1 2 3 4 5 costs 9 faults with k = 3 and 10 with k = 4;
//     the page's worked example: Belady 7, LRU 10, FIFO 9 with k = 3;
//  5. next_uses on a fixed sequence; k = 1 and k >= distinct pages.
#define main template_demo_main
#include "paging.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <random>

mt19937_64 trng(20261203);
int rnd(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

// Exact optimum: dp over cache contents (bitmask of pages 0..m-1), any subset may be dropped at any time.
long long brute_opt(const vector<int>& req, int k, int m) {
    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(1 << m, INF), nd(1 << m);
    dp[0] = 0;
    for (int p : req) {
        fill(nd.begin(), nd.end(), INF);
        for (int s = 0; s < (1 << m); ++s) {
            if (dp[s] == INF) continue;
            long long cost = dp[s] + ((s >> p & 1) ? 0 : 1);
            int full = s | (1 << p);
            for (int t = full;; t = (t - 1) & full) {  // keep any subset t of full that contains p
                if ((t >> p & 1) && __builtin_popcount(t) <= k) nd[t] = min(nd[t], cost);
                if (t == 0) break;
            }
        }
        swap(dp, nd);
    }
    return *min_element(dp.begin(), dp.end());
}

int distinct(const vector<int>& req) {
    vector<int> v = req;
    sort(v.begin(), v.end());
    return (int)(unique(v.begin(), v.end()) - v.begin());
}

int main() {
    // 5. fixed checks
    assert((next_uses({1, 2, 1, 3, 2}) == vector<int>{2, 4, 5, 5, 5}));
    vector<int> classic = {1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5};
    assert(fifo_faults(classic, 3) == 9 && fifo_faults(classic, 4) == 10);  // 4. Belady's anomaly
    assert(belady_faults(classic, 3) == 7 && lru_faults(classic, 3) == 10);
    assert(belady_faults(classic, 4) == 6 && lru_faults(classic, 4) == 8);
    assert(belady_faults({}, 2) == 0 && lru_faults({7}, 1) == 1);
    assert(belady_faults({1, 2, 2, 1}, 1) == 3 && belady_faults({1, 2, 3, 1}, 2) == 3);  // Codeforces 802A1 samples

    // 1-2. random sequences against the exhaustive optimum
    for (int it = 0; it < 6000; ++it) {
        int m = rnd(1, 7), n = rnd(0, 14), k = rnd(1, m + 1);
        vector<int> req(n);
        for (int& x : req) x = rnd(0, m - 1);
        long long opt = brute_opt(req, k, m);
        long long b = belady_faults(req, k), l = lru_faults(req, k), f = fifo_faults(req, k);
        assert(b == opt);
        assert(opt <= l && l <= (long long)k * opt);
        assert(opt <= f && f <= (long long)k * opt);
        assert(opt >= min(distinct(req), n));
        if (k >= distinct(req)) assert(b == distinct(req) && l == b && f == b);
    }

    // 3. adversary against LRU and FIFO on k + 1 pages
    for (int k = 1; k <= 6; ++k)
        for (int n = 1; n <= 40; ++n)
            for (int rule = 0; rule < 2; ++rule) {
                vector<int> req;
                for (int i = 0; i < n; ++i) {
                    // simulate the rule on the prefix and request a page it does not hold
                    vector<int> cache;  // LRU: back = most recent; FIFO: back = newest load
                    for (int p : req) {
                        auto it = find(cache.begin(), cache.end(), p);
                        if (it != cache.end()) {
                            if (rule == 0) cache.erase(it), cache.push_back(p);
                        } else {
                            if ((int)cache.size() == k) cache.erase(cache.begin());
                            cache.push_back(p);
                        }
                    }
                    int miss = 0;
                    while (find(cache.begin(), cache.end(), miss) != cache.end()) ++miss;
                    req.push_back(miss);
                }
                assert((rule == 0 ? lru_faults(req, k) : fifo_faults(req, k)) == n);
                long long bound = n <= k ? n : k + (n - k + k - 1) / k;
                assert(belady_faults(req, k) <= bound);
            }
    cout << "paging: all tests passed\n";
    return 0;
}
