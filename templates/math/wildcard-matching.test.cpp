// Stress test: wildcard_match against the direct O(|t| |p|) check on random strings over alphabets
// of size 1..4 and 26 with wildcards in the text, in the pattern, in both, or nowhere (sizes 1..60,
// pattern longer than the text included), the template's demo, and one long input (|t| = 300000,
// |p| = 1000) checked against the direct test at 2000 sampled positions
// (half of them reported matches).
#define main template_demo_main
#include "wildcard-matching.cpp"
#undef main

#include <cassert>
#include <cstdio>

static bool fits(const string& t, const string& p, int i) {
    for (size_t j = 0; j < p.size(); ++j)
        if (t[i + j] != p[j] && t[i + j] != '?' && p[j] != '?') return false;
    return true;
}
static vector<int> direct(const string& t, const string& p) {
    vector<int> r;
    for (int i = 0; i + (int)p.size() <= (int)t.size(); ++i)
        if (fits(t, p, i)) r.push_back(i);
    return r;
}

int main() {
    assert((wildcard_match("abcab?ab", "a?b") == vector<int>{3, 5}));
    assert((wildcard_match("aaaa", "aa") == vector<int>{0, 1, 2}));
    assert(wildcard_match("ab", "abc").empty());
    assert((wildcard_match("???", "?") == vector<int>{0, 1, 2}));
    assert(wildcard_match("ab", "ba").empty());

    mt19937_64 rng(528);
    auto rnd = [&](int lo, int hi) { return lo + (int)(rng() % (unsigned long long)(hi - lo + 1)); };
    auto make = [&](int len, int sigma, int wildPct) {
        string s(len, 'a');
        for (auto& c : s) c = rnd(1, 100) <= wildPct ? '?' : char('a' + rnd(0, sigma - 1));
        return s;
    };
    for (int it = 0; it < 4000; ++it) {
        int sigma = it % 5 == 4 ? 26 : 1 + it % 4;
        int wt = it % 4 == 1 || it % 4 == 3 ? 20 : 0, wp = it % 4 >= 2 ? 30 : 0;
        string t = make(rnd(1, 60), sigma, wt), p = make(rnd(1, 12), sigma, wp);
        assert(wildcard_match(t, p) == direct(t, p));
    }
    {
        string t = make(300000, 2, 5), p = make(1000, 2, 99);
        vector<int> got = wildcard_match(t, p);
        vector<char> in(t.size(), 0);
        for (int i : got) in[i] = 1;
        for (int s = 0; s < 2000; ++s) {  // half of the samples at reported matches
            int i = s % 2 && !got.empty() ? got[rnd(0, (int)got.size() - 1)] : rnd(0, (int)(t.size() - p.size()));
            assert((bool)in[i] == fits(t, p, i));
        }
        printf("long input: %zu matches\n", got.size());
    }
    puts("wildcard-matching: all tests passed");
    return 0;
}
