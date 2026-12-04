// Stress test: SA-IS vs the doubling template (suffix-array.cpp) and vs direct sorting of the
// suffixes: every string over {a, b} up to length 14 and over {a, b, c} up to length 8, every int
// sequence over {0..3} up to length 8, random
// strings over 1-4 letters and arbitrary bytes, the int version with large alphabets, recursion-
// heavy inputs (periodic strings, Fibonacci words), and n = 3 * 10^5 against the doubling template.
#define main sais_demo_main
#include "sa-is.cpp"
#undef main
#define main doubling_demo_main
#include "suffix-array.cpp"
#undef main

#include <cassert>
#include <random>

vector<int> direct_sa(const string &s) {
    vector<int> want(s.size());
    for (size_t i = 0; i < s.size(); ++i) want[i] = static_cast<int>(i);
    sort(want.begin(), want.end(), [&](int a, int b) { return s.compare(a, string::npos, s, b, string::npos) < 0; });
    return want;
}

vector<int> direct_sa_int(const vector<int> &s) {
    vector<int> want(s.size());
    for (size_t i = 0; i < s.size(); ++i) want[i] = static_cast<int>(i);
    sort(want.begin(), want.end(), [&](int a, int b) {
        return lexicographical_compare(s.begin() + a, s.end(), s.begin() + b, s.end());
    });
    return want;
}

void check_small(const string &s) {
    vector<int> sa = suffix_array_sais(s);
    assert(sa == direct_sa(s));
    assert(sa == build_suffix_array(s));
}

void all_strings(const string &alphabet, int max_len) {
    for (int len = 0; len <= max_len; ++len) {
        long long total = 1;
        for (int i = 0; i < len; ++i) total *= static_cast<long long>(alphabet.size());
        for (long long code = 0; code < total; ++code) {
            string s(len, ' ');
            long long c = code;
            for (int i = 0; i < len; ++i) s[i] = alphabet[c % alphabet.size()], c /= alphabet.size();
            check_small(s);
        }
    }
}

int main() {
    // The examples of the topic page.
    assert((suffix_array_sais("banana") == vector<int>{5, 3, 1, 0, 4, 2}));
    assert((suffix_array_sais("mmiissiissiippii") ==
            vector<int>{15, 14, 10, 6, 2, 11, 7, 3, 1, 0, 13, 12, 9, 5, 8, 4}));
    assert(suffix_array_sais("").empty());
    check_small(string("a\0b\xff\0", 5));  // bytes 0 and 255 are letters

    all_strings("ab", 14);
    all_strings("abc", 8);
    // integer alphabet {0..3}, every sequence up to length 8 (the recursion's own input type)
    for (int len = 1; len <= 8; ++len)
        for (int code = 0; code < (1 << (2 * len)); ++code) {
            vector<int> v(len);
            for (int i = 0; i < len; ++i) v[i] = (code >> (2 * i)) & 3;
            assert(sa_is(v, 3) == direct_sa_int(v));
        }
    // LMS substrings that share letters but differ in length (bab | ba..., cbc | cba...)
    for (string s : {"abababaabab", "babaababaaab", "acbcacbacbcb", "cbcbacbcbcac", "abaababaabaababaababa"}) check_small(s);

    mt19937 rng(20261204);
    for (int round = 0; round < 3000; ++round) {
        int sigma = 1 + rng() % 4, n = rng() % 60;
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
        check_small(s);
    }
    for (int round = 0; round < 300; ++round) {
        int n = rng() % 40;
        string s;
        for (int i = 0; i < n; ++i) s += char(rng() % 256);
        check_small(s);
    }
    // int version: large alphabets, values up to upper
    for (int round = 0; round < 1000; ++round) {
        int upper = static_cast<int>(rng() % 1000), n = rng() % 50;
        int used = 1 + static_cast<int>(rng() % (upper + 1));
        vector<int> v(n);
        for (int &x : v) x = static_cast<int>(rng() % used);
        assert(sa_is(v, upper) == direct_sa_int(v));
    }
    // recursion-heavy: periodic strings and Fibonacci words, vs doubling
    {
        string f0 = "b", f1 = "a";
        while (f1.size() < 20000) {
            string f2 = f1 + f0;
            f0 = f1;
            f1 = f2;
        }
        assert(suffix_array_sais(f1) == build_suffix_array(f1));
        string p;
        while (p.size() < 20000) p += "abaabab";
        assert(suffix_array_sais(p) == build_suffix_array(p));
        string a(20000, 'a');
        assert(suffix_array_sais(a) == build_suffix_array(a));
    }
    // large random strings vs doubling, and Kasai on the SA-IS output
    for (int sigma : {2, 26}) {
        int n = 300000;
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
        vector<int> sa = suffix_array_sais(s);
        assert(sa == build_suffix_array(s));
        assert(build_lcp(s, sa) == build_lcp(s, build_suffix_array(s)));
    }
    cout << "sa-is: ok\n";
    return 0;
}
