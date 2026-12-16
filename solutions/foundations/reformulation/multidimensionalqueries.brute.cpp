// Brute force for Codeforces 1093G - Multidimensional Queries: store the points, and for each
// query of type 2 try every pair i, j in [l, r] with the Manhattan distance written out. O(len^2 * k).
#include <cstdlib>
#include <iostream>
#include <vector>

using namespace std;

int main() {
    int n, k;
    cin >> n >> k;
    vector<vector<long long>> a(n + 1, vector<long long>(k));
    for (int i = 1; i <= n; ++i)
        for (auto &x : a[i]) cin >> x;
    int q;
    cin >> q;
    while (q--) {
        int type;
        cin >> type;
        if (type == 1) {
            int i;
            cin >> i;
            for (auto &x : a[i]) cin >> x;
        } else {
            int l, r;
            cin >> l >> r;
            long long best = 0;
            for (int i = l; i <= r; ++i)
                for (int j = l; j <= r; ++j) {
                    long long d = 0;
                    for (int t = 0; t < k; ++t) d += llabs(a[i][t] - a[j][t]);
                    if (d > best) best = d;
                }
            cout << best << '\n';
        }
    }
    return 0;
}
