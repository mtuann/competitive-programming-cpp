// Template: edit distance (Levenshtein): fewest insertions, deletions and replacements turning a into b.
// Signal: two sequences, an answer built from their prefixes, and each step looks only at the last
//   character of each prefix (keep / replace it, delete it from a, insert it from b).
// State: dp[i][j] = edit distance between the prefixes a[0..i) and b[0..j) (lengths i and j).
// Recurrence: dp[i][j] = min(dp[i-1][j-1] + (a[i-1] != b[j-1]), dp[i-1][j] + 1, dp[i][j-1] + 1);
//   dp[i][0] = i, dp[0][j] = j.
// Assumes: 0-based std::string a (length n) and b (length m); the table is dp[0..n][0..m] over prefix lengths.
// Exposes: edit_table(a, b) -> the full (n + 1) x (m + 1) table (needed for edit_script);
//   edit_distance(a, b) -> the distance with two rows of m + 1 ints;
//   edit_script(a, b, dp) -> one optimal list of operations, walking back from dp[n][m].
// Complexity: O(nm) time; edit_table O(nm) memory (4(n + 1)(m + 1) bytes), edit_distance O(m) memory.
// Main trap: off-by-one between prefix length i and character a[i - 1]; forgetting the base row and column.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/sequence-alignment-lcs-edit-distance/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sequence-alignment-lcs-edit-distance/editdistance/

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

vector<vector<int>> edit_table(const string &a, const string &b) {
    int n = a.size(), m = b.size();
    vector<vector<int>> dp(n + 1, vector<int>(m + 1));
    for (int i = 0; i <= n; ++i) dp[i][0] = i;  // delete all of a[0..i)
    for (int j = 0; j <= m; ++j) dp[0][j] = j;  // insert all of b[0..j)
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= m; ++j)
            dp[i][j] = min({dp[i - 1][j - 1] + (a[i - 1] != b[j - 1]),  // keep or replace
                            dp[i - 1][j] + 1,                           // delete a[i-1]
                            dp[i][j - 1] + 1});                         // insert b[j-1]
    return dp;
}

int edit_distance(const string &a, const string &b) {
    int n = a.size(), m = b.size();
    vector<int> prev(m + 1), cur(m + 1);  // rows i - 1 and i
    for (int j = 0; j <= m; ++j) prev[j] = j;
    for (int i = 1; i <= n; ++i) {
        cur[0] = i;
        for (int j = 1; j <= m; ++j)
            cur[j] = min({prev[j - 1] + (a[i - 1] != b[j - 1]), prev[j] + 1, cur[j - 1] + 1});
        swap(prev, cur);
    }
    return prev[m];
}

vector<string> edit_script(const string &a, const string &b, const vector<vector<int>> &dp) {
    vector<string> ops;
    int i = a.size(), j = b.size();
    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && dp[i][j] == dp[i - 1][j - 1] + (a[i - 1] != b[j - 1])) {
            if (a[i - 1] != b[j - 1]) ops.push_back(string("replace ") + a[i - 1] + " by " + b[j - 1]);
            --i, --j;
        } else if (i > 0 && dp[i][j] == dp[i - 1][j] + 1) {
            ops.push_back(string("delete ") + a[i - 1]);
            --i;
        } else {
            ops.push_back(string("insert ") + b[j - 1]);
            --j;
        }
    }
    reverse(ops.begin(), ops.end());
    return ops;
}

int main() {
    string a = "LOVE", b = "MOVIE";
    vector<vector<int>> dp = edit_table(a, b);
    cout << dp[a.size()][b.size()] << ' ' << edit_distance(a, b) << '\n';  // 2 2
    for (const string &op : edit_script(a, b, dp)) cout << op << '\n';     // replace L by M, insert I
    return 0;
}
