// Codeforces 713C - Sonya and Problem Without a Legend: one operation adds or subtracts 1 from one
// element (values may become 0 or negative). Minimum operations to make a[1..n] strictly increasing.
// Assumes: a[1..n] read directly (1-based); n <= 3000, 1 <= a_i <= 1e9.
// Rewrite 1: c strictly increasing integers  <=>  b_i = c_i - i non-decreasing, and
//            |c_i - a_i| = |b_i - (a_i - i)|. So fit a non-decreasing b to the shifted values a_i - i.
// Rewrite 2: some optimal b takes only values that occur among the shifted values (the cost of a block
//            of equal b's is linear between two consecutive shifted values), so b_i ranges over the
//            sorted distinct shifted values v_1 < ... < v_m.
// DP: dp[k] = least cost of the processed prefix with its last b equal to v_k;
//     new dp[k] = min(dp[1..k]) + |shifted_i - v_k|  (a running prefix minimum).
// Complexity: O(n^2) time, O(n) memory. The cost exceeds 32 bits (1e9 three times, then 1 three
// times costs 3000000006), so long long.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/thinking/reformulation/
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> b(n + 1);
    for (int i = 1; i <= n; ++i) {
        long long a;
        cin >> a;
        b[i] = a - i;  // rewrite 1: strictly increasing c  ->  non-decreasing b
    }

    vector<long long> v(b.begin() + 1, b.end());  // rewrite 2: candidate values
    sort(v.begin(), v.end());
    v.erase(unique(v.begin(), v.end()), v.end());
    int m = (int)v.size();

    vector<long long> dp(m);
    for (int k = 0; k < m; ++k) dp[k] = llabs(b[1] - v[k]);
    for (int i = 2; i <= n; ++i) {
        long long best = LLONG_MAX;  // min(dp[0..k]) of the previous row
        for (int k = 0; k < m; ++k) {
            best = min(best, dp[k]);
            dp[k] = best + llabs(b[i] - v[k]);
        }
    }

    cout << *min_element(dp.begin(), dp.end()) << '\n';
    return 0;
}
