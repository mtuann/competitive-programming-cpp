// Brute force for VNOJ MCQUERY (MinCut Query): for every unordered pair (s, t), minCut(s, t) is the
// minimum, over every vertex subset S with s in S and t not in S, of the total weight of the edges
// with exactly one end in S. Then each query x counts the pairs with minCut <= x.
// O(2^n * n^2 * m) per test: n <= 10 only.
#include <algorithm>
#include <iostream>
#include <vector>
using namespace std;

int main() {
    int tests;
    cin >> tests;
    for (int tc = 1; tc <= tests; ++tc) {
        int n, m;
        cin >> n >> m;
        vector<int> u(m), v(m);
        vector<long long> c(m);
        for (int i = 0; i < m; ++i) cin >> u[i] >> v[i] >> c[i], --u[i], --v[i];
        vector<long long> cut(1 << n, 0);
        for (int mask = 0; mask < (1 << n); ++mask)
            for (int i = 0; i < m; ++i)
                if ((mask >> u[i] & 1) != (mask >> v[i] & 1)) cut[mask] += c[i];
        vector<long long> pair_cut;
        for (int s = 0; s < n; ++s)
            for (int t = s + 1; t < n; ++t) {
                long long best = -1;
                for (int mask = 0; mask < (1 << n); ++mask)
                    if ((mask >> s & 1) && !(mask >> t & 1) && (best < 0 || cut[mask] < best)) best = cut[mask];
                pair_cut.push_back(best);
            }
        int q;
        cin >> q;
        while (q--) {
            long long x;
            cin >> x;
            cout << count_if(pair_cut.begin(), pair_cut.end(), [&](long long w) { return w <= x; }) << '\n';
        }
        if (tc != tests) cout << '\n';
    }
    return 0;
}
