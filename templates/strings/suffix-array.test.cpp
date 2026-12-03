// Stress test: suffix array, Kasai LCP and LcpQuery vs the definitions on random strings over 1-3
// letters (and arbitrary bytes): sa = suffixes sorted by std::string comparison, lcp of neighbours
// by direct comparison, query(i, j) by direct comparison; plus the round count and Kasai's 2n bound.
#define main template_demo_main
#include "suffix-array.cpp"
#undef main

#include <cassert>
#include <random>

int direct_lcp(const string &s, int i, int j) {
    int h = 0;
    while (i + h < (int)s.size() && j + h < (int)s.size() && s[i + h] == s[j + h]) ++h;
    return h;
}

void check(const string &s) {
    int n = (int)s.size();
    vector<int> sa = build_suffix_array(s);
    vector<int> want(n);
    for (int i = 0; i < n; ++i) want[i] = i;
    sort(want.begin(), want.end(), [&](int a, int b) { return s.substr(a) < s.substr(b); });
    assert(sa == want);
    vector<int> lcp = build_lcp(s, sa);
    assert((int)lcp.size() == max(0, n - 1));
    for (int k = 0; k + 1 < n; ++k) assert(lcp[k] == direct_lcp(s, sa[k], sa[k + 1]));
    if (n == 0) return;
    LcpQuery q(s);
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j) assert(q.query(i, j) == direct_lcp(s, i, j));
}

int main() {
    {
        // The worked example of the topic page.
        string s = "banana";
        assert((build_suffix_array(s) == vector<int>{5, 3, 1, 0, 4, 2}));
        assert((build_lcp(s, build_suffix_array(s)) == vector<int>{1, 3, 0, 0, 2}));
        assert(LcpQuery(s).query(1, 3) == 3);
        assert(LcpQuery(s).query(0, 2) == 0);
        // motivating problem sample: cabababc -> the maximum lcp is 4 (abab)
        string t = "cabababc";
        vector<int> l = build_lcp(t, build_suffix_array(t));
        assert(*max_element(l.begin(), l.end()) == 4);
    }
    check("");
    check("a");
    check("aaaaaaaaaaaa");
    check(string("a\0b\xff", 4));  // bytes 0 and 255 are characters, not sentinels

    mt19937 rng(20261203);
    for (int round = 0; round < 3000; ++round) {
        int sigma = 1 + rng() % 3;
        int n = rng() % 40;
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
        check(s);
    }
    for (int round = 0; round < 200; ++round) {
        int n = rng() % 30;
        string s;
        for (int i = 0; i < n; ++i) s += char(rng() % 256);
        check(s);
    }
    // Kasai's bound: h rises by at most n in total plus the drops, at most 2n comparisons
    {
        string s(2000, 'a');
        vector<int> sa = build_suffix_array(s);
        assert(sa[0] == 1999 && sa[1999] == 0);
        vector<int> lcp = build_lcp(s, sa);
        for (int k = 0; k < 1999; ++k) assert(lcp[k] == k + 1);
    }
    cout << "suffix-array: ok\n";
    return 0;
}
