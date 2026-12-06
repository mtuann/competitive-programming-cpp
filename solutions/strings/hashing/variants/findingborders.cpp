// Problem: Finding Borders (variant: prefix function, exact)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1732
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/kmp/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/hashing/findingborders/
// Idea: pi[i] = length of the longest proper border of s[0..i] (0-based). The borders of s are exactly
// pi[n-1], pi[pi[n-1] - 1], ... down to 0: a border of a border is a border, and the longest border
// shorter than b is the longest border of the prefix of length b. Collect the chain, print it reversed
// (increasing). O(n) time, no hashing, so no collision risk.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    int n = static_cast<int>(s.size());
    vector<int> pi(n, 0);
    for (int i = 1; i < n; ++i) {
        int k = pi[i - 1];
        while (k > 0 && s[i] != s[k]) k = pi[k - 1];
        if (s[i] == s[k]) ++k;
        pi[i] = k;
    }
    vector<int> borders;
    for (int b = pi[n - 1]; b > 0; b = pi[b - 1]) borders.push_back(b);
    string out;
    for (int i = static_cast<int>(borders.size()) - 1; i >= 0; --i) {
        out += to_string(borders[i]);
        out += ' ';
    }
    out += '\n';
    cout << out;
    return 0;
}
