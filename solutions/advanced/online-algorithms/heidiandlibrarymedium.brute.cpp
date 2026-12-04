// Brute force for Codeforces 802A1 / 802A2 Heidi and Library: a DP over every possible library content (a bitmask
// of the books, n <= 12). Before day i Heidi may keep ANY subset of the books she has (throwing books away freely,
// not only on a fault and not only the furthest one) and must hold a_i, paying 1 if she did not have it.
#include <algorithm>
#include <climits>
#include <iostream>
#include <vector>
using namespace std;
int main() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n);
    for (int& x : a) cin >> x, --x;
    const int INF = INT_MAX / 4;
    vector<int> dp(1 << n, INF), nd(1 << n);
    dp[0] = 0;
    for (int p : a) {
        fill(nd.begin(), nd.end(), INF);
        for (int s = 0; s < (1 << n); ++s) {
            if (dp[s] == INF) continue;
            int cost = dp[s] + ((s >> p & 1) ? 0 : 1);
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
