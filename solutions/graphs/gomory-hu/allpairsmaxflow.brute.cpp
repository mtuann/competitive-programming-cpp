// Brute force for UVa 11594 All Pairs Maximum Flow: by max-flow min-cut, the maximum flow from A to B is the minimum,
// over every node set S with A in S and B not in S, of the total capacity of the pipes leaving S. O(2^n * n^2) per
// case: small inputs (n <= 10).
#include <climits>
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int cases;
    scanf("%d", &cases);
    for (int tc = 1; tc <= cases; ++tc) {
        int n;
        scanf("%d", &n);
        vector<vector<long long>> a(n, vector<long long>(n));
        for (auto &row : a)
            for (auto &x : row) scanf("%lld", &x);
        vector<long long> cut(1 << n, 0);
        for (int mask = 0; mask < (1 << n); ++mask)
            for (int i = 0; i < n; ++i)
                for (int j = i + 1; j < n; ++j)
                    if ((mask >> i & 1) != (mask >> j & 1)) cut[mask] += a[i][j];
        printf("Case #%d:\n", tc);
        for (int s = 0; s < n; ++s)
            for (int t = 0; t < n; ++t) {
                long long best = 0;
                if (s != t) {
                    best = LLONG_MAX;
                    for (int mask = 0; mask < (1 << n); ++mask)
                        if ((mask >> s & 1) && !(mask >> t & 1) && cut[mask] < best) best = cut[mask];
                }
                printf("%lld%c", best, t == n - 1 ? '\n' : ' ');
            }
    }
}
