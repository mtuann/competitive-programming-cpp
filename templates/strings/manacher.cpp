// Template: Manacher (odd and even palindrome radii)
// Signal: one static string; "longest palindromic substring", "count palindromic substrings",
//         "longest palindrome ending / centered at each position", "is s[l, r] a palindrome" for many queries.
// Assumes: 0-based std::string; d1[i] = number of odd palindromes centered at i (the radius counted
//          with the center: s[i - d1[i] + 1 .. i + d1[i] - 1] is the longest, length 2 d1[i] - 1);
//          d2[i] = number of even palindromes centered between i - 1 and i (s[i - d2[i] .. i + d2[i] - 1],
//          length 2 d2[i]); [l, r] is the inclusive box of the rightmost palindrome found so far.
// Exposes: manacher_odd(s), manacher_even(s), longest_palindrome_bounds(s) -> {start, length}
//          (the first longest one; {0, 0} for the empty string).
// Complexity: O(n) time, at most 2n character comparisons per pass; O(n) extra memory (two int arrays).
// Main trap: copying d1[mirror] without the min(..., r - i + 1) cap, and mixing the bounds of the
//            odd and even forms (off by one in mirror = l + r - i + 1 or in the start i - d2[i]).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/palindromes/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/palindromes/longestpalindrome/

#include <algorithm>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

using namespace std;

vector<int> manacher_odd(const string& s) {
    int n = static_cast<int>(s.size());
    vector<int> d1(n, 0);
    int l = 0, r = -1;
    for (int i = 0; i < n; ++i) {
        int k = 1;
        if (i <= r) {
            int mirror = l + r - i;
            k = min(d1[mirror], r - i + 1);
        }
        while (i - k >= 0 && i + k < n && s[i - k] == s[i + k]) {
            ++k;
        }
        d1[i] = k;
        if (i + k - 1 > r) {
            l = i - k + 1;
            r = i + k - 1;
        }
    }
    return d1;
}

vector<int> manacher_even(const string& s) {
    int n = static_cast<int>(s.size());
    vector<int> d2(n, 0);
    int l = 0, r = -1;
    for (int i = 0; i < n; ++i) {
        int k = 0;
        if (i <= r) {
            int mirror = l + r - i + 1;
            k = min(d2[mirror], r - i + 1);
        }
        while (i - k - 1 >= 0 && i + k < n && s[i - k - 1] == s[i + k]) {
            ++k;
        }
        d2[i] = k;
        if (i + k - 1 > r) {
            l = i - k;
            r = i + k - 1;
        }
    }
    return d2;
}

pair<int, int> longest_palindrome_bounds(const string& s) {
    int n = static_cast<int>(s.size());
    if (n == 0) {
        return {0, 0};
    }

    vector<int> d1 = manacher_odd(s);
    vector<int> d2 = manacher_even(s);

    int best_l = 0;
    int best_len = 1;

    for (int i = 0; i < n; ++i) {
        int odd_len = 2 * d1[i] - 1;
        int odd_l = i - d1[i] + 1;
        if (odd_len > best_len) {
            best_len = odd_len;
            best_l = odd_l;
        }

        int even_len = 2 * d2[i];
        int even_l = i - d2[i];
        if (even_len > best_len) {
            best_len = even_len;
            best_l = even_l;
        }
    }

    return {best_l, best_len};
}

int main() {
    string s = "abacaba";
    auto [l, len] = longest_palindrome_bounds(s);
    cout << s.substr(l, len) << '\n';
    return 0;
}
