// Brute force for Codeforces 1295C Obtain The String: dp[j] = the fewest appends that give the first j letters
// of t = min over i < j of dp[i] + 1, when the piece t[i, j) is a subsequence of s (checked by a direct scan).
// O(|t|^2 (|s| + |t|)): only for short strings.
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

bool subsequence(const string &p, const string &s) {
    size_t k = 0;
    for (char c : s)
        if (k < p.size() && p[k] == c) ++k;
    return k == p.size();
}

int main() {
    const int INF = 1000000000;
    int tests;
    cin >> tests;
    while (tests--) {
        string s, t;
        cin >> s >> t;
        int m = (int)t.size();
        vector<int> dp(m + 1, INF);
        dp[0] = 0;
        for (int j = 1; j <= m; ++j)
            for (int i = 0; i < j; ++i)
                if (dp[i] < INF && subsequence(t.substr(i, j - i), s)) dp[j] = min(dp[j], dp[i] + 1);
        cout << (dp[m] == INF ? -1 : dp[m]) << '\n';
    }
    return 0;
}
