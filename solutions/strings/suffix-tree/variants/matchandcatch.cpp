// Problem: Match & Catch (variant: O(|s1| * |s2|) LCP DP)
// Judge: Codeforces 427D
// Source URL: https://codeforces.com/problemset/problem/427/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/suffix-tree/matchandcatch/
// Idea (0-based): lcp(x, y) of two suffixes by the DP lcp[i][j] = (x[i] == y[j]) ? lcp[i+1][j+1] + 1 : 0,
// filled from the back with one rolling row. rep1[i] = max over i' != i of lcp(s1[i..], s1[i'..]): the
// substring s1[i, i + L) is unique in s1 iff L > rep1[i]; rep2[j] likewise for s2. The string starting at
// i in s1 and at j in s2 with length L is common iff L <= lcp(s1[i..], s2[j..]), so the shortest unique
// common string for the pair (i, j) has length max(rep1[i], rep2[j]) + 1 when that is <= the cross LCP.
// Three O(n^2) passes (about 7.5e7 steps at 5000), O(n) memory.

#include <algorithm>
#include <climits>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// rep[i] = longest common prefix of suffix i with any other suffix of the same string
vector<int> repeat_lengths(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> rep(n, 0), row(n + 1, 0), nxt(n + 1, 0);  // row = lcp[i + 1][*], nxt = lcp[i][*]
    for (int i = n - 1; i >= 0; --i) {
        for (int j = n - 1; j >= 0; --j) {
            nxt[j] = (s[i] == s[j]) ? row[j + 1] + 1 : 0;
            if (j != i) rep[i] = max(rep[i], nxt[j]);
        }
        nxt[n] = 0;
        swap(row, nxt);
    }
    return rep;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string a, b;
    cin >> a >> b;
    int n = static_cast<int>(a.size()), m = static_cast<int>(b.size());
    vector<int> rep1 = repeat_lengths(a), rep2 = repeat_lengths(b);
    vector<int> row(m + 1, 0), nxt(m + 1, 0);  // row = lcp(a[i + 1..], b[*..]), nxt = lcp(a[i..], b[*..])
    int best = INT_MAX;
    for (int i = n - 1; i >= 0; --i) {
        for (int j = m - 1; j >= 0; --j) {
            nxt[j] = (a[i] == b[j]) ? row[j + 1] + 1 : 0;
            int need = max(rep1[i], rep2[j]) + 1;
            if (need <= nxt[j]) best = min(best, need);
        }
        nxt[m] = 0;
        swap(row, nxt);
    }
    cout << (best == INT_MAX ? -1 : best) << '\n';
    return 0;
}
