// Problem: String Functions
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2107
// Topic: Z-function, prefix function
// Idea: compute the Z array with the furthest half-open box [l, r), and the prefix function with
// the border chain (both exactly as in templates/strings/z-function.cpp and kmp.cpp).
// Convention: 0-based std::string; z[0] = 0 and pi[0] = 0, as the statement asks.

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

void print(const vector<int> &a) {
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    cin >> s;
    print(z_function(s));
    print(prefix_function(s));
    return 0;
}
