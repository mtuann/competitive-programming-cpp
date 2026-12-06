// Brute force for Codeforces 321E Ciel and Gondolas: plain partition DP
//   best[g][i] = min over j < i of best[g - 1][j] + cost(j + 1, i),
// where cost(l, r) sums u[a][b] over every pair l <= a < b <= r directly (no prefix sums, no
// divide and conquer). O(k n^2 * n^2): small inputs only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<vector<long long>> u(n + 1, vector<long long>(n + 1));
    for (int i = 1; i <= n; ++i)
        for (int j = 1; j <= n; ++j) cin >> u[i][j];
    auto cost = [&](int l, int r) {
        long long s = 0;
        for (int a = l; a <= r; ++a)
            for (int b = a + 1; b <= r; ++b) s += u[a][b];
        return s;
    };
    const long long INF = 1e18;
    vector<vector<long long>> best(k + 1, vector<long long>(n + 1, INF));
    best[0][0] = 0;
    for (int g = 1; g <= k; ++g)
        for (int i = 1; i <= n; ++i)
            for (int j = 0; j < i; ++j)
                if (best[g - 1][j] < INF) best[g][i] = min(best[g][i], best[g - 1][j] + cost(j + 1, i));
    cout << best[k][n] << '\n';
    return 0;
}
