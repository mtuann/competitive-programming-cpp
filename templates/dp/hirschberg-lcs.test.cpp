// Stress test: hirschberg_lcs gives a common subsequence of maximum length (checked against the full-table DP,
// itself checked against brute force in lcs-with-path.test.cpp, and against brute force on tiny inputs).
#define main template_demo_main
#include "hirschberg-lcs.cpp"
#undef main

#include <cassert>
#include <random>

bool is_subseq(const string &s, const string &t) {
    size_t p = 0;
    for (char c : t)
        if (p < s.size() && s[p] == c) ++p;
    return p == s.size();
}

int dp_length(const string &a, const string &b) {
    vector<vector<int>> dp(a.size() + 1, vector<int>(b.size() + 1, 0));
    for (size_t i = 1; i <= a.size(); ++i)
        for (size_t j = 1; j <= b.size(); ++j)
            dp[i][j] = a[i - 1] == b[j - 1] ? dp[i - 1][j - 1] + 1 : max(dp[i - 1][j], dp[i][j - 1]);
    return dp[a.size()][b.size()];
}

int main() {
    assert(hirschberg_lcs("ABCBDA", "BDCAB") == "BDA" && hirschberg_lcs("XMJYAUZ", "MZJAWXU") == "MJAU");
    assert(hirschberg_lcs("", "abc") == "" && hirschberg_lcs("abc", "") == "" && hirschberg_lcs("a", "z") == "");
    // lcs_row: forward and backward rows of the page's Hirschberg figure.
    assert(lcs_row("XMJYAUZ", 0, 3, "MZJAWXU", 0, 7, false) == vector<int>({0, 1, 1, 2, 2, 2, 2, 2}));
    assert(lcs_row("XMJYAUZ", 3, 7, "MZJAWXU", 0, 7, true) == vector<int>({0, 1, 1, 1, 2, 2, 2, 2}));
    mt19937_64 rng(3);
    for (int it = 0; it < 4000; ++it) {
        int k = 1 + rng() % 4, n = rng() % 30, m = rng() % 30;
        string a, b;
        for (int i = 0; i < n; ++i) a += char('a' + rng() % k);
        for (int i = 0; i < m; ++i) b += char('a' + rng() % k);
        string s = hirschberg_lcs(a, b);
        assert((int)s.size() == dp_length(a, b) && is_subseq(s, a) && is_subseq(s, b));
    }
    for (int it = 0; it < 20; ++it) {  // longer strings, larger alphabets
        int n = 500 + rng() % 500, m = 500 + rng() % 500, k = 2 + rng() % 25;
        string a, b;
        for (int i = 0; i < n; ++i) a += char('a' + rng() % k);
        for (int i = 0; i < m; ++i) b += char('a' + rng() % k);
        string s = hirschberg_lcs(a, b);
        assert((int)s.size() == dp_length(a, b) && is_subseq(s, a) && is_subseq(s, b));
    }
    return 0;
}
