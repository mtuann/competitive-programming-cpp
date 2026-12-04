// Brute force for Library Checker Matching on General Graph (0-based vertices): DP over vertex masks (dp[mask] = maximum matching inside mask, the lowest vertex
// either stays free or is matched to a neighbor in mask), then walk the DP back to print one optimal matching.
// O(2^n * n): small inputs only (n <= 16).
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int n, m;
    if (scanf("%d %d", &n, &m) != 2) return 0;
    vector<int> nb(n, 0);
    for (int i = 0; i < m; ++i) {
        int u, v;
        scanf("%d %d", &u, &v);
        if (u != v) nb[u] |= 1 << v, nb[v] |= 1 << u;
    }
    vector<int> dp(1 << n, 0);
    for (int mask = 1; mask < (1 << n); ++mask) {
        int v = __builtin_ctz(mask), rest = mask & (mask - 1);
        dp[mask] = dp[rest];
        for (int w = 0; w < n; ++w)
            if ((rest >> w & 1) && (nb[v] >> w & 1) && 1 + dp[rest & ~(1 << w)] > dp[mask]) dp[mask] = 1 + dp[rest & ~(1 << w)];
    }
    vector<int> mate(n, -1);
    for (int mask = (1 << n) - 1; mask;) {
        int v = __builtin_ctz(mask), rest = mask & (mask - 1);
        if (dp[mask] == dp[rest]) {
            mask = rest;
            continue;
        }
        for (int w = 0; w < n; ++w)
            if ((rest >> w & 1) && (nb[v] >> w & 1) && dp[mask] == 1 + dp[rest & ~(1 << w)]) {
                mate[v] = w, mate[w] = v, mask = rest & ~(1 << w);
                break;
            }
    }
    printf("%d\n", dp[(1 << n) - 1]);
    for (int v = 0; v < n; ++v)
        if (v < mate[v]) printf("%d %d\n", v, mate[v]);
}
