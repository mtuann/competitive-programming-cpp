// Problem: String Matching (variant: Z-function on pattern + '#' + text)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1753
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/z-function/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/kmp/stringmatching/
// Idea: z[i] = length of the longest common prefix of u = pattern + '#' + text and its suffix starting at i
// (0-based). The separator '#' is not a letter, so z[i] <= m, and the pattern occurs at text position
// i - m - 1 exactly when z[i] == m. O(n + m) time, 4 bytes per character of u.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text, pattern;
    cin >> text >> pattern;
    int m = static_cast<int>(pattern.size());
    string u = pattern + '#' + text;
    int len = static_cast<int>(u.size());
    vector<int> z(len, 0);
    long long count = 0;
    for (int i = 1, l = 0, r = 0; i < len; ++i) {  // [l, r) is the rightmost window matching a prefix
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < len && u[z[i]] == u[i + z[i]]) ++z[i];
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
        if (i > m && z[i] == m) ++count;
    }
    cout << count << '\n';
    return 0;
}
