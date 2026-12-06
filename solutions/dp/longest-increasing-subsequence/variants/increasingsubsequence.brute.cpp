// Brute force for CSES 1145 Increasing Subsequence: the O(n^2) recurrence
// dp[i] = 1 + max{dp[j] : j < i, x[j] < x[i]}. Too slow for n = 2e5, but it uses no tails array and
// no binary search, so it checks exactly the part of the solution that is easy to get wrong.
#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> x(n);
    for (auto &v : x) cin >> v;
    vector<int> dp(n, 1);
    int best = 0;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < i; ++j)
            if (x[j] < x[i]) dp[i] = max(dp[i], dp[j] + 1);
        best = max(best, dp[i]);
    }
    cout << best << '\n';
    return 0;
}
