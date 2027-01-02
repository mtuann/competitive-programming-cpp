// Brute force for POJ 2318: for every toy, count the partitions whose x at the height of the toy is smaller (exact fractions).
#include <iostream>
#include <vector>
using namespace std;
using ll = long long;

int main() {
    int n, m;
    bool first = true;
    while (cin >> n && n) {
        ll x1, y1, x2, y2;
        cin >> m >> x1 >> y1 >> x2 >> y2;
        vector<ll> u(n), l(n);
        for (int i = 0; i < n; ++i) cin >> u[i] >> l[i];
        vector<int> cnt(n + 1);
        while (m--) {
            ll x, y;
            cin >> x >> y;
            int k = 0;
            for (int i = 0; i < n; ++i) k += l[i] * (y1 - y2) + (u[i] - l[i]) * (y - y2) < x * (y1 - y2);  // y1 > y2
            ++cnt[k];
        }
        if (!first) cout << '\n';
        first = false;
        for (int i = 0; i <= n; ++i) cout << i << ": " << cnt[i] << '\n';
    }
}
