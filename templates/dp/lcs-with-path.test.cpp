// Stress test: lcs_length / lcs_string vs trying every subsequence of the shorter string.
#define main template_demo_main
#include "lcs-with-path.cpp"
#undef main

#include <cassert>
#include <random>

bool is_subseq(const string &s, const string &t) {  // s is a subsequence of t
    size_t p = 0;
    for (char c : t)
        if (p < s.size() && s[p] == c) ++p;
    return p == s.size();
}

int brute(const string &a, const string &b) {
    const string &s = a.size() <= b.size() ? a : b, &t = a.size() <= b.size() ? b : a;
    int best = 0;
    for (int mask = 0; mask < (1 << s.size()); ++mask) {
        string sub;
        for (size_t i = 0; i < s.size(); ++i)
            if (mask >> i & 1) sub += s[i];
        if ((int)sub.size() > best && is_subseq(sub, t)) best = sub.size();
    }
    return best;
}

int main() {
    assert(lcs_length("ABCBDA", "BDCAB") == 3 && lcs_string("ABCBDA", "BDCAB") == "BCB");
    assert(lcs_string("axyb", "abyxb").size() == 3 && lcs_string("a", "z") == "" && lcs_string("", "") == "");
    assert(lcs_string("abracadabra", "avadakedavra").size() == 7);
    mt19937_64 rng(2);
    for (int it = 0; it < 4000; ++it) {
        int k = 1 + rng() % 4, n = rng() % 11, m = rng() % 11;
        string a, b;
        for (int i = 0; i < n; ++i) a += char('a' + rng() % k);
        for (int i = 0; i < m; ++i) b += char('a' + rng() % k);
        int L = brute(a, b);
        string s = lcs_string(a, b);
        assert(lcs_length(a, b) == L && (int)s.size() == L && is_subseq(s, a) && is_subseq(s, b));
    }
    return 0;
}
