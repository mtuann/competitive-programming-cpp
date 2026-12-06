// Brute force for Codeforces 802A3 Heidi and Library (hard): a DP over every possible library content (a bitmask
// of the books, n <= 12). Before day i Heidi may keep ANY subset of the books she has (throwing books away freely)
// and must hold a_i, paying c[a_i] if she did not have it; at most k books at any time.
#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>
using namespace std;
int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    vector<long long> c(n + 1);
    for (int& x : a) cin >> x, --x;
    for (int i = 1; i <= n; ++i) cin >> c[i];
    const long long INF = LLONG_MAX / 4;
    vector<long long> dp(1 << n, INF), nd(1 << n);
    dp[0] = 0;
    for (int p : a) {
        fill(nd.begin(), nd.end(), INF);
        for (int s = 0; s < (1 << n); ++s) {
            if (dp[s] == INF) continue;
            long long cost = dp[s] + ((s >> p & 1) ? 0 : c[p + 1]);
            int full = s | (1 << p);
            for (int t = full;; t = (t - 1) & full) {
                if ((t >> p & 1) && __builtin_popcount(t) <= k) nd[t] = min(nd[t], cost);
                if (t == 0) break;
            }
        }
        swap(dp, nd);
    }
    cout << *min_element(dp.begin(), dp.end()) << '\n';
}
