// Problem: String Matching
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1753
// Topic: KMP, prefix function, exact pattern matching
// Idea: build the prefix function of the pattern, then scan the text while
// following border links on mismatch. After a full match, continue from
// pi[m - 1] so overlapping matches are counted too.
// Convention: 0-based std::string, like templates/strings/kmp.cpp.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> prefix_function(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> pi(n, 0);
    for (int i = 1; i < n; ++i) {
        int j = pi[i - 1];
        while (j > 0 && s[i] != s[j]) j = pi[j - 1];
        if (s[i] == s[j]) ++j;
        pi[i] = j;
    }
    return pi;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string text, pattern;
    cin >> text >> pattern;

    vector<int> pi = prefix_function(pattern);
    int m = static_cast<int>(pattern.size());
    int matched = 0;
    long long count = 0;
    for (char c : text) {
        while (matched > 0 && c != pattern[matched]) matched = pi[matched - 1];
        if (c == pattern[matched]) ++matched;
        if (matched == m) {
            ++count;
            matched = pi[matched - 1];
        }
    }

    cout << count << '\n';
    return 0;
}
