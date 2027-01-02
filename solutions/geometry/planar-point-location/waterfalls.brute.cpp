// Brute force for UVa 833: follow each drop; at every step look at all segments for the highest one below (exact fractions).
#include <iostream>
#include <vector>
using namespace std;
using ll = long long;
using wide = __int128;

int main() {
    int t;
    cin >> t;
    for (int tc = 0; tc < t; ++tc) {
        int n, m;
        cin >> n;
        vector<ll> a(n), b(n), c(n), d(n);
        for (int i = 0; i < n; ++i) {
            cin >> a[i] >> b[i] >> c[i] >> d[i];
            if (a[i] > c[i]) swap(a[i], c[i]), swap(b[i], d[i]);
        }
        if (tc) cout << '\n';
        cin >> m;
        while (m--) {
            ll x, y;
            cin >> x >> y;
            for (;;) {
                int best = -1;
                wide bn = 0, bd = 1;
                for (int i = 0; i < n; ++i) {
                    if (x < a[i] || c[i] < x) continue;
                    wide den = c[i] - a[i], num = (wide)b[i] * den + (wide)(d[i] - b[i]) * (x - a[i]);  // height num / den at x
                    if (num >= (wide)y * den) continue;
                    if (best < 0 || num * bd > bn * den) best = i, bn = num, bd = den;
                }
                if (best < 0) break;
                if (b[best] < d[best]) x = a[best], y = b[best];
                else x = c[best], y = d[best];
            }
            cout << x << '\n';
        }
    }
}
