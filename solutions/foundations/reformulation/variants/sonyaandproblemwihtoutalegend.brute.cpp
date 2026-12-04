// Brute force for Codeforces 713C that does NOT use either rewrite of the solution: a DP over the
// strictly increasing target values c_i themselves, every integer in [m - n, M + n] (m = min a, M = max a).
// Why that range is enough: replace c_i by min(max(c_i, m - n + i), M + i). The max and the min of two
// strictly increasing sequences are strictly increasing, and each clamp moves c_i toward a_i
// (m - n + i <= a_i <= M + i), so the cost does not grow.
// f[i][c] = least cost of c_1 < ... < c_i = c; f[i][c] = |a_i - c| + min over c' < c of f[i-1][c'].
// O(n * (M - m + 2n)) time. Only when that is too large (edge cases with values near 1e9) it falls back to
// the candidate DP over the shifted values (that branch trusts rewrite 2; small seeds never use it).
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> a(n + 1);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    long long m = *min_element(a.begin() + 1, a.end()), M = *max_element(a.begin() + 1, a.end());
    long long lo = m - n, hi = M + n, V = hi - lo + 1;
    if (V * n <= 40000000LL) {
        vector<long long> f(V);
        for (long long c = 0; c < V; ++c) f[c] = llabs(a[1] - (lo + c));
        for (int i = 2; i <= n; ++i) {
            vector<long long> g(V, LLONG_MAX);
            long long best = LLONG_MAX;  // min of f[c'] over c' < c
            for (long long c = 0; c < V; ++c) {
                if (best != LLONG_MAX) g[c] = best + llabs(a[i] - (lo + c));
                best = min(best, f[c]);
            }
            f = g;
        }
        cout << *min_element(f.begin(), f.end()) << '\n';
        return 0;
    }
    vector<long long> b(n), v(n);
    for (int i = 1; i <= n; ++i) b[i - 1] = v[i - 1] = a[i] - i;
    sort(v.begin(), v.end());
    v.erase(unique(v.begin(), v.end()), v.end());
    vector<long long> dp(v.size());
    for (size_t k = 0; k < v.size(); ++k) dp[k] = llabs(b[0] - v[k]);
    for (int i = 1; i < n; ++i) {
        long long best = LLONG_MAX;
        for (size_t k = 0; k < v.size(); ++k) best = min(best, dp[k]), dp[k] = best + llabs(b[i] - v[k]);
    }
    cout << *min_element(dp.begin(), dp.end()) << '\n';
    return 0;
}
