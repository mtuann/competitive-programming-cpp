// Template: longest common subsequence (LCS) with reconstruction of one LCS.
// Signal: keep the longest sequence of characters that appears, in order but not necessarily contiguous,
//   in both strings; or "fewest deletions / insertions only" (n + m - 2 * LCS).
// State: dp[i][j] = LCS length of the prefixes a[0..i) and b[0..j) (lengths i and j).
// Recurrence: dp[i][j] = dp[i-1][j-1] + 1 if a[i-1] == b[j-1], else max(dp[i-1][j], dp[i][j-1]);
//   dp[i][0] = dp[0][j] = 0.
// Assumes: 0-based std::string a (length n) and b (length m); the table is dp[0..n][0..m] over prefix lengths.
// Exposes: lcs_length(a, b) -> the length with two rows; lcs_string(a, b) -> one LCS (full table + walk back).
// Complexity: O(nm) time; lcs_length O(m) memory, lcs_string O(nm) memory (4(n + 1)(m + 1) bytes).
//   For one LCS in O(n + m) memory use hirschberg-lcs.cpp.
// Main trap: on a match, take the diagonal; never max(diagonal + 1, up, left) with a[i] != b[j].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/sequence-alignment-lcs-edit-distance/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sequence-alignment-lcs-edit-distance/lcs/

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int lcs_length(const string &a, const string &b) {
    int n = a.size(), m = b.size();
    vector<int> prev(m + 1, 0), cur(m + 1, 0);
    for (int i = 1; i <= n; ++i) {
        for (int j = 1; j <= m; ++j)
            cur[j] = a[i - 1] == b[j - 1] ? prev[j - 1] + 1 : max(prev[j], cur[j - 1]);
        swap(prev, cur);
    }
    return prev[m];
}

string lcs_string(const string &a, const string &b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            dp[i][j] = a[i - 1] == b[j - 1] ? dp[i - 1][j - 1] + 1 : max(dp[i - 1][j], dp[i][j - 1]);
    string res;
    for (int i = n, j = m; i > 0 && j > 0;) {  // walk back from the corner
        if (a[i - 1] == b[j - 1]) res += a[i - 1], --i, --j;
        else if (dp[i - 1][j] >= dp[i][j - 1]) --i;
        else --j;
    }
    reverse(res.begin(), res.end());
    return res;
}

int main() {
    string a = "ABCBDA", b = "BDCAB";
    cout << lcs_length(a, b) << ' ' << lcs_string(a, b) << '\n';  // 3 BCB
    return 0;
}
