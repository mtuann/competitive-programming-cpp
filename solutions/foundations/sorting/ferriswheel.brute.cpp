// Brute force for CSES 1090 Ferris Wheel: DP over subsets of children.
// dp[mask] = fewest gondolas for the children in mask. Take the lowest child in mask:
// it rides alone or with any partner that fits. O(2^n * n): tiny n only, but obviously correct.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    long long x;
    cin >> n >> x;
    vector<long long> p(n);
    for (auto &w : p) cin >> w;

    vector<int> dp(1 << n, n + 1);
    dp[0] = 0;
    for (int mask = 1; mask < (1 << n); ++mask) {
        int i = __builtin_ctz(mask);
        int rest = mask ^ (1 << i);
        dp[mask] = dp[rest] + 1;  // child i alone
        for (int j = 0; j < n; ++j)
            if ((rest >> j & 1) && p[i] + p[j] <= x) dp[mask] = min(dp[mask], dp[rest ^ (1 << j)] + 1);
    }
    cout << dp[(1 << n) - 1] << '\n';
    return 0;
}
