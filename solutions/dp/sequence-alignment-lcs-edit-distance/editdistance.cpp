// Problem: Edit Distance
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1639
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/dp/sequence-alignment-lcs-edit-distance/editdistance/
// Convention: 0-based std::string a, b; dp over prefix lengths 0..n and 0..m, two rows (as edit_distance in
//   templates/dp/edit-distance.cpp).

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string a, b;
    if (!(cin >> a >> b)) return 0;
    int n = a.size(), m = b.size();
    // prev = row i - 1, cur = row i of dp[i][j] = edit distance of a[0..i) and b[0..j).
    vector<int> prev(m + 1), cur(m + 1);
    for (int j = 0; j <= m; ++j) prev[j] = j;
    for (int i = 1; i <= n; ++i) {
        cur[0] = i;
        for (int j = 1; j <= m; ++j)
            cur[j] = min({prev[j - 1] + (a[i - 1] != b[j - 1]), prev[j] + 1, cur[j - 1] + 1});
        swap(prev, cur);
    }
    cout << prev[m] << '\n';
    return 0;
}
