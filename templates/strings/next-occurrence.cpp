// Template: next-occurrence table (subsequence queries on one fixed string)
// Use when many strings t are tested against one string s: "is t a subsequence of s?".
// Signal: "delete some letters of s without changing the order of the rest", one s, many or long t.
// Assumes: 0-based std::string over 'a'..'z'; nxt[i][c] = the smallest j >= i with s[j] == 'a' + c, or n when there is none
//          (i = 0..n, so the half-open suffix s[i, n) is searched; row n is all n).
// Exposes: NextOccurrence(s); nxt[i][c]; matched(t) = how many letters of t the greedy walk finds; is_subsequence(t).
// Complexity: O(26 n) time and 104 (n + 1) bytes to build (10.4 MB for n = 1e5), O(|t|) per query.
// Main trap: after using position j continue at j + 1, not at j (one letter of s would be used twice).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/string-basics/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/string-basics/obtainthestring/

#include <array>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

struct NextOccurrence {
    int n;
    vector<array<int, 26>> nxt;  // nxt[0..n]

    explicit NextOccurrence(const string &s) : n((int)s.size()), nxt(n + 1) {
        nxt[n].fill(n);  // nothing to the right of the end
        for (int i = n - 1; i >= 0; --i) {
            nxt[i] = nxt[i + 1];
            nxt[i][s[i] - 'a'] = i;
        }
    }

    // Greedy walk: take the earliest possible position for every letter of t.
    int matched(const string &t) const {
        int pos = 0, count = 0;
        for (char c : t) {
            int j = nxt[pos][c - 'a'];
            if (j == n) break;
            pos = j + 1;
            ++count;
        }
        return count;
    }

    bool is_subsequence(const string &t) const { return matched(t) == (int)t.size(); }
};

int main() {
    NextOccurrence table("abcab");
    cout << table.is_subsequence("acb") << ' ' << table.is_subsequence("cc") << '\n';  // 1 0
    return 0;
}
