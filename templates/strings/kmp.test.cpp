// Stress test: prefix_function and find_matches vs the definitions on random small strings.
#define main template_demo_main
#include "kmp.cpp"
#undef main

#include <cassert>
#include <random>

// Longest proper border of s[0..i], straight from the definition.
vector<int> brute_pi(const string &s) {
    int n = (int)s.size();
    vector<int> pi(n, 0);
    for (int i = 0; i < n; ++i)
        for (int k = i; k >= 1; --k)
            if (s.compare(0, k, s, i - k + 1, k) == 0) { pi[i] = k; break; }
    return pi;
}

vector<int> brute_matches(const string &t, const string &p) {
    vector<int> pos;
    for (int i = 0; i + (int)p.size() <= (int)t.size(); ++i)
        if (t.compare(i, p.size(), p) == 0) pos.push_back(i);
    return pos;
}

// Character comparisons of the build loop, to check the 2n bound.
long long count_comparisons(const string &s) {
    int n = (int)s.size();
    vector<int> pi(n, 0);
    long long c = 0;
    for (int i = 1; i < n; ++i) {
        int j = pi[i - 1];
        while (true) {
            ++c;
            if (s[i] == s[j]) { ++j; break; }
            if (j == 0) break;
            j = pi[j - 1];
        }
        pi[i] = j;
    }
    return c;
}

int main() {
    // The worked examples of the topic page.
    assert(prefix_function("ababaca") == vector<int>({0, 0, 1, 2, 3, 0, 1}));
    assert(find_matches("abababcababab", "abab") == vector<int>({0, 2, 7, 9}));
    assert(find_matches("ababa", "aba") == vector<int>({0, 2}));
    assert(find_matches("aaab", "aab") == vector<int>({1}));
    assert(find_matches("saippuakauppias", "pp").size() == 2);
    // Edge cases: empty string, one character, pattern longer than text, empty pattern.
    assert(prefix_function("").empty());
    assert(prefix_function("a") == vector<int>({0}));
    assert(find_matches("ab", "abc").empty());
    assert(find_matches("ab", "") == vector<int>({0, 1, 2}));
    assert(prefix_function(string(10, 'a')) == vector<int>({0, 1, 2, 3, 4, 5, 6, 7, 8, 9}));

    mt19937 rng(20261202);
    for (int round = 0; round < 3000; ++round) {
        int sigma = 1 + rng() % 3;
        auto word = [&](int len) {
            string w;
            for (int i = 0; i < len; ++i) w += char('a' + rng() % sigma);
            return w;
        };
        string s = word(rng() % 25);
        assert(prefix_function(s) == brute_pi(s));
        assert(count_comparisons(s) <= 2LL * (long long)s.size());
        string t = word(rng() % 30), p = word(1 + rng() % 5);
        assert(find_matches(t, p) == brute_matches(t, p));
    }
    cout << "kmp: ok\n";
    return 0;
}
