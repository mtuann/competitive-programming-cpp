// CSES 1755 Palindrome Reorder: reorder the letters of a string (A-Z, n <= 10^6) into a palindrome,
//       or print NO SOLUTION.
// Idea: in a palindrome the letters at i and n - 1 - i are equal, so they come in pairs; only the middle
//       position of an odd n has no partner. A palindrome exists exactly when at most one letter has an odd
//       count. Put every pair at the two ends l and r, moving inwards; the odd letter goes in the middle.
// Complexity: O(n) time, O(n) memory (two strings of n bytes).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/string-basics/
#include <iostream>
#include <string>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    cin >> s;
    int n = (int)s.size();

    int cnt[26] = {};  // all zero
    for (char c : s) ++cnt[c - 'A'];

    int odd = 0;
    for (int k = 0; k < 26; ++k)
        if (cnt[k] % 2 == 1) ++odd;
    if (odd > 1) {
        cout << "NO SOLUTION\n";
        return 0;
    }

    string ans(n, '?');
    int l = 0, r = n - 1;
    for (int k = 0; k < 26; ++k) {
        char c = char('A' + k);
        for (int p = 0; p < cnt[k] / 2; ++p) {
            ans[l] = c;
            ans[r] = c;
            ++l;
            --r;
        }
        if (cnt[k] % 2 == 1) ans[n / 2] = c;
    }
    cout << ans << '\n';
    return 0;
}
