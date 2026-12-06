// Brute force for Luogu P6240 (0/1 knapsack on a range): for each query, run the knapsack over items
// l..r from an empty row. O(m * n * T); small tests only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, m;
    cin >> n >> m;
    vector<long long> h(n + 1), w(n + 1);
    for (int i = 1; i <= n; ++i) cin >> h[i];
    for (int i = 1; i <= n; ++i) cin >> w[i];
    for (int j = 0; j < m; ++j) {
        int l, r, t;
        cin >> l >> r >> t;
        vector<long long> dp(t + 1, 0);
        for (int i = l; i <= r; ++i)
            for (int c = t; c >= h[i]; --c) dp[c] = max(dp[c], dp[c - h[i]] + w[i]);
        cout << dp[t] << '\n';
    }
    return 0;
}
