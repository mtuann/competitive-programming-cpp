// Template: string basics (letter counter, palindrome check, runs, splitting into words)
// Use when the statement asks about the letters, the symmetry, the blocks or the words of one string.
// Signal: "how many times does each letter occur", "reads the same backwards", "longest block of equal letters", a line of words.
// Assumes: 0-based std::string, positions 0..n-1; count_letters needs every character in first..first+25
//          (first = 'a' or 'A'); a run is stored as (letter, length).
// Exposes: count_letters(s, first), is_palindrome(s), letter_runs(s), split_words(line).
// Complexity: O(n) time each; O(1) extra memory for the first two, O(n) for the lists that the last two return.
// Main trap: cnt[s[i]] instead of cnt[s[i] - 'a'] (index 97 in an array of 26); s.size() - 1 on an empty string.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/string-basics/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/string-basics/palindromereorder/

#include <array>
#include <cctype>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

// cnt[k] = how many characters of s are the k-th letter (k = 0..25, counted from `first`).
array<int, 26> count_letters(const string &s, char first = 'a') {
    array<int, 26> cnt{};  // {} sets all 26 counters to 0
    for (char c : s) ++cnt[c - first];
    return cnt;
}

bool is_palindrome(const string &s) {
    int l = 0, r = (int)s.size() - 1;
    while (l < r) {
        if (s[l] != s[r]) return false;
        ++l;
        --r;
    }
    return true;
}

// "aaabcc" -> (a, 3) (b, 1) (c, 2)
vector<pair<char, int>> letter_runs(const string &s) {
    vector<pair<char, int>> runs;
    for (char c : s) {
        if (!runs.empty() && runs.back().first == c) ++runs.back().second;
        else runs.push_back({c, 1});
    }
    return runs;
}

// The words of a line; spaces, tabs and '\r' separate words, however many there are.
vector<string> split_words(const string &line) {
    vector<string> words;
    string cur;
    for (char c : line) {
        if (isspace((unsigned char)c)) {
            if (!cur.empty()) words.push_back(cur);
            cur.clear();
        } else {
            cur += c;
        }
    }
    if (!cur.empty()) words.push_back(cur);  // the last word has no space after it
    return words;
}

int main() {
    cout << count_letters("banana")[0] << '\n';                                 // 3
    cout << is_palindrome("level") << ' ' << is_palindrome("ab") << '\n';       // 1 0
    for (auto [c, len] : letter_runs("aaabcc")) cout << c << len << ' ';        // a3 b1 c2
    cout << '\n';
    for (const string &w : split_words("  xin   chao ")) cout << '[' << w << ']';  // [xin][chao]
    cout << '\n';
    return 0;
}
