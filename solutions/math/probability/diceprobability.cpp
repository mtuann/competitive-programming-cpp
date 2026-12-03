// Problem: Dice Probability
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1725
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/probability/diceprobability/
// Idea: dp[s] = probability that the sum of the throws so far is s (indexed by the sum itself, 0..6n);
//       each throw moves dp[s] / 6 to s + 1 .. s + 6. Answer = dp[a] + ... + dp[b], printed with 6 decimals.

#include <iomanip>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, a, b;
    cin >> n >> a >> b;

    vector<long double> dp(1, 1.0L);  // no throws yet: sum 0 with probability 1
    for (int t = 0; t < n; ++t) {
        vector<long double> nxt(dp.size() + 6, 0.0L);
        for (int s = 0; s < (int)dp.size(); ++s)
            for (int f = 1; f <= 6; ++f) nxt[s + f] += dp[s] / 6;
        dp.swap(nxt);
    }

    long double ans = 0;
    for (int s = a; s <= b; ++s) ans += dp[s];  // 1 <= a <= b <= 6n = dp.size() - 1
    cout << fixed << setprecision(6) << ans << '\n';
    return 0;
}
