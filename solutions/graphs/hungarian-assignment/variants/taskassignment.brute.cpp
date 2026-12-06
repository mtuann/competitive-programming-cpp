// Brute force for CSES Task Assignment (n <= 8): DP over employees with a bitmask of used tasks, then rebuild one
// optimal assignment. O(n^2 2^n).
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<vector<long long>> c(n, vector<long long>(n));
    for (auto &row : c)
        for (long long &x : row) cin >> x;
    const long long INF = 1LL << 60;
    // best[mask] = min cost of giving employees popcount(mask)..n-1 the tasks outside mask
    vector<long long> best(1 << n, INF);
    best[(1 << n) - 1] = 0;
    for (int mask = (1 << n) - 2; mask >= 0; --mask) {
        int i = __builtin_popcount(mask);
        for (int j = 0; j < n; ++j)
            if (!(mask >> j & 1)) best[mask] = min(best[mask], c[i][j] + best[mask | 1 << j]);
    }
    cout << best[0] << '\n';
    int mask = 0;
    for (int i = 0; i < n; ++i)
        for (int j = 0; j < n; ++j)
            if (!(mask >> j & 1) && c[i][j] + best[mask | 1 << j] == best[mask]) {
                cout << i + 1 << ' ' << j + 1 << '\n';
                mask |= 1 << j;
                break;
            }
    return 0;
}
