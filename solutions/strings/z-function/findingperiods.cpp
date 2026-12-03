// Problem: Finding Periods
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1733
// Topic: Z-function, string periodicity
// Idea: p is a period iff the suffix s[p, n) equals the prefix s[0, n - p), that is
// p + z[p] == n (the last repetition may be partial). p = n is always a period.
// Convention: 0-based std::string, like templates/strings/z-function.cpp.

#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<int> z_function(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> z(n, 0);
    int l = 0, r = 0;
    for (int i = 1; i < n; ++i) {
        if (i < r) z[i] = min(r - i, z[i - l]);
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
        if (i + z[i] > r) {
            l = i;
            r = i + z[i];
        }
    }
    return z;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    cin >> s;
    int n = static_cast<int>(s.size());
    vector<int> z = z_function(s);

    for (int p = 1; p < n; ++p)
        if (p + z[p] == n) cout << p << ' ';
    cout << n << '\n';
    return 0;
}
