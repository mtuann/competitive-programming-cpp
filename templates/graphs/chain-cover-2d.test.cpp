// Stress test: min_chains_2d vs Dilworth on the dominance order (dilworth.cpp), on random small point sets.
// Claims checked: (1) every chain, sorted by (first, second), never decreases in either key; (2) chain ids are
// 0..count-1, all used; (3) count == the width of the order "i before j when p_i <= p_j in both keys" (equal points
// ordered by index, so the relation is a DAG) computed by matching; (4) the Wooden Sticks style example of the page;
// (5) n = 2 * 10^5 runs fast.
#define main chain_demo_main
#include "chain-cover-2d.cpp"
#undef main
#define main dilworth_demo_main
#include "dilworth.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(1065);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static void check(const vector<pair<int, int>> &p, bool brute = true) {
    int n = static_cast<int>(p.size());
    ChainCover2D r = min_chains_2d(p);
    vector<vector<pair<int, int>>> chains(r.count);
    for (int i = 0; i < n; ++i) {
        assert(0 <= r.chain[i] && r.chain[i] < r.count);
        chains[r.chain[i]].push_back(p[i]);
    }
    for (auto &c : chains) {
        assert(!c.empty());
        sort(c.begin(), c.end());
        for (size_t i = 0; i + 1 < c.size(); ++i) assert(c[i].second <= c[i + 1].second);
    }
    if (!brute) return;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) {
            if (i == j) continue;
            bool le = p[i].first <= p[j].first && p[i].second <= p[j].second;
            if (le && (p[i] != p[j] || i < j)) adj[i + 1].push_back(j + 1);
        }
    assert(r.count == dilworth(transitive_closure(adj)).width);
}

int main() {
    // (4) sticks (length, weight) (4,9) (5,2) (2,1) (3,5) (1,4): 2 chains, (1,4) (3,5) (4,9) and (2,1) (5,2)
    assert(min_chains_2d({{4, 9}, {5, 2}, {2, 1}, {3, 5}, {1, 4}}).count == 2);
    assert(min_chains_2d({{2, 2}, {1, 1}, {2, 2}}).count == 1);
    assert(min_chains_2d({{1, 3}, {2, 2}, {3, 1}}).count == 3);
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(1, 12), c = rnd(1, 6);
        vector<pair<int, int>> p(n);
        for (auto &[a, b] : p) a = rnd(1, c), b = rnd(1, c);
        check(p);
    }
    vector<pair<int, int>> big(200000);
    for (auto &[a, b] : big) a = rnd(1, 1000000000), b = rnd(1, 1000000000);
    check(big, false);
    cout << "chain-cover-2d: all tests passed\n";
    return 0;
}
