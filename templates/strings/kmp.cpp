// Template: KMP (prefix function + matcher)
// Signal: one exact pattern against one text, or one string where borders / periods matter.
// Assumes: 0-based std::string; pi[i] = length (not index) of the longest proper border of s[0..i];
//          find_matches returns the 0-based start of every occurrence, overlaps included.
// Exposes: prefix_function(s) and find_matches(text, pattern).
// Complexity: O(n) time for prefix_function (at most 2n comparisons), O(n + m) for find_matches;
//             O(m) extra memory for pi.
// Main trap: treating pi[i] as an index, or resetting matched to 0 after a full match (loses overlaps).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/kmp/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/kmp/stringmatching/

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

vector<int> find_matches(const string &text, const string &pattern) {
    vector<int> pos;
    int m = static_cast<int>(pattern.size());
    if (m == 0) {
        for (int i = 0; i <= static_cast<int>(text.size()); ++i) {
            pos.push_back(i);
        }
        return pos;
    }

    vector<int> pi = prefix_function(pattern);
    int matched = 0;
    for (int i = 0; i < static_cast<int>(text.size()); ++i) {
        while (matched > 0 && text[i] != pattern[matched]) {
            matched = pi[matched - 1];
        }
        if (text[i] == pattern[matched]) {
            ++matched;
        }
        if (matched == m) {
            pos.push_back(i - m + 1);
            matched = pi[matched - 1];
        }
    }
    return pos;
}

int main() {
    vector<int> pos = find_matches("ababa", "aba");
    cout << pos.size() << '\n';
    return 0;
}
