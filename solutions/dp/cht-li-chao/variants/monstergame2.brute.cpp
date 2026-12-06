// Brute force for CSES Monster Game II (same as monstergame1.brute.cpp): the O(n^2) DP over "the previous monster killed" (or the start),
// no lines and no hull. dp[i] = min over j < i (j = 0: skill x, time 0) of dp[j] + skill_j * s_i.
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    long long x;
    if (!(cin >> n >> x)) return 0;
    vector<long long> s(n + 1), f(n + 1), dp(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> s[i];
    for (int i = 1; i <= n; ++i) cin >> f[i];
    f[0] = x;
    for (int i = 1; i <= n; ++i) {
        dp[i] = LLONG_MAX;
        for (int j = 0; j < i; ++j) dp[i] = min(dp[i], dp[j] + f[j] * s[i]);
    }
    cout << dp[n] << '\n';
    return 0;
}
