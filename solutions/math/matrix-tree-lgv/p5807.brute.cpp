// Brute force for Luogu P5807: DP over (set of used keys, last key) for at most 16 keys per test.
#include <cstdio>
#include <vector>

using namespace std;

int main() {
    int T;
    if (scanf("%d", &T) != 1) return 0;
    const long long MOD = 1000003LL;
    while (T--) {
        int n;
        scanf("%d", &n);
        vector<int> from, to;
        for (int u = 1; u <= n; ++u) {
            int s;
            scanf("%d", &s);
            for (int i = 0; i < s; ++i) {
                int v;
                scanf("%d", &v);
                from.push_back(u), to.push_back(v);
            }
        }
        int k = static_cast<int>(from.size());
        if (k == 0) {
            printf("1\n");
            continue;
        }
        vector<vector<long long>> dp(1 << k, vector<long long>(k, 0));
        for (int j = 0; j < k; ++j)
            if (from[j] == 1) dp[1 << j][j] = 1;
        for (int mask = 1; mask < (1 << k); ++mask)
            for (int j = 0; j < k; ++j) {
                if (!dp[mask][j]) continue;
                for (int l = 0; l < k; ++l)
                    if (!(mask >> l & 1) && from[l] == to[j]) dp[mask | 1 << l][l] = (dp[mask | 1 << l][l] + dp[mask][j]) % MOD;
            }
        long long ans = 0;
        for (int j = 0; j < k; ++j)
            if (to[j] == 1) ans = (ans + dp[(1 << k) - 1][j]) % MOD;
        printf("%lld\n", ans);
    }
    return 0;
}
