// Problem: Finding Periods
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1733
// Topic: prefix function (KMP), borders and periods
// Idea: p is a period iff s has a border of length n - p. The borders are pi[n-1],
// pi[pi[n-1]-1], ..., 0 in decreasing order, so the periods n - b come out increasing;
// the empty border gives the period n.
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

    string s;
    cin >> s;
    int n = static_cast<int>(s.size());
    vector<int> pi = prefix_function(s);

    string out;
    for (int b = pi[n - 1]; b > 0; b = pi[b - 1]) out += to_string(n - b) + ' ';
    out += to_string(n) + '\n';
    cout << out;
    return 0;
}
