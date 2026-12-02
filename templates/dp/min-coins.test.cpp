// Stress test: best (top-down) and min_coins_table (bottom-up) vs an exhaustive search over coin counts.
#define main template_demo_main
#include "min-coins.cpp"
#undef main

#include <cassert>
#include <random>

// Fewest coins with total exactly x by trying every count of every coin value (no DP).
int brute(const vector<int> &cs, int k, int x) {
    if (x == 0) return 0;
    if (k == (int)cs.size()) return INF;
    int res = INF;
    for (int cnt = 0; cnt * cs[k] <= x; ++cnt) {
        int rest = brute(cs, k + 1, x - cnt * cs[k]);
        if (rest != INF) res = min(res, rest + cnt);
    }
    return res;
}

int top_down(const vector<int> &cs, int x) {
    coins = cs;
    memo.assign(x + 1, -1);
    return best(x);
}

int main() {
    // The worked example: greedy pays 6 = 4 + 1 + 1 (3 coins), the DP finds 3 + 3.
    {
        vector<int> dp = min_coins_table({1, 3, 4}, 6);
        assert((dp == vector<int>{0, 1, 2, 1, 1, 2, 2}));
        assert(top_down({1, 3, 4}, 6) == 2);
    }
    // CSES sample: coins 1 5 7, total 11 -> 3 (5 + 5 + 1).
    assert(min_coins_table({1, 5, 7}, 11)[11] == 3 && top_down({1, 5, 7}, 11) == 3);
    // Impossible totals, x = 0, a coin larger than x.
    assert(min_coins_table({2}, 3)[3] == INF && top_down({2}, 3) == INF);
    assert(min_coins_table({5}, 0)[0] == 0 && top_down({5}, 0) == 0);
    assert(min_coins_table({7}, 6)[6] == INF);
    // Large X: one coin value 1, X = 10^6 -> 10^6 coins (bottom-up only; top-down would recurse 10^6 deep).
    assert(min_coins_table({1}, 1000000)[1000000] == 1000000);

    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 4;
        vector<int> cs(n);
        for (int &c : cs) c = 1 + rng() % 9;
        int X = rng() % 30;
        vector<int> dp = min_coins_table(cs, X);
        for (int x = 0; x <= X; ++x) assert(dp[x] == brute(cs, 0, x));
        assert(top_down(cs, X) == dp[X]);
    }
    cout << "min-coins: ok\n";
    return 0;
}
