// Stress test: Grundy table vs a direct mex over sets, and the xor rule vs a minimax search over whole positions
// (this checks the Sprague-Grundy theorem itself on small subtraction games).
#define main template_demo_main
#include "sprague-grundy-subtract-set.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>
#include <set>

static vector<int> S;
static map<vector<int>, bool> memo;

// true when the player to move wins the sum of these heaps (normal play), by trying every move.
static bool wins(vector<int> h) {
    sort(h.begin(), h.end());
    auto it = memo.find(h);
    if (it != memo.end()) return it->second;
    bool w = false;
    for (size_t i = 0; i < h.size() && !w; ++i)
        for (int s : S)
            if (s <= h[i]) {
                vector<int> g = h;
                g[i] -= s;
                if (!wins(g)) { w = true; break; }
            }
    return memo[h] = w;
}

int main() {
    {  // the page's example S = {2, 5} and the Kattis S-Nim samples
        vector<int> g = compute_grundy_subtract_set(12, {5, 2, 2});
        assert((g == vector<int>{0, 0, 1, 1, 0, 2, 1, 0, 0, 1, 1, 0, 2}));
        assert(!first_player_wins_sum({5, 12}, g) && first_player_wins_sum({2, 4, 7}, g) && first_player_wins_sum({2, 3, 7, 12}, g));
        assert(!first_player_wins_sum({2, 3}, g));  // two winning heaps, losing sum
        vector<int> h = compute_grundy_subtract_set(12, {1, 2, 3, 4, 5});
        assert(first_player_wins_sum({5, 12}, h) && first_player_wins_sum({2, 4, 7}, h) && !first_player_wins_sum({2, 3, 7, 12}, h));
        assert(compute_grundy_subtract_set(0, {1}) == vector<int>{0});
        vector<int> nim = compute_grundy_subtract_set(9, {1, 2, 3});  // Nim Game II: x mod 4
        for (int x = 0; x <= 9; ++x) assert(nim[x] == x % 4);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 300; ++round) {
        int k = 1 + rng() % 4;
        S.clear();
        for (int i = 0; i < k; ++i) S.push_back(1 + rng() % 6);
        int M = rng() % 40;
        vector<int> g = compute_grundy_subtract_set(M, S);
        set<int> distinct(S.begin(), S.end());
        for (int x = 0; x <= M; ++x) {
            set<int> opts;
            for (int s : S) if (s <= x) opts.insert(g[x - s]);
            int mex = 0;
            while (opts.count(mex)) ++mex;
            assert(g[x] == mex);
            assert(g[x] <= (int)distinct.size());  // mex bound: at most the number of moves
        }
        memo.clear();
        int lim = min(M, 9);
        for (int t = 0; t < 30; ++t) {
            vector<int> heaps(1 + rng() % 3);
            for (int& h : heaps) h = rng() % (lim + 1);
            assert(first_player_wins_sum(heaps, g) == wins(heaps));
        }
    }
    cout << "sprague-grundy-subtract-set: ok\n";
    return 0;
}
