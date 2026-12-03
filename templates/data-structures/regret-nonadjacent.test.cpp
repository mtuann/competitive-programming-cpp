// Stress test: min_nonadjacent (greedy with regret) vs an O(m^2) DP over "take / skip" for every k.
#define main template_demo_main
#include "regret-nonadjacent.cpp"
#undef main

#include <cassert>
#include <random>

// dp[i][k] = smallest sum of exactly k non-adjacent items among the first i (k up to (m + 1) / 2).
vector<long long> brute(const vector<long long> &a) {
    int m = a.size(), K = (m + 1) / 2;
    const long long NO = LLONG_MAX / 4;
    vector<vector<long long>> dp(m + 1, vector<long long>(K + 1, NO));
    dp[0][0] = 0;
    for (int i = 1; i <= m; ++i)
        for (int k = 0; k <= K; ++k) {
            dp[i][k] = dp[i - 1][k];                                           // skip item i
            if (k && dp[i >= 2 ? i - 2 : 0][k - 1] != NO && (i >= 2 || k == 1))
                dp[i][k] = min(dp[i][k], dp[i >= 2 ? i - 2 : 0][k - 1] + a[i - 1]);   // take item i
        }
    vector<long long> out;
    for (int k = 1; k <= K; ++k) out.push_back(dp[m][k]);
    return out;
}

int main() {
    assert((min_nonadjacent({5, 1, 5}) == vector<long long>{1, 10}));
    assert((min_nonadjacent({7}) == vector<long long>{7}));
    assert((min_nonadjacent({-1, -2}) == vector<long long>{-2}));
    assert((min_nonadjacent({1, 1, 0, 1, 3, 0, 2}) == vector<long long>{0, 0, 1, 6}));   // CSES 3402 sample gaps
    mt19937_64 rng(2024);
    for (int it = 0; it < 3000; ++it) {
        int m = 1 + rng() % 12;
        vector<long long> a(m);
        long long V = it % 3 == 0 ? 3 : 1000000000;
        for (auto &x : a) x = (long long)(rng() % (2 * V + 1)) - (it % 2 ? V : 0);   // half the runs with negatives
        assert(min_nonadjacent(a) == brute(a));
    }
    cout << "regret-nonadjacent: all tests passed\n";
    return 0;
}
