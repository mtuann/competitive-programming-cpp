// Stress test: count_letters, is_palindrome, letter_runs, split_words vs direct definitions.
#define main template_demo_main
#include "string-basics.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <sstream>

int main() {
    // Edge cases: the empty string, one letter, only spaces, '\r' at the end of a Windows line.
    assert(is_palindrome("") && is_palindrome("x") && is_palindrome("aa") && !is_palindrome("ab"));
    assert(letter_runs("").empty());
    assert(count_letters("")[0] == 0);
    assert(split_words("").empty() && split_words("   ").empty());
    assert((split_words("a b\r") == vector<string>{"a", "b"}));
    // Numbers printed on the topic page.
    {
        array<int, 26> c = count_letters("AAAACACBA", 'A');
        assert(c[0] == 6 && c[1] == 1 && c[2] == 2);
        assert(is_palindrome("AACABACAA"));
        assert((letter_runs("ATTCGGGA") == vector<pair<char, int>>{{'A', 1}, {'T', 2}, {'C', 1}, {'G', 3}, {'A', 1}}));
    }
    mt19937 rng(20261227);
    for (int round = 0; round < 3000; ++round) {
        int n = rng() % 12;
        string s, line;
        for (int i = 0; i < n; ++i) s += char('a' + rng() % 3);
        array<int, 26> cnt = count_letters(s);
        for (int k = 0; k < 26; ++k) assert(cnt[k] == count(s.begin(), s.end(), char('a' + k)));
        assert(is_palindrome(s) == (s == string(s.rbegin(), s.rend())));
        string back;
        vector<pair<char, int>> runs = letter_runs(s);
        for (size_t i = 0; i < runs.size(); ++i) {
            assert(runs[i].second >= 1);
            if (i > 0) assert(runs[i].first != runs[i - 1].first);  // two neighboring runs differ
            back += string(runs[i].second, runs[i].first);
        }
        assert(back == s);
        for (int i = 0; i < n; ++i) line += " \tab"[rng() % 4];
        stringstream ss(line);
        vector<string> expect;
        for (string w; ss >> w;) expect.push_back(w);
        assert(split_words(line) == expect);
    }
    cout << "string-basics: ok\n";
    return 0;
}
