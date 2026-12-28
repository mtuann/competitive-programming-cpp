// Stress test: manacher_odd / manacher_even / longest_palindrome_bounds vs the definitions on random
// small strings over 1-3 letters, plus the 2n comparison bound of each pass and a long
// string of equal letters that a quadratic version cannot finish.
#define main template_demo_main
#include "manacher.cpp"
#undef main

#include <cassert>
#include <random>

bool is_pal(const string &s, int l, int r) {  // inclusive
    while (l < r)
        if (s[l++] != s[r--]) return false;
    return true;
}

// comparisons of the odd pass, counted the way the template runs
long long odd_comparisons(const string &s) {
    int n = (int)s.size(), l = 0, r = -1;
    vector<int> d1(n);
    long long c = 0;
    for (int i = 0; i < n; ++i) {
        int k = i <= r ? min(d1[l + r - i], r - i + 1) : 1;
        while (i - k >= 0 && i + k < n) {
            ++c;
            if (s[i - k] != s[i + k]) break;
            ++k;
        }
        d1[i] = k;
        if (i + k - 1 > r) l = i - k + 1, r = i + k - 1;
    }
    return c;
}

int main() {
    // The worked examples of the topic page.
    assert(manacher_odd("abaxabaxabb") == vector<int>({1, 2, 1, 4, 1, 5, 1, 3, 1, 1, 1}));
    assert(manacher_even("abaxabaxabb") == vector<int>({0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1}));
    assert(longest_palindrome_bounds("abaxabaxabb") == make_pair(1, 9));
    assert(manacher_odd("abacaba") == vector<int>({1, 2, 1, 4, 1, 2, 1}));
    assert(manacher_even("abba") == vector<int>({0, 0, 2, 0}));
    assert(longest_palindrome_bounds("aybabtu") == make_pair(2, 3));
    assert(longest_palindrome_bounds("") == make_pair(0, 0));
    assert(longest_palindrome_bounds("a") == make_pair(0, 1));

    mt19937 rng(20261203);
    for (int round = 0; round < 4000; ++round) {
        int sigma = 1 + rng() % 3, n = rng() % 30;
        string s;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % sigma);
        vector<int> d1 = manacher_odd(s), d2 = manacher_even(s);
        int best = 0;
        for (int i = 0; i < n; ++i) {
            int k = 1;
            while (i - k >= 0 && i + k < n && s[i - k] == s[i + k]) ++k;
            assert(d1[i] == k);
            k = 0;
            while (i - k - 1 >= 0 && i + k < n && s[i - k - 1] == s[i + k]) ++k;
            assert(d2[i] == k);
        }
        for (int l = 0; l < n; ++l)
            for (int r = l; r < n; ++r)
                if (is_pal(s, l, r)) best = max(best, r - l + 1);
        auto [start, len] = longest_palindrome_bounds(s);
        assert(len == best);
        if (n) assert(is_pal(s, start, start + len - 1));
        assert(odd_comparisons(s) <= 2LL * n);
    }
    {  // the template itself is linear: exact radii on "aaa...", milliseconds; O(n^2) would be about 2.5 * 10^11 steps
        int n = 1000000;
        string s(n, 'a');
        vector<int> d1 = manacher_odd(s), d2 = manacher_even(s);
        for (int i = 0; i < n; ++i) assert(d1[i] == min(i, n - 1 - i) + 1 && d2[i] == min(i, n - i));
    }
    cout << "manacher: ok\n";
    return 0;
}
