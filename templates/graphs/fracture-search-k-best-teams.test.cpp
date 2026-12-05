// Stress test for fracture-search-k-best-teams.cpp: on random inputs with n <= 10, K <= min(n, 5) and scores in a
// small range (many ties), the C best scores must equal the first C of all C(n, K) team scores sorted
// non-increasingly; C runs up to the total number of teams (every team produced exactly once: one more pop finds
// the queue empty). Also: the official sample (answer 24) and the limits N = 500, K = 6, C = 2000 (time).
#define main template_demo_main
#include "fracture-search-k-best-teams.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <functional>
#include <random>

static mt19937_64 rng(2019);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static vector<long long> all_teams(const vector<vector<int>> &s, int K) {
    int n = static_cast<int>(s.size());
    vector<long long> all;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (__builtin_popcount(mask) != K) continue;
        long long tot = 0;
        for (int e = 0; e < K; ++e) {
            int mx = 0;
            for (int i = 0; i < n; ++i)
                if (mask >> i & 1) mx = max(mx, s[i][e]);
            tot += mx;
        }
        all.push_back(tot);
    }
    sort(all.begin(), all.end(), greater<long long>());
    return all;
}

int main() {
    vector<vector<int>> sample = {{7, 0, 4, 9}, {3, 0, 8, 4}, {1, 1, 3, 7}, {5, 1, 3, 4}, {4, 2, 2, 9}};
    vector<long long> got = k_best_teams(sample, 4, 5);
    assert((got == vector<long long>{26, 26, 25, 24, 22}));

    for (int iter = 0; iter < 4000; ++iter) {
        int n = rnd(1, 10), K = rnd(1, min(n, 5)), hi = rnd(0, 1) ? 3 : 1000;
        vector<vector<int>> s(n, vector<int>(K));
        for (auto &row : s)
            for (int &x : row) x = rnd(0, hi);
        vector<long long> all = all_teams(s, K);
        int total = static_cast<int>(all.size());
        vector<long long> res = k_best_teams(s, K, total + 1);  // asks for one more than exists
        assert(res == all);
        int C = rnd(1, total);
        vector<long long> part = k_best_teams(s, K, C);
        assert(static_cast<int>(part.size()) == C);
        assert(equal(part.begin(), part.end(), all.begin()));
    }

    {
        int n = 500, K = 6, C = 2000;
        vector<vector<int>> s(n, vector<int>(K));
        for (auto &row : s)
            for (int &x : row) x = rnd(0, 1000000);
        vector<long long> res = k_best_teams(s, K, C);
        assert(static_cast<int>(res.size()) == C);
        for (int i = 1; i < C; ++i) assert(res[i] <= res[i - 1]);
        for (auto &row : s)
            for (int &x : row) x = rnd(0, 10);  // the subtask-3 shape: many ties
        res = k_best_teams(s, K, C);
        assert(static_cast<int>(res.size()) == C);
    }
    puts("fracture-search-k-best-teams: all tests passed");
    return 0;
}
