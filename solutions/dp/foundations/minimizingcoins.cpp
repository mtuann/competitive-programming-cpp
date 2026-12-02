// CSES 1634 Minimizing Coins: n coin values (each usable any number of times); print the fewest coins
// whose values add up to exactly x, or -1 if no such set exists. Limits: n <= 100, x <= 10^6, c_i <= 10^6.
// State: dp[s] = fewest coins with total exactly s (INF if impossible). The last coin of an optimal
// set for s is some c, and the other coins form an optimal set for s - c, so
//   dp[0] = 0,  dp[s] = 1 + min over c <= s of dp[s - c].
// Order: s = 1, 2, ..., x (every dp[s - c] is final before dp[s] reads it). Bottom-up, because a
// top-down recursion would go 10^6 calls deep.
// Complexity: O(n * x) = 10^8 simple steps, O(x) memory.
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/dp/foundations/
#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, x;
    cin >> n >> x;
    vector<int> c(n);
    for (int &v : c) cin >> v;

    const int INF = 1000000000;
    vector<int> dp(x + 1, INF);
    dp[0] = 0;
    for (int s = 1; s <= x; ++s)
        for (int v : c)
            if (v <= s && dp[s - v] + 1 < dp[s]) dp[s] = dp[s - v] + 1;

    cout << (dp[x] == INF ? -1 : dp[x]) << '\n';
    return 0;
}
