// Stress test: lcs_length_bits vs the O(nm) table, across word boundaries (m around 64, 128, ...).
#define main template_demo_main
#include "lcs-bit-parallel.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

int dp_length(const string &a, const string &b) {
    vector<vector<int>> dp(a.size() + 1, vector<int>(b.size() + 1, 0));
    for (size_t i = 1; i <= a.size(); ++i)
        for (size_t j = 1; j <= b.size(); ++j)
            dp[i][j] = a[i - 1] == b[j - 1] ? dp[i - 1][j - 1] + 1 : max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.size()][b.size()];
}

int main() {
    assert(lcs_length_bits("ABCBDA", "BDCAB") == 3 && lcs_length_bits("", "abc") == 0 && lcs_length_bits("abc", "") == 0);
    mt19937_64 rng(4);
    for (int it = 0; it < 3000; ++it) {
        int k = 1 + rng() % 4;
        int n = rng() % 200, m = it % 3 == 0 ? 60 + rng() % 10 : rng() % 300;  // often near 64
        string a, b;
        for (int i = 0; i < n; ++i) a += char('a' + rng() % k);
        for (int i = 0; i < m; ++i) b += char('a' + rng() % k);
        assert(lcs_length_bits(a, b) == dp_length(a, b));
    }
    return 0;
}
