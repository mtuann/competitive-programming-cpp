// Problem: Palindromic characteristics (variant: O(n^2) interval DP)
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/835/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/eertree/palindromiccharacteristics/
// Idea: kv[i][j] = the largest k such that s[i..j] (0-based, inclusive) is a k-palindrome, 0 if it is not a
// palindrome. s[i..j] is a palindrome iff s[i] == s[j] and s[i+1..j-1] is one (or the length is <= 2).
// A palindrome's two halves are mirror images, so they are equal iff the left half is itself a palindrome;
// hence kv[i][j] = kv[i][i + len/2 - 1] + 1 for a palindrome of length len >= 2, and 1 for len = 1.
// Rows are filled for i = n-1 down to 0 and j = i..n-1, so both cells read are already known.
// A k-palindrome is a j-palindrome for every j <= k: count cnt[kv] and take suffix sums.
// O(n^2) time, n^2 bytes of memory (25 MB at n = 5000).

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
    vector<unsigned char> kv(static_cast<size_t>(n) * n, 0);
    auto at = [&](int i, int j) -> unsigned char & { return kv[static_cast<size_t>(i) * n + j]; };
    vector<long long> cnt(n + 2, 0);
    for (int i = n - 1; i >= 0; --i) {
        for (int j = i; j < n; ++j) {
            int len = j - i + 1;
            bool pal = s[i] == s[j] && (len <= 2 || at(i + 1, j - 1) > 0);
            if (!pal) continue;
            unsigned char k = len == 1 ? 1 : static_cast<unsigned char>(at(i, i + len / 2 - 1) + 1);
            at(i, j) = k;
            cnt[k]++;
        }
    }
    for (int k = n; k >= 1; --k) cnt[k] += cnt[k + 1];
    for (int k = 1; k <= n; ++k) cout << cnt[k] << (k == n ? '\n' : ' ');
    return 0;
}
