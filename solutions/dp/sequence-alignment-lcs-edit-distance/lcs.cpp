// Problem: LCS (Educational DP Contest F)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/dp/tasks/dp_f
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sequence-alignment-lcs-edit-distance/lcs/
// Convention: 0-based std::string s, t; dp[0..n][0..m] over prefix lengths, full table + walk back
//   (as lcs_string in templates/dp/lcs-with-path.cpp). Any longest common subsequence is accepted.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s, t;
    if (!(cin >> s >> t)) return 0;
    int n = s.size(), m = t.size();
    // dp[i][j] = LCS length of s[0..i) and t[0..j); 3001 x 3001 ints = 36 MB.
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            dp[i][j] = s[i - 1] == t[j - 1] ? dp[i - 1][j - 1] + 1 : max(dp[i - 1][j], dp[i][j - 1]);
    string res;
    for (int i = n, j = m; i > 0 && j > 0;) {
        if (s[i - 1] == t[j - 1]) res += s[i - 1], --i, --j;
        else if (dp[i - 1][j] >= dp[i][j - 1]) --i;
        else --j;
    }
    reverse(res.begin(), res.end());
    cout << res << '\n';
    return 0;
}
