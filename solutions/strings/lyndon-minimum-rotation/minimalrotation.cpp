// Problem: Minimal Rotation
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1110
// Topic: minimal cyclic rotation by Duval's algorithm on s + s
// Task: print the lexicographically smallest rotation of s; 1 <= n <= 10^6, letters a-z, 1 s.
// Idea: run Duval on s + s (indices mod n, no copy); the smallest rotation starts at the start of the
//       last block of equal Lyndon factors that begins before n (min_rotation of templates/strings/lyndon.cpp).
// Convention: 0-based std::string.

#include <cstdio>
#include <iostream>
#include <string>

using namespace std;

int min_rotation(const string &s) {
    int n = static_cast<int>(s.size());
    int i = 0, ans = 0;
    while (i < n) {
        ans = i;
        int j = i + 1, k = i;
        while (j < 2 * n && s[k % n] <= s[j % n]) {
            if (s[k % n] < s[j % n]) k = i;
            else ++k;
            ++j;
        }
        while (i <= k) i += j - k;
    }
    return ans;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    int r = min_rotation(s);
    string out = s.substr(r) + s.substr(0, r) + '\n';
    fwrite(out.data(), 1, out.size(), stdout);
    return 0;
}
