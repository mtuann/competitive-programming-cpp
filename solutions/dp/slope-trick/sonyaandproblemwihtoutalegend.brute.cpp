// Brute force for Codeforces 713C: c strictly increasing <=> b_i = c_i - i non-decreasing. Some optimal b uses only
// values a_j - j (the cost is piecewise linear in each b_i with breakpoints there), so DP over the sorted distinct
// values with prefix minima: dp[i][v] = least cost of the prefix with b_i = v. O(n^2).
#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; ++i) cin >> a[i], a[i] -= i;
    vector<long long> vals = a;
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int V = (int)vals.size();
    vector<long long> dp(V);
    for (int v = 0; v < V; ++v) dp[v] = llabs(a[0] - vals[v]);
    for (int i = 1; i < n; ++i) {
        long long best = LLONG_MAX;
        for (int v = 0; v < V; ++v) {
            best = min(best, dp[v]);
            dp[v] = best + llabs(a[i] - vals[v]);
        }
    }
    cout << *min_element(dp.begin(), dp.end()) << '\n';
    return 0;
}
