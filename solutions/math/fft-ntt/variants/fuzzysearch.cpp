// Problem: 528D - Fuzzy Search
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/528/D
// Limits: 1 <= |T| <= |S| <= 200000, 0 <= k <= 200000, letters A, C, G, T; 3 s, 256 MB.
// Topic: bitset matching (shift-and), the alternative to the NTT solution
// Idea: near[c] is a bitset with bit p set iff some q with S[q] = c lies in [p - k, p + k]
//   (difference array). Position i (0-based) is an occurrence iff near[T[j]][i + j] for every j,
//   so ok = AND over j of (near[T[j]] >> j) has bit i set exactly at the occurrences.
//   |T| shifts of a 200000-bit set: about |S| |T| / 64 = 6.25 * 10^8 word operations.

#include <bitset>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

static constexpr int MAXN = 200000;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, k;
    string s, t;
    cin >> n >> m >> k >> s >> t;

    const string letters = "ACGT";
    vector<bitset<MAXN>> near(4);
    for (int c = 0; c < 4; ++c) {
        vector<int> diff(n + 1, 0);
        for (int q = 0; q < n; ++q)
            if (s[q] == letters[c]) {
                diff[max(0, q - k)]++;
                diff[min(n, q + k + 1)]--;
            }
        for (int p = 0, run = 0; p < n; ++p) {
            run += diff[p];
            if (run > 0) near[c][p] = true;
        }
    }

    bitset<MAXN> ok;
    ok.set();
    for (int j = 0; j < m; ++j) ok &= near[letters.find(t[j])] >> j;

    int answer = 0;
    for (int i = 0; i + m <= n; ++i)
        if (ok[i]) ++answer;
    cout << answer << '\n';
    return 0;
}
